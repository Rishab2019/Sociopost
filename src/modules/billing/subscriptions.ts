import crypto from "node:crypto";
import { prisma } from "../../lib/prisma";
import { logger } from "../../lib/logger";
import { sendEmail } from "../../lib/email";
import { isAdminWorkspace } from "../../lib/freePlan";
import { AppError } from "../../middleware/error";
import * as pp from "../../lib/paypal";
import { fulfilOnce, grantFromNotes } from "./fulfil";
import { moveToFree } from "./refund";
import { markWebhook } from "./billing.service";
import { DAY_MS, GRACE_DAYS, RENEWAL_NOTICE_DAYS, billingView, labelPayments, type PaymentRow, mapSubStatus, renewalDate, shouldExpire, subscriptionPaidUntil, type BillingView } from "./period";

// Auto-renewing plans through PayPal Subscriptions.
//
//  1. The buyer picks a plan: we find (or make, once) the PayPal billing plan for
//     that price and start a subscription with the workspace id as custom_id.
//  2. They approve it in the PayPal window. We read the subscription back from
//     PayPal ourselves; the plan turns on only for a payment PayPal reports
//     COMPLETED (from the subscription's transactions, or PAYMENT.SALE.COMPLETED).
//  3. Each renewal arrives as PAYMENT.SALE.COMPLETED: fresh allowance, and the
//     plan's end moves to PayPal's next billing date (+ grace days).
//  4. Cancelling stops renewals; the plan runs to the end of what was paid,
//     then expirePaidPlans() moves the workspace to Free (posts and accounts kept).
// Every grant is keyed on PayPal's transaction id, so the return from the
// PayPal window and the webhook can both run without granting twice.

const CURRENCY = () => process.env.PAYPAL_CURRENCY || "USD";
const APP_URL = () => process.env.APP_URL || "https://sociopostai.com";
const fmtDate = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
const RENEWING = ["active", "past_due", "suspended"];
// Hidden $1-a-month plan for testing auto-renew with real money (see prisma/seed.ts).
export const TEST_PLAN_KEY = "test_dollar";

async function owner(workspaceId: string): Promise<{ email: string; name?: string } | null> {
  const m = await prisma.workspaceMember.findFirst({ where: { workspaceId, memberRole: "OWNER" }, include: { user: { select: { email: true, name: true } } } });
  return m?.user ? { email: m.user.email, name: m.user.name ?? undefined } : null;
}

async function tell(workspaceId: string, subject: string, body: string): Promise<void> {
  const o = await owner(workspaceId);
  if (!o) return;
  await sendEmail(o.email, subject, `Hi${o.name ? " " + o.name : ""},\n\n${body}\n\nThe SocioPost team`).catch((e: any) => logger.warn({ err: e?.message, subject }, "billing email failed"));
}

/** The PayPal billing plan for a plan's current price, made on first use. */
export async function paypalPlanFor(planKey: string, interval: "monthly" | "annual"): Promise<{ providerPlanId: string; amount: number; currency: string; name: string }> {
  const plan = await prisma.plan.findUnique({ where: { key: planKey } });
  // TEST_PLAN_KEY is hidden (inactive) but can be bought from its link.
  if (!plan || (!plan.active && plan.key !== TEST_PLAN_KEY)) throw new AppError(404, "Unknown plan");
  const amount = interval === "annual" ? plan.annualPrice : plan.monthlyPrice;
  if (!(amount > 0)) throw new AppError(422, "This plan can't be bought online. Contact us instead.");
  const currency = CURRENCY();
  const name = `${plan.name} (${interval === "annual" ? "yearly" : "monthly"})`;
  const where = { provider_planKey_interval_amount_currency: { provider: "paypal", planKey, interval, amount, currency } };
  const found = await prisma.providerPlan.findUnique({ where });
  if (found) return { providerPlanId: found.providerPlanId, amount, currency, name };

  const anyRow = await prisma.providerPlan.findFirst({ where: { provider: "paypal" }, select: { productId: true } });
  const productId = anyRow?.productId || (await pp.createProduct(`sociopost-product-${process.env.PAYPAL_ENV || "live"}`));
  const providerPlanId = await pp.createBillingPlan({ productId, name: `SocioPost ${name}`, interval, amountMinor: amount, currency }, `sociopost-plan-${planKey}-${interval}-${amount}-${currency}`);
  try {
    await prisma.providerPlan.create({ data: { provider: "paypal", productId, providerPlanId, planKey, interval, amount, currency } });
  } catch (e: any) {
    // Two checkouts made it at once: use the row the other one saved.
    if (e?.code !== "P2002") throw e;
    const again = await prisma.providerPlan.findUnique({ where });
    if (again) return { providerPlanId: again.providerPlanId, amount, currency, name };
  }
  return { providerPlanId, amount, currency, name };
}

