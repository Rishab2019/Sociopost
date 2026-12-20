import { prisma } from "../../lib/prisma";
import { logger } from "../../lib/logger";
import { randomCode } from "../../lib/crypto";
import { sendReceipt } from "../../lib/email";
import type { CaptureResult } from "../../lib/paypal";
import { applyAddon, applySubscription, markWebhook, unmarkWebhook } from "./billing.service";

// What happens after a payment is confirmed by the server (PayPal capture,
// PayPal webhook or Razorpay webhook). Shared by the signed-in billing routes
// and the public lifetime-deal routes so both fulfil the same way.

// Format a minor-unit amount (cents/paise) for a receipt, by currency.
export function fmtMoney(minor: number, currency: string): string {
  const major = (minor || 0) / 100;
  const sym: Record<string, string> = { USD: "$", INR: "₹", EUR: "€", GBP: "£" };
  const s = sym[currency] || "";
  return `${s}${major.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}${s ? "" : " " + currency}`;
}
const todayLabel = () => new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

// Look up a workspace's owner email + name so a receipt can be addressed.
async function workspaceBuyer(workspaceId: string): Promise<{ email: string; name?: string } | null> {
  const m = await prisma.workspaceMember.findFirst({ where: { workspaceId }, orderBy: { memberRole: "asc" }, include: { user: { select: { email: true, name: true } } } });
  return m?.user ? { email: m.user.email, name: m.user.name ?? undefined } : null;
}

// Fulfil an early-bird LTD pre-order: mint a redeem code for the tier and email
// it to the buyer, who redeems it in-app after signing up. The code is also
// returned so the checkout page can show it, in case the email is slow or lost.
async function fulfilPreorder(tierKey: string, email: string, amount: number, ref: string, currency: string, provider: string): Promise<{ redeemCode: string }> {
  const tier = await prisma.ltdTier.findUnique({ where: { key: tierKey } });
  if (!tier) throw new Error(`Unknown lifetime tier ${tierKey}`);
  const code = randomCode("PRE");
  // The payment rides on the code, so the buyer can get the 7-day refund.
  await prisma.appSumoCode.create({ data: { code, ltdTierId: tier.id, status: "available", buyerEmail: email.toLowerCase(), provider, providerRef: ref || null, amount: amount || tier.oneTimePrice, currency, paidAt: new Date() } });
  await sendReceipt(email, {
    itemName: `${tier.name} (lifetime)`,
    amountLabel: fmtMoney(amount || tier.oneTimePrice, currency),
    dateLabel: todayLabel(),
    reference: ref || `pre_${Date.now()}`,
    redeemCode: code,
    note: "Open SocioPost at sociopostai.com/app, choose \"Redeem a code\", and enter this code with your email to unlock your lifetime plan. Already signed in? Use \"Redeem a code\" under Settings → Plan & billing. Changed your mind? Within 7 days of paying you can get a full refund, no questions asked: sign in with this email and ask in Help.",
  }).catch((e: any) => {
    // The code exists and was shown on the checkout page; don't fail the order.
    logger.error({ err: e?.message, ref, email }, "lifetime code email failed (code was shown on screen)");
  });
  return { redeemCode: code };
}

export interface GrantResult { redeemCode?: string }