/**
 * When the first charge of a new subscription should be. Turning auto-renew on
 * for the plan the workspace already has paid time on starts it when that time
 * runs out, so nobody pays twice for the same days. Otherwise: now (undefined).
 */
export function firstChargeAt(current: { planKey: string | null; paidUntil: Date | null }, planKey: string, now: Date): Date | undefined {
  if (current.planKey !== planKey || !current.paidUntil) return undefined;
  const at = renewalDate(current.paidUntil);
  return at.getTime() > now.getTime() + DAY_MS ? at : undefined;
}

/** Step 1: start a subscription for the buyer to approve. Returns PayPal's subscription id and when it first charges. */
export async function startSubscription(workspaceId: string, planKey: string, interval: "monthly" | "annual"): Promise<{ id: string; firstChargeAt: string | null }> {
  if (await isAdminWorkspace(workspaceId)) throw new AppError(409, "You're an admin, so everything is already free and unlimited.");
  const ws = await prisma.workspace.findUnique({ where: { id: workspaceId }, select: { ltdTierId: true, paidUntil: true, plan: { select: { key: true } } } });
  if (ws?.ltdTierId) throw new AppError(409, "This workspace has a lifetime deal. Contact us if you'd like to change it.");
  // A plan whose renewal charge failed can be paid again with another method:
  // the new subscription replaces the failed one once its payment is saved.
  const renewing = await prisma.subscription.findFirst({ where: { workspaceId, planKey, interval, status: "active" } });
  if (renewing) throw new AppError(409, "This plan already renews automatically. You'll find it under Settings → Plan & billing.");
  const p = await paypalPlanFor(planKey, interval);
  const startAt = firstChargeAt({ planKey: ws?.plan?.key ?? null, paidUntil: ws?.paidUntil ?? null }, planKey, new Date());
  const id = await pp.createSubscription(p.providerPlanId, workspaceId, `${APP_URL()}/app`, `sociopost-sub-${crypto.randomUUID()}`, startAt);
  await prisma.subscription.create({ data: { workspaceId, provider: "paypal", providerSubId: id, planKey, interval, amount: p.amount, currency: p.currency, status: "pending", nextBillingAt: startAt ?? null } });
  return { id, firstChargeAt: startAt ? startAt.toISOString() : null };
}

/** Our record of a PayPal subscription, created from PayPal's data if we never saw it start. */
async function recordFor(sub: pp.PayPalSubscription) {
  const row = await prisma.subscription.findUnique({ where: { providerSubId: sub.id } });
  if (row) return row;
  const map = await prisma.providerPlan.findUnique({ where: { providerPlanId: sub.planId } });
  const ws = sub.customId ? await prisma.workspace.findUnique({ where: { id: sub.customId }, select: { id: true } }) : null;
  if (!map || !ws) return null;
  try {
    return await prisma.subscription.create({ data: { workspaceId: ws.id, provider: "paypal", providerSubId: sub.id, planKey: map.planKey, interval: map.interval, amount: map.amount, currency: map.currency, status: mapSubStatus(sub.status) } });
  } catch (e: any) {
    if (e?.code === "P2002") return prisma.subscription.findUnique({ where: { providerSubId: sub.id } });
    throw e;
  }
}

/** Grant one completed PayPal payment (first payment or a renewal). Safe to call twice. */
async function grantPayment(row: { id: string; workspaceId: string; planKey: string; interval: string; status: string; providerSubId: string }, sub: pp.PayPalSubscription, pay: { id: string; amountMinor: number; currency: string }): Promise<"done" | "duplicate" | "failed" | "ignored"> {
  if (row.status === "replaced") {
    // The buyer switched to another plan and this one was cancelled, yet PayPal
    // charged it. Don't switch their plan back; a person has to refund it.
    logger.error({ sub: row.providerSubId, sale: pay.id }, "PAYMENT ON A REPLACED SUBSCRIPTION: refund it by hand in PayPal");
    await pp.cancelSubscription(row.providerSubId, "Replaced by another SocioPost plan").catch(() => false);
    return "ignored";
  }
  const owner = await prisma.workspace.findUnique({ where: { id: row.workspaceId }, select: { ltdTierId: true } });
  if (owner?.ltdTierId) {
    // The workspace moved to a lifetime deal; a late charge must not replace it.
    logger.error({ sub: row.providerSubId, sale: pay.id }, "PAYMENT ON A SUBSCRIPTION OF A LIFETIME-DEAL WORKSPACE: refund it by hand in PayPal");
    await pp.cancelSubscription(row.providerSubId, "Replaced by a SocioPost lifetime deal").catch(() => false);
    return "ignored";
  }
  const now = new Date();
  const paidUntil = subscriptionPaidUntil(sub.nextBillingTime, row.interval, now);
  const notes = { kind: "subscription", workspaceId: row.workspaceId, key: row.planKey, interval: row.interval };
  const out = await fulfilOnce("paypal", `sale:${pay.id}`, () =>
    grantFromNotes(notes, pay.amountMinor, pay.id, "paypal", pay.currency || CURRENCY(), { paidUntil, renewsOn: renewalDate(paidUntil) }),
  );
  if (out.state === "done") {
    // A payment taken on a subscription the buyer has since cancelled still counts,
    // but it doesn't switch auto-renew back on.
    const stopped = ["cancelled", "expired", "replaced"].includes(row.status);
    await prisma.subscription.update({ where: { id: row.id }, data: { ...(stopped ? {} : { status: "active", failedAt: null }), lastPaymentAt: now, nextBillingAt: sub.nextBillingTime } });
    // Events can arrive out of order: never pull the end back, take the later one.
    const ws = await prisma.workspace.findUnique({ where: { id: row.workspaceId }, select: { paidUntil: true, ltdTierId: true } });
    if (!ws?.ltdTierId && (!ws?.paidUntil || ws.paidUntil < paidUntil)) await prisma.workspace.update({ where: { id: row.workspaceId }, data: { paidUntil } });
  }
  return out.state;
}

/** Cancels every other renewing subscription of the workspace (the buyer switched plans). */
async function replaceOthers(workspaceId: string, keepId: string): Promise<void> {
  const others = await prisma.subscription.findMany({ where: { workspaceId, id: { not: keepId }, status: { in: [...RENEWING, "pending"] } } });
  for (const o of others) {
    const ok = o.status === "pending" ? true : await pp.cancelSubscription(o.providerSubId, "Switched to another SocioPost plan").catch(() => false);
    if (!ok) logger.error({ sub: o.providerSubId }, "could not cancel the old subscription after a plan switch; cancel it by hand in PayPal");
    await prisma.subscription.update({ where: { id: o.id }, data: { status: "replaced", cancelledAt: new Date() } });
  }
}

/** Grants any completed payments PayPal has for this subscription that we haven't granted yet. */
async function syncPayments(row: any, sub: pp.PayPalSubscription): Promise<{ granted: boolean; failed: boolean }> {
  const now = new Date();
  const from = new Date(Math.min(row.createdAt.getTime(), now.getTime() - DAY_MS) - DAY_MS);
  const pays = await pp.listSubscriptionPayments(sub.id, from, new Date(now.getTime() + 60_000));
  let granted = false;
  let failed = false;
  for (const p of pays.sort((a, b) => a.time.getTime() - b.time.getTime())) {
    const s = await grantPayment(row, sub, p);
    if (s === "done" || s === "duplicate") granted = true;
    if (s === "failed") failed = true;
  }
  return { granted, failed };
}