// Grant entitlements from the notes carried on an order/capture. Provider-agnostic.
// Must only ever be reached AFTER a server-confirmed payment.
export async function grantFromNotes(notes: any, amount: number, ref: string, provider: string, currency: string, opts: { paidUntil?: Date; renewsOn?: Date } = {}): Promise<GrantResult> {
  if (notes?.kind === "subscription") {
    // false = this payment was already applied earlier, so its receipt went out then.
    if (!(await applySubscription(notes.workspaceId, notes.key, ref, amount, provider, notes.interval, currency, { paidUntil: opts.paidUntil }))) return {};
    const buyer = await workspaceBuyer(notes.workspaceId);
    const plan = await prisma.plan.findUnique({ where: { key: notes.key } });
    if (buyer && plan) {
      await sendReceipt(buyer.email, {
        name: buyer.name,
        itemName: `${plan.name} plan${notes.interval === "annual" ? " (1 year)" : ""}`,
        amountLabel: fmtMoney(amount, currency),
        dateLabel: todayLabel(),
        reference: ref,
        ...(opts.renewsOn
          ? { note: `Your plan renews automatically on ${opts.renewsOn.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}. To stop it, open Settings → Plan & billing in SocioPost and choose "Cancel auto-renew". Your plan keeps working until then.` }
          : {}),
      }).catch((e: any) => logger.warn({ err: e?.message, ref }, "plan receipt email failed"));
    }
    return {};
  }
  if (notes?.kind === "addon") {
    if (!(await applyAddon(notes.workspaceId, notes.key, ref, provider, { amount, currency }))) return {};
    const buyer = await workspaceBuyer(notes.workspaceId);
    const bundle = await prisma.addOnBundle.findUnique({ where: { key: notes.key } });
    if (buyer && bundle) {
      await sendReceipt(buyer.email, {
        name: buyer.name,
        itemName: `${bundle.name} (add-on pack)`,
        amountLabel: fmtMoney(amount || bundle.price, currency),
        dateLabel: todayLabel(),
        reference: ref,
        note: "The extra allowance from this pack is already added to your workspace.",
      }).catch((e: any) => logger.warn({ err: e?.message, ref }, "add-on receipt email failed"));
    }
    return {};
  }
  if (notes?.kind === "preorder") {
    return fulfilPreorder(notes.tier, notes.email, amount, ref, currency, provider);
  }
  logger.error({ ref, provider }, "payment confirmed but it carries no order details to fulfil");
  return {};
}

// Run a fulfilment once per payment. If it throws, the marker is removed again
// so the provider's webhook retry can finish the job, instead of the payment
// being recorded as handled while the buyer got nothing.
export async function fulfilOnce(provider: string, eventId: string, fn: () => Promise<GrantResult>): Promise<{ state: "done" | "duplicate" | "failed"; result?: GrantResult }> {
  if (!(await markWebhook(provider, eventId))) return { state: "duplicate" };
  try {
    return { state: "done", result: await fn() };
  } catch (e: any) {
    await unmarkWebhook(provider, eventId).catch(() => {});
    logger.error({ err: e?.message, provider, eventId }, "PAYMENT RECEIVED BUT NOT FULFILLED — will retry on the next webhook");
    return { state: "failed" };
  }
}

// Turn a capture that didn't complete into a response the buyer can act on.
export function captureFailure(cap: CaptureResult, pendingMsg: string): { code: number; body: Record<string, unknown> } {
  if (cap.status === "PENDING") {
    return { code: 202, body: { ok: false, pending: true, status: cap.status, error: pendingMsg } };
  }
  if (cap.issue === "INSTRUMENT_DECLINED") {
    return { code: 402, body: { ok: false, restart: true, status: cap.status, error: "That card or account was declined. Please choose another way to pay." } };
  }
  return { code: 402, body: { ok: false, status: cap.status, error: "The payment didn't go through. Please try again." } };
}

// Capture handling shared by the signed-in and public capture routes.
export async function fulfilPayPalCapture(cap: CaptureResult, notes: any, orderId: string, fallbackCurrency: string) {
  const ref = cap.captureId || orderId;
  const out = await fulfilOnce("paypal", `capture:${ref}`, () => grantFromNotes(notes, cap.amountMinor ?? 0, ref, "paypal", cap.currency || fallbackCurrency));
  return {
    ok: true,
    status: cap.status,
    reference: ref,
    redeemCode: out.result?.redeemCode,
    // Paid, but the grant hit an error; it is retried from the webhook.
    delayed: out.state === "failed",
  };
}