export interface ConfirmResult { ok: boolean; active: boolean; pending: boolean; failed?: boolean; renewsOn?: string }

/** Step 2: after the buyer approves in the PayPal window. Never trusts the browser: reads PayPal. */
export async function confirmSubscription(workspaceId: string, subscriptionId: string): Promise<ConfirmResult> {
  const sub = await pp.getSubscription(subscriptionId);
  // Only the workspace that started it can confirm it.
  if (!sub || sub.customId !== workspaceId) throw new AppError(404, "We couldn't find that subscription.");
  const row = await recordFor(sub);
  if (!row) throw new AppError(404, "We couldn't find that subscription.");
  const status = mapSubStatus(sub.status);
  if (status !== "active") {
    if (row.status === "pending" && status !== "pending") await prisma.subscription.update({ where: { id: row.id }, data: { status } });
    return { ok: status === "pending", active: false, pending: status === "pending" };
  }
  const { granted, failed } = await syncPayments(row, sub);
  if (granted) await replaceOthers(workspaceId, row.id);
  // Auto-renew turned on for time already paid: nothing is charged until then.
  const later = !granted && row.nextBillingAt && row.nextBillingAt.getTime() > Date.now();
  if (later) {
    await prisma.subscription.update({ where: { id: row.id }, data: { status: "active", nextBillingAt: sub.nextBillingTime ?? row.nextBillingAt } });
    await replaceOthers(workspaceId, row.id);
    return { ok: true, active: true, pending: false, renewsOn: (sub.nextBillingTime ?? row.nextBillingAt!).toISOString() };
  }
  const ws = await prisma.workspace.findUnique({ where: { id: workspaceId }, select: { paidUntil: true } });
  // Active but the first payment hasn't cleared yet: the webhook turns the plan on.
  return { ok: true, active: granted, pending: !granted, failed, renewsOn: granted && ws?.paidUntil ? renewalDate(ws.paidUntil).toISOString() : undefined };
}

/** Webhook: one PayPal subscription event. Throws to make PayPal resend it. */
export async function handleSubscriptionEvent(event: any): Promise<void> {
  const type = String(event?.event_type || "");
  const r = event?.resource || {};

  if (type === "PAYMENT.SALE.COMPLETED") {
    const subId = r.billing_agreement_id;
    if (!subId) return; // not a subscription payment
    const sub = await pp.getSubscription(String(subId));
    if (!sub) throw new Error("could not read subscription for a completed sale");
    const row = await recordFor(sub);
    if (!row) { logger.error({ subId, sale: r.id }, "PAYPAL SUBSCRIPTION PAYMENT FOR AN UNKNOWN WORKSPACE OR PLAN: check it in PayPal"); return; }
    const out = await grantPayment(row, sub, { id: String(r.id), amountMinor: pp.fromPayPalValue(r.amount?.total || r.amount?.value || "0"), currency: String(r.amount?.currency || r.amount?.currency_code || CURRENCY()) });
    if (out === "failed") throw new Error("subscription payment not granted yet");
    if (out === "done") await replaceOthers(row.workspaceId, row.id);
    return;
  }

  if (!type.startsWith("BILLING.SUBSCRIPTION.")) return;
  const sub = pp.readSubscription(r);
  if (!sub.id) return;
  const row = await recordFor(sub);
  if (!row) return;

  if (type === "BILLING.SUBSCRIPTION.ACTIVATED") {
    const { granted, failed } = await syncPayments(row, sub);
    if (failed) throw new Error("subscription payment not granted yet");
    if (granted) await replaceOthers(row.workspaceId, row.id);
    else if (row.status === "pending" && row.nextBillingAt && row.nextBillingAt.getTime() > Date.now()) {
      // Starts later (auto-renew turned on for time already paid).
      await prisma.subscription.update({ where: { id: row.id }, data: { status: "active" } });
      await replaceOthers(row.workspaceId, row.id);
    }
    return;
  }

  const ws = await prisma.workspace.findUnique({ where: { id: row.workspaceId }, select: { paidUntil: true } });
  const ends = ws?.paidUntil ? fmtDate(ws.paidUntil) : null;

  if (type === "BILLING.SUBSCRIPTION.PAYMENT.FAILED") {
    if (row.status === "replaced") return;
    const first = row.status !== "past_due";
    await prisma.subscription.update({ where: { id: row.id }, data: { status: "past_due", failedAt: new Date() } });
    if (first) {
      await tell(row.workspaceId, "Your SocioPost payment didn't go through",
        `PayPal couldn't take the payment to renew your SocioPost plan. PayPal will try again over the next few days. To keep your plan, check the card or balance on your PayPal account.${ends ? `\n\nIf it still isn't paid by ${ends}, your workspace moves to the Free plan. Your posts and connected accounts are kept.` : ""}`);
    }
    return;
  }

  const next = mapSubStatus(sub.status);
  if (type === "BILLING.SUBSCRIPTION.SUSPENDED" || type === "BILLING.SUBSCRIPTION.CANCELLED" || type === "BILLING.SUBSCRIPTION.EXPIRED") {
    if (row.status === "replaced" || row.status === next) return;
    const wasRenewing = RENEWING.includes(row.status);
    await prisma.subscription.update({ where: { id: row.id }, data: { status: next, ...(next !== "suspended" ? { cancelledAt: new Date() } : {}) } });
    // Cancelled in PayPal (not from our app, which already says so on screen and by email).
    if (wasRenewing && next === "cancelled") {
      await tell(row.workspaceId, "Your SocioPost plan won't renew",
        `Your SocioPost subscription was cancelled in PayPal, so it won't renew.${ends ? ` Your plan keeps working until ${ends}, then your workspace moves to the Free plan. Your posts and connected accounts are kept.` : ""}\n\nChanged your mind? Choose a plan again in Settings → Plan & billing.`);
    }
  }
}

/** Settings → Plan & billing → Cancel auto-renew. The plan keeps working to the end of what was paid. */
export async function cancelAutoRenew(workspaceId: string): Promise<{ endsOn: string | null }> {
  const rows = await prisma.subscription.findMany({ where: { workspaceId, status: { in: RENEWING } } });
  if (!rows.length) throw new AppError(404, "There's no auto-renewing plan to cancel.");
  for (const row of rows) {
    const ok = await pp.cancelSubscription(row.providerSubId, "Cancelled by the customer in SocioPost");
    if (!ok) throw new AppError(502, "PayPal didn't take the cancellation just now. Please try again in a minute.");
    await prisma.subscription.update({ where: { id: row.id }, data: { status: "cancelled", cancelledAt: new Date() } });
  }
  const ws = await prisma.workspace.findUnique({ where: { id: workspaceId }, select: { paidUntil: true, plan: { select: { name: true } } } });
  const ends = ws?.paidUntil ? fmtDate(ws.paidUntil) : null;
  await tell(workspaceId, "Auto-renew is off for your SocioPost plan",
    `You've cancelled auto-renew, so PayPal won't charge you again.${ends ? ` Your ${ws?.plan?.name || ""} plan keeps working until ${ends}, then your workspace moves to the Free plan. Your posts and connected accounts are kept.` : ""}\n\nChanged your mind? Choose a plan again in Settings → Plan & billing.`);
  return { endsOn: ws?.paidUntil ? ws.paidUntil.toISOString() : null };
}

/** Stops renewals without a customer email (a refund or a lifetime deal took over the workspace). */
export async function stopRenewals(workspaceId: string, reason: string): Promise<void> {
  const rows = await prisma.subscription.findMany({ where: { workspaceId, status: { in: [...RENEWING, "pending"] } } });
  for (const row of rows) {
    const ok = row.status === "pending" ? true : await pp.cancelSubscription(row.providerSubId, reason).catch(() => false);
    if (!ok) logger.error({ sub: row.providerSubId, reason }, "COULD NOT CANCEL A PAYPAL SUBSCRIPTION: cancel it by hand in PayPal");
    await prisma.subscription.update({ where: { id: row.id }, data: { status: "cancelled", cancelledAt: new Date() } });
  }
}

/** What Settings → Plan & billing shows. */
export async function billingStatus(workspaceId: string): Promise<BillingView> {
  const [ws, isAdmin, sub] = await Promise.all([
    prisma.workspace.findUnique({ where: { id: workspaceId }, select: { paidUntil: true, plan: { select: { key: true, name: true } }, ltdTier: { select: { name: true } } } }),
    isAdminWorkspace(workspaceId),
    prisma.subscription.findFirst({ where: { workspaceId, status: { in: [...RENEWING, "cancelled"] } }, orderBy: { createdAt: "desc" } }),
  ]);
  // Only the subscription behind the current plan counts.
  const current = sub && ws?.plan?.key === sub.planKey ? sub : null;
  // How the current plan was last paid for (Razorpay plans are paid again each period).
  const last = ws?.plan?.key && ws.plan.key !== "free"
    ? await prisma.purchase.findFirst({ where: { workspaceId, kind: "subscription", planKey: ws.plan.key, status: "active" }, orderBy: { createdAt: "desc" }, select: { provider: true, interval: true, amount: true, currency: true } })
    : null;
  const view = billingView({
    isAdmin,
    ltdTierName: ws?.ltdTier?.name ?? null,
    planKey: ws?.plan?.key ?? null,
    planName: ws?.plan?.name ?? null,
    paidUntil: ws?.paidUntil ?? null,
    sub: current ? { status: current.status, interval: current.interval, amount: current.amount, currency: current.currency } : null,
  });
  if (!last) return view;
  return { ...view, paidWith: last.provider, ...(view.state === "prepaid" ? { interval: last.interval || undefined, amount: last.amount, currency: last.currency || undefined } : {}) };
}

/**
 * Plan payments saved in SocioPost, newest first: every first payment and every
 * renewal PayPal confirmed, with the date it pays up to. Shown in Plan & billing.
 */
export async function paymentHistory(workspaceId: string, limit = 24): Promise<PaymentRow[]> {
  const [rows, plans] = await Promise.all([
    prisma.purchase.findMany({ where: { workspaceId, kind: "subscription" }, orderBy: { createdAt: "desc" }, take: limit }),
    prisma.plan.findMany({ select: { key: true, name: true } }),
  ]);
  const name = new Map<string, string>(plans.map((p: { key: string; name: string }) => [p.key, p.name]));
  return labelPayments(rows, (k) => name.get(k), CURRENCY());
}

/**
 * Worker: once a plan's renewal date has passed, asks PayPal for the renewal
 * payment and saves it, so a renewal is recorded within the hour even if
 * PayPal's webhook is late or not set up.
 */
export async function syncDueRenewals(now = new Date()): Promise<void> {
  const due = await prisma.subscription.findMany({
    where: { status: { in: ["active", "past_due"] }, workspace: { paidUntil: { gte: now, lte: new Date(now.getTime() + GRACE_DAYS * DAY_MS) } } },
    take: 200,
  });
  for (const row of due) {
    try {
      const sub = await pp.getSubscription(row.providerSubId);
      if (sub?.status === "ACTIVE") await syncPayments(row, sub);
    } catch (e: any) {
      logger.warn({ err: e?.message, sub: row.providerSubId }, "renewal sync failed; will retry");
    }
  }
}

/**
 * Worker: moves workspaces whose paid time has run out to Free. Before that, it
 * asks PayPal once more about a still-renewing subscription, so a renewal whose
 * webhook never arrived is granted instead of dropping a paying customer.
 */
export async function expirePaidPlans(now = new Date()): Promise<void> {
  const due = await prisma.workspace.findMany({
    where: { paidUntil: { lt: now }, ltdTierId: null, planId: { not: null } },
    select: { id: true, paidUntil: true, ltdTierId: true, plan: true },
    take: 200,
  });
  for (const w of due) {
    try {
      const isAdmin = await isAdminWorkspace(w.id);
      if (!shouldExpire({ paidUntil: w.paidUntil, planKey: w.plan?.key ?? null, ltdTierId: w.ltdTierId, isAdmin }, now)) continue;

      const renewing = await prisma.subscription.findMany({ where: { workspaceId: w.id, status: { in: RENEWING } } });
      let healed = false;
      for (const row of renewing) {
        const sub = await pp.getSubscription(row.providerSubId).catch(() => null);
        if (!sub) continue;
        if (sub.status === "ACTIVE") {
          const { granted } = await syncPayments(row, sub);
          const fresh = await prisma.workspace.findUnique({ where: { id: w.id }, select: { paidUntil: true } });
          if (granted && fresh?.paidUntil && fresh.paidUntil > now) healed = true;
        }
      }
      if (healed) continue;

      await prisma.$transaction(async (tx: any) => {
        await moveToFree(tx, w.id, w.plan ? { textInTokens: w.plan.textInTokens, textOutTokens: w.plan.textOutTokens, premiumTextInTokens: w.plan.premiumTextInTokens, premiumTextOutTokens: w.plan.premiumTextOutTokens, economyImages: w.plan.economyImages, advancedImages: w.plan.advancedImages, monthlyUnits: w.plan.monthlyUnits, adaptivePosts: w.plan.adaptivePosts } : null, "plan ended: moved to Free");
        await tx.subscription.updateMany({ where: { workspaceId: w.id, status: { in: [...RENEWING, "cancelled"] } }, data: { status: "expired" } });
      });
      // Anything PayPal could still charge is stopped (e.g. suspended after failed payments).
      for (const row of renewing) await pp.cancelSubscription(row.providerSubId, "SocioPost plan ended").catch(() => false);
      logger.info({ workspaceId: w.id, plan: w.plan?.key }, "paid plan ended: moved to Free");
      await tell(w.id, `Your SocioPost ${w.plan?.name || ""} plan has ended`,
        `Your paid time on SocioPost has run out, so your workspace is now on the Free plan. Your posts and connected accounts are kept.\n\nTo get your plan back, choose it again in Settings → Plan & billing: ${APP_URL()}/app`);
    } catch (e: any) {
      logger.error({ err: e?.message, workspaceId: w.id }, "plan expiry failed; will retry");
    }
  }
}


/**
 * Worker: a plan paid one period at a time (Razorpay in India) never charges by
 * itself, so its owner gets one email a few days before the paid time runs out,
 * with how to pay for the next period. Sent once per end date.
 */
export async function remindPrepaidRenewals(now = new Date()): Promise<void> {
  const until = new Date(now.getTime() + (RENEWAL_NOTICE_DAYS + GRACE_DAYS) * DAY_MS);
  const due = await prisma.workspace.findMany({
    where: { paidUntil: { gt: now, lte: until }, ltdTierId: null, planId: { not: null } },
    select: { id: true, paidUntil: true, plan: { select: { key: true, name: true } } },
    take: 200,
  });
  for (const w of due) {
    try {
      if (!w.paidUntil || !w.plan || w.plan.key === "free" || (await isAdminWorkspace(w.id))) continue;
      const renewing = await prisma.subscription.findFirst({ where: { workspaceId: w.id, status: { in: RENEWING } }, select: { id: true } });
      if (renewing) continue; // PayPal renews it, and the app says so.
      if (!(await markWebhook("reminder", `prepaid:${w.id}:${w.paidUntil.toISOString().slice(0, 10)}`))) continue;
      const last = await prisma.purchase.findFirst({ where: { workspaceId: w.id, kind: "subscription", planKey: w.plan.key, status: "active" }, orderBy: { createdAt: "desc" }, select: { interval: true } });
      const period = last?.interval === "annual" ? "year" : "month";
      await tell(w.id, `Your SocioPost ${w.plan.name} plan is paid until ${fmtDate(renewalDate(w.paidUntil))}`,
        `Your ${w.plan.name} plan is paid until ${fmtDate(renewalDate(w.paidUntil))}. It doesn't renew by itself, so nothing will be charged.\n\nTo keep it, pay for the next ${period} in SocioPost under Settings → Plan & billing → "Pay for the next ${period}": ${APP_URL()}/app\nPaying early is fine; the new ${period} starts when the current one ends.\n\nIf you don't, your workspace moves to the Free plan on ${fmtDate(w.paidUntil)}. Your posts and connected accounts are kept.`);
    } catch (e: any) {
      logger.warn({ err: e?.message, workspaceId: w.id }, "renewal reminder failed; will retry");
    }
  }
}
