import { prisma } from "../../lib/prisma";
import { logger } from "../../lib/logger";
import { sendEmail } from "../../lib/email";
import { AppError } from "../../middleware/error";
import { getCapture, paypalConfigured, refundCapture } from "../../lib/paypal";
import * as rzp from "../../lib/razorpay";
import { fmtMoney } from "./fulfil";

// SocioPost's refund promise: any paid plan payment, and any lifetime deal bought
// on the site, can be refunded in full within 7 days, no questions asked, from
// the support chat.
//  - Only what that payment charged, never more (capped by what PayPal captured).
//  - Once per payment (Refund.purchaseId is unique).
//  - Once per account (Refund.accountKey is unique), so nobody can buy, use the
//    plan's allowance, refund and buy again in a loop.
//  - Refunding the payment behind the workspace's current plan moves it to Free.
//    A refunded lifetime code stops working, and a workspace on it moves to Free.
export const REFUND_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;
export const REFUND_WINDOW_MS = REFUND_DAYS * DAY_MS;
// How far back the support chat lists payments (older ones are shown as too late).
const LIST_DAYS = 30;

export type RefundReason = "too_late" | "already_refunded" | "account_used" | "paid_another_way" | "not_a_plan" | "nothing_charged";

export const REASON_TEXT: Record<RefundReason, string> = {
  too_late: `This payment was more than ${REFUND_DAYS} days ago, so it's past the refund window.`,
  already_refunded: "This payment has already been refunded.",
  account_used: "Your account has already had its one refund, so this payment can't be refunded.",
  paid_another_way: "This payment can't be refunded from the chat. Use \"Talk to a person\" and the team will help.",
  not_a_plan: `Add-on packs aren't part of the ${REFUND_DAYS}-day plan refund.`,
  nothing_charged: "Nothing was charged for this, so there's nothing to refund.",
};

export interface PurchaseLike {
  kind: string;
  provider: string;
  providerRef: string | null;
  amount: number;
  status: string;
  createdAt: Date;
}

export interface RefundLike {
  purchaseId?: string | null;
  status: string; // pending | completed | failed
  createdAt: Date;
}

export interface RefundDecision {
  eligible: boolean;
  reason?: RefundReason;
  deadline: Date;
}

/**
 * Can this payment be refunded now? Pure, so the rules are easy to test.
 * existing = the refund already started for THIS payment (a failed one can be retried).
 * accountUsed = the account already has a refund on ANOTHER payment.
 */
export function refundDecision(p: PurchaseLike, opts: { now: Date; existing?: RefundLike | null; accountUsed: boolean }): RefundDecision {
  const deadline = new Date(p.createdAt.getTime() + REFUND_WINDOW_MS);
  const no = (reason: RefundReason): RefundDecision => ({ eligible: false, reason, deadline });
  if (p.kind !== "subscription" && p.kind !== "ltd") return no("not_a_plan");
  if (!(p.amount > 0) || !p.providerRef) return no("nothing_charged");
  if (p.status === "refunded" || (opts.existing && opts.existing.status !== "failed")) return no("already_refunded");
  if (p.status === "revoked") return no("paid_another_way"); // an admin stopped this lifetime code
  if (opts.accountUsed) return no("account_used");
  // A retry of a refund that failed at PayPal counts from when it was first asked for.
  const askedAt = opts.existing?.status === "failed" ? opts.existing.createdAt : opts.now;
  if (askedAt.getTime() > deadline.getTime()) return no("too_late");
  if (p.provider !== "paypal" && p.provider !== "razorpay") return no("paid_another_way");
  return { eligible: true, deadline };
}

/** The amount to refund: what we recorded for the payment, never more than PayPal captured. */
export function refundAmount(recorded: number, captured: number | undefined): number {
  const r = Math.max(0, Math.floor(recorded || 0));
  if (captured === undefined) return 0;
  return Math.max(0, Math.min(r, Math.floor(captured)));
}

type Allow = {
  textInTokens: bigint;
  textOutTokens: bigint;
  premiumTextInTokens: bigint;
  premiumTextOutTokens: bigint;
  economyImages: number;
  advancedImages: number;
  monthlyUnits: number;
  adaptivePosts: number;
};
type Wallet = {
  textInRemaining: bigint;
  textOutRemaining: bigint;
  premiumTextInRemaining: bigint;
  premiumTextOutRemaining: bigint;
  economyImages: number;
  advancedImages: number;
  unitsRemaining: number;
  adaptiveRemaining: number;
};

const ZERO: Allow = { textInTokens: 0n, textOutTokens: 0n, premiumTextInTokens: 0n, premiumTextOutTokens: 0n, economyImages: 0, advancedImages: 0, monthlyUnits: 0, adaptivePosts: 0 };

/**
 * Balances after a refunded plan is taken back. The refunded plan's allowance is
 * removed; anything above it (unspent add-on credits the buyer paid for
 * separately) stays; the Free allowance stays; and nothing ever goes up.
 * With no known paid plan, the wallet is simply clamped to Free.
 */
export function walletAfterRefund(w: Wallet, paid: Allow | null, free: Allow | null): Wallet {
  const f = free || ZERO;
  const big = (rem: bigint, paidA: bigint | undefined, freeA: bigint) => {
    const above = paidA === undefined ? 0n : rem - paidA > 0n ? rem - paidA : 0n;
    const cap = freeA + above;
    return rem < cap ? rem : cap;
  };
  const num = (rem: number, paidA: number | undefined, freeA: number) => {
    const above = paidA === undefined ? 0 : Math.max(0, rem - paidA);
    return Math.min(rem, freeA + above);
  };
  return {
    textInRemaining: big(w.textInRemaining, paid?.textInTokens, f.textInTokens),
    textOutRemaining: big(w.textOutRemaining, paid?.textOutTokens, f.textOutTokens),
    premiumTextInRemaining: big(w.premiumTextInRemaining, paid?.premiumTextInTokens, f.premiumTextInTokens),
    premiumTextOutRemaining: big(w.premiumTextOutRemaining, paid?.premiumTextOutTokens, f.premiumTextOutTokens),
    economyImages: num(w.economyImages, paid?.economyImages, f.economyImages),
    advancedImages: num(w.advancedImages, paid?.advancedImages, f.advancedImages),
    unitsRemaining: num(w.unitsRemaining, paid?.monthlyUnits, f.monthlyUnits),
    adaptiveRemaining: num(w.adaptiveRemaining, paid?.adaptivePosts, f.adaptivePosts),
  };
}

type PlanLimits = Allow & {
  maxAccounts: number; maxWorkspaces: number; maxUsers: number; maxPostChars: number; maxAccountsPerPost: number; storedMedia: number; premiumModels: boolean; storageMb: number;
};
type BundleExtras = { extraAccounts: number; extraWorkspaces: number; extraUsers: number; storageMb: number; storedMedia: number; premiumModels: boolean };

/** Free plan limits plus the extras of add-on packs the workspace still owns. */
export function freeEntitlement(free: PlanLimits | null, bundles: BundleExtras[]) {
  const sum = (k: keyof BundleExtras) => bundles.reduce((s, b) => s + (Number(b[k]) || 0), 0);
  return {
    maxAccounts: (free?.maxAccounts ?? 1) + sum("extraAccounts"),
    maxWorkspaces: (free?.maxWorkspaces ?? 1) + sum("extraWorkspaces"),
    maxUsers: (free?.maxUsers ?? 1) + sum("extraUsers"),
    monthlyUnits: free?.monthlyUnits ?? 0,
    textInTokens: free?.textInTokens ?? 0n,
    textOutTokens: free?.textOutTokens ?? 0n,
    premiumTextInTokens: free?.premiumTextInTokens ?? 0n,
    premiumTextOutTokens: free?.premiumTextOutTokens ?? 0n,
    economyImages: free?.economyImages ?? 0,
    advancedImages: free?.advancedImages ?? 0,
    adaptivePosts: free?.adaptivePosts ?? 0,
    maxPostChars: free?.maxPostChars ?? 2000,
    maxAccountsPerPost: free?.maxAccountsPerPost ?? 20,
    storedMedia: (free?.storedMedia ?? 0) + sum("storedMedia"),
    premiumModels: !!free?.premiumModels || bundles.some((b) => b.premiumModels),
    storageMb: (free?.storageMb ?? 0) + sum("storageMb"),
  };
}

// ---------------- Database + PayPal ----------------

export interface RefundableItem {
  ref: string; // "plan:<purchaseId>" or "ltd:<codeId>"; send it back to ask for the refund
  kind: "plan" | "lifetime";
  item: string;
  workspace: string;
  amount: number;
  currency: string;
  amountLabel: string;
  paidAt: string;
  deadline: string;
  eligible: boolean;
  reason?: RefundReason;
  message?: string;
  refundStatus?: string;
}

async function ownedWorkspaceIds(userId: string): Promise<string[]> {
  const rows = await prisma.workspaceMember.findMany({ where: { userId, memberRole: "OWNER" }, select: { workspaceId: true } });
  return rows.map((r: { workspaceId: string }) => r.workspaceId);
}

const planLabel = (name: string | undefined, interval: string | null | undefined) => `${name || "Plan"} plan${interval === "annual" ? " (1 year)" : interval === "monthly" ? " (monthly)" : ""}`;
const lifetimeLabel = (name: string | undefined) => `${name || "Lifetime"} (lifetime deal)`;
const fallbackCurrency = () => process.env.PAYPAL_CURRENCY || "USD";

// One refundable thing, plan payment or lifetime deal, in the same shape.
interface Target {
  ref: string;
  kind: "plan" | "lifetime";
  id: string;
  decisionInput: PurchaseLike;
  existing: (RefundLike & { id: string; currency?: string }) | null;
  item: string;
  workspaceId: string | null;
  workspaceName: string;
  currency: string;
  planKey: string | null;
  requestId: string;
}

function planTarget(p: any, planName: string | undefined): Target {
  return {
    ref: `plan:${p.id}`,
    kind: "plan",
    id: p.id,
    decisionInput: p,
    existing: p.refund || null,
    item: p.kind === "subscription" ? planLabel(planName || p.workspace?.plan?.name, p.interval) : `${p.bundle?.name || "Add-on"} (add-on pack)`,
    workspaceId: p.workspaceId,
    workspaceName: p.workspace?.name || "",
    currency: p.refund?.currency || p.currency || fallbackCurrency(),
    planKey: p.planKey || null,
    requestId: `sociopost-refund-${p.id}`,
  };
}

function lifetimeTarget(c: any, workspaceName = ""): Target {
  return {
    ref: `ltd:${c.id}`,
    kind: "lifetime",
    id: c.id,
    // The code's status says if it was refunded already; "revoked" with no refund
    // means an admin stopped it, which the chat leaves to a person.
    decisionInput: { kind: "ltd", provider: c.provider || "", providerRef: c.providerRef, amount: c.amount || 0, status: c.refund && c.refund.status !== "failed" ? "refunded" : c.status, createdAt: c.paidAt || c.createdAt },
    existing: c.refund || null,
    item: lifetimeLabel(c.ltdTier?.name),
    workspaceId: c.redeemedByWorkspaceId || null,
    workspaceName,
    currency: c.refund?.currency || c.currency || fallbackCurrency(),
    planKey: c.ltdTier?.key || null,
    requestId: `sociopost-refund-ltd-${c.id}`,
  };
}

function toItem(t: Target, now: Date, accountRefund: { purchaseId: string | null; codeId: string | null } | null): RefundableItem {
  const mine = accountRefund && (t.kind === "plan" ? accountRefund.purchaseId === t.id : accountRefund.codeId === t.id);
  const d = refundDecision(t.decisionInput, { now, existing: t.existing, accountUsed: !!accountRefund && !mine });
  return {
    ref: t.ref,
    kind: t.kind,
    item: t.item,
    workspace: t.workspaceName,
    amount: t.decisionInput.amount,
    currency: t.currency,
    amountLabel: fmtMoney(t.decisionInput.amount, t.currency),
    paidAt: t.decisionInput.createdAt.toISOString(),
    deadline: d.deadline.toISOString(),
    eligible: d.eligible,
    reason: d.reason,
    message: d.reason ? REASON_TEXT[d.reason] : undefined,
    refundStatus: t.existing?.status,
  };
}

/** The account's recent payments (plans it owns, lifetime deals it bought or redeemed), each with whether it can be refunded now. */
// The customer asking. A lifetime deal is matched to its buyer by email only
// once the account has confirmed that email, so nobody can sign up with someone
// else's address and refund (and so switch off) their lifetime deal.
export interface RefundUser {
  id: string;
  email: string;
  emailVerified?: boolean;
}

export async function listRefundable(user: RefundUser, now = new Date()): Promise<{ policyDays: number; emailVerified: boolean; items: RefundableItem[] }> {
  const ids = await ownedWorkspaceIds(user.id);
  const accountRefund = await prisma.refund.findUnique({ where: { accountKey: user.id } });
  const since = new Date(now.getTime() - LIST_DAYS * DAY_MS);
  const purchases = ids.length
    ? await prisma.purchase.findMany({
        where: { workspaceId: { in: ids }, createdAt: { gte: since }, kind: { in: ["subscription", "addon_one_time"] } },
        include: { workspace: { select: { name: true, plan: { select: { name: true } } } }, bundle: { select: { name: true } }, refund: true },
        orderBy: { createdAt: "desc" },
        take: 20,
      })
    : [];
  const codes = user.emailVerified !== true && !ids.length ? [] : await prisma.appSumoCode.findMany({
    where: { providerRef: { not: null }, paidAt: { gte: since }, OR: [...(user.emailVerified === true ? [{ buyerEmail: user.email.toLowerCase() }] : []), ...(ids.length ? [{ redeemedByWorkspaceId: { in: ids } }] : [])] },
    include: { ltdTier: { select: { name: true, key: true } }, refund: true },
    orderBy: { paidAt: "desc" },
    take: 10,
  });
  const plans = await prisma.plan.findMany({ select: { key: true, name: true } });
  const planName = new Map<string, string>(plans.map((p: { key: string; name: string }) => [p.key, p.name]));
  const targets: Target[] = [
    ...purchases.map((p: any) => planTarget(p, p.planKey ? planName.get(p.planKey) : undefined)),
    ...codes.map((c: any) => lifetimeTarget(c)),
  ].sort((a, b) => b.decisionInput.createdAt.getTime() - a.decisionInput.createdAt.getTime());
  return { policyDays: REFUND_DAYS, emailVerified: user.emailVerified === true, items: targets.map((t) => toItem(t, now, accountRefund)) };
}

/** Puts the workspace on Free after the payment behind its plan or lifetime deal was refunded. Runs inside the caller's transaction. */
export async function moveToFree(tx: any, workspaceId: string, paid: Allow | null, reason = "refunded: moved to Free"): Promise<void> {
  const free = await tx.plan.findUnique({ where: { key: "free" } });
  const addons = await tx.purchase.findMany({ where: { workspaceId, kind: "addon_one_time", status: "active" }, include: { bundle: true } });
  const ent = freeEntitlement(free, addons.map((a: any) => a.bundle).filter(Boolean));
  await tx.workspace.update({ where: { id: workspaceId }, data: { planId: free?.id ?? null, ltdTierId: null, paidUntil: null } });
  await tx.entitlement.upsert({ where: { workspaceId }, update: ent, create: { workspaceId, ...ent } });
  const wallet = await tx.creditWallet.findUnique({ where: { workspaceId } });
  if (wallet) {
    const next = walletAfterRefund(wallet, paid, free);
    await tx.creditWallet.update({ where: { workspaceId }, data: next });
    await tx.creditLedger.create({
      data: { walletId: wallet.id, kind: "deduct", resource: "units", amount: BigInt(next.unitsRemaining - wallet.unitsRemaining), balanceAfter: BigInt(next.unitsRemaining), actor: reason.startsWith("refunded") ? "system:refund" : "system:expiry", reason },
    });
  }
}

/** A lifetime tier's monthly allowance, in the plan shape walletAfterRefund takes. */
export function tierAllowance(t: any): Allow {
  return { textInTokens: BigInt(t.textInTokens ?? 0), textOutTokens: BigInt(t.textOutTokens ?? 0), premiumTextInTokens: 0n, premiumTextOutTokens: 0n, economyImages: t.economyImages ?? 0, advancedImages: 0, monthlyUnits: t.monthlyUnits ?? 0, adaptivePosts: t.adaptivePosts ?? 0 };
}

export interface RefundOutcome {
  ok: true;
  status: "completed" | "pending";
  amount: number;
  currency: string;
  amountLabel: string;
  item: string;
  kind: "plan" | "lifetime";
  movedToFree: boolean;
}

type FailHook = (info: { email: string; userId: string; item: string; amountLabel: string; problem: string }) => Promise<void>;

const NOT_FOUND = "I couldn't find that payment on your account.";

/** Finds what the ref points to and checks this person may refund it. */
async function resolveTarget(user: RefundUser, ref: string): Promise<{ target: Target; row: any }> {
  const [type, id] = String(ref || "").split(":");
  if (!id) throw new AppError(404, NOT_FOUND);
  const isOwner = async (workspaceId: string | null) => {
    if (!workspaceId) return false;
    const m = await prisma.workspaceMember.findUnique({ where: { workspaceId_userId: { workspaceId, userId: user.id } } });
    return m?.memberRole === "OWNER";
  };
  if (type === "plan") {
    const p = await prisma.purchase.findUnique({ where: { id }, include: { refund: true, workspace: { select: { name: true, ltdTierId: true, plan: { select: { name: true } } } } } });
    // Only the workspace's owner can refund its payments; anyone else sees "not found".
    if (!p || !(await isOwner(p.workspaceId))) throw new AppError(404, NOT_FOUND);
    const plan = p.planKey ? await prisma.plan.findUnique({ where: { key: p.planKey }, select: { name: true } }) : null;
    return { target: planTarget(p, plan?.name), row: p };
  }
  if (type === "ltd") {
    const c = await prisma.appSumoCode.findUnique({ where: { id }, include: { refund: true, ltdTier: true } });
    // The buyer (same email) or the owner of the workspace that redeemed it. The
    // money always goes back to whoever paid, through PayPal.
    const buyer = user.emailVerified === true && !!c?.buyerEmail && c.buyerEmail.toLowerCase() === user.email.toLowerCase();
    if (!c || !c.providerRef || !(buyer || (await isOwner(c.redeemedByWorkspaceId)))) throw new AppError(404, NOT_FOUND);
    return { target: lifetimeTarget(c), row: c };
  }
  throw new AppError(404, NOT_FOUND);
}

/**
 * Refunds one plan payment or lifetime deal, after checking every rule again on
 * the server. onFail is told when PayPal won't take the refund, so a person can
 * follow up (the support module passes the team's inbox).
 */
export async function requestRefund(user: RefundUser, ref: string, opts: { now?: Date; onFail?: FailHook } = {}): Promise<RefundOutcome> {
  const now = opts.now || new Date();
  const { target: t, row } = await resolveTarget(user, ref);

  const accountRefund = await prisma.refund.findUnique({ where: { accountKey: user.id } });
  const mine = accountRefund && (t.kind === "plan" ? accountRefund.purchaseId === t.id : accountRefund.codeId === t.id);
  const d = refundDecision(t.decisionInput, { now, existing: t.existing, accountUsed: !!accountRefund && !mine });
  if (!d.eligible) throw new AppError(409, REASON_TEXT[d.reason!]);
  const provider = t.decisionInput.provider === "razorpay" ? "razorpay" : "paypal";
  if (provider === "paypal" ? !paypalConfigured() : !rzp.razorpayConfigured()) throw new AppError(503, "Refunds aren't available right now. Use \"Talk to a person\" and the team will help.");
  const payRef = t.decisionInput.providerRef!;
  const PROVIDER = provider === "razorpay" ? "Razorpay" : "PayPal";
  const recorded = t.decisionInput.amount;

  // Claim the refund first. The unique keys make a second click, a second tab or
  // a second payment on the same account stop here, before PayPal is called.
  let refundId: string;
  if (t.existing) {
    const claimed = await prisma.refund.updateMany({ where: { id: t.existing.id, status: "failed" }, data: { status: "pending", error: null } });
    if (claimed.count !== 1) throw new AppError(409, REASON_TEXT.already_refunded);
    refundId = t.existing.id;
  } else {
    try {
      const created = await prisma.refund.create({
        data: {
          ...(t.kind === "plan" ? { purchaseId: t.id } : { codeId: t.id }),
          kind: t.kind, workspaceId: t.workspaceId, userId: user.id, email: user.email, accountKey: user.id,
          amount: 0, currency: t.currency, provider, requestId: t.requestId, status: "pending", planKey: t.planKey,
        },
      });
      refundId = created.id;
    } catch (e: any) {
      if (e?.code === "P2002") throw new AppError(409, String(e?.meta?.target || "").includes("accountKey") ? REASON_TEXT.account_used : REASON_TEXT.already_refunded);
      throw e;
    }
  }

  const fail = async (problem: string, buyerMsg: string): Promise<never> => {
    await prisma.refund.update({ where: { id: refundId }, data: { status: "failed", error: problem.slice(0, 500) } }).catch(() => {});
    logger.warn({ ref: t.ref, problem }, "refund not completed");
    if (opts.onFail) await opts.onFail({ email: user.email, userId: user.id, item: t.item, amountLabel: fmtMoney(recorded, t.currency), problem }).catch(() => {});
    throw new AppError(502, buyerMsg);
  };
  const TEAM = `${PROVIDER} didn't take the refund just now, so I've passed it to the SocioPost team. They'll finish it and reply to your account email.`;

  // What the provider really charged for this payment, and whether any of it went back already.
  let amount = 0;
  let currency = t.currency;
  let res: { ok: boolean; status: string; refundId?: string; issue?: string; error?: string };
  if (provider === "paypal") {
    const captureId = payRef;
    try {
      const cap = await getCapture(captureId);
      if (cap.ok && (cap.status === "REFUNDED" || cap.status === "PARTIALLY_REFUNDED")) {
        await prisma.refund.update({ where: { id: refundId }, data: { status: "failed", error: `PayPal shows this capture as ${cap.status} already` } });
        throw new AppError(409, REASON_TEXT.already_refunded);
      }
      if (!cap.ok || cap.status !== "COMPLETED") return await fail(`capture lookup: ${cap.status}`, TEAM);
      amount = refundAmount(recorded, cap.amountMinor);
      currency = cap.currency || currency;
    } catch (e: any) {
      if (e instanceof AppError) throw e;
      return await fail(`capture lookup error: ${e?.message || e}`, TEAM);
    }
    if (!(amount > 0)) return await fail("nothing captured to refund", TEAM);
    try {
      res = await refundCapture(captureId, amount, currency, t.requestId, `SocioPost ${REFUND_DAYS}-day refund`);
    } catch (e: any) {
      return await fail(`refund call error: ${e?.message || e}`, TEAM);
    }
  } else {
    let paymentId = payRef;
    try {
      // Older records kept the order id; find the order's captured payment.
      const pay = payRef.startsWith("order_") ? await rzp.capturedPaymentOfOrder(payRef) : await rzp.getPayment(payRef);
      if (pay && (pay.amount_refunded > 0 || pay.status === "refunded")) {
        await prisma.refund.update({ where: { id: refundId }, data: { status: "failed", error: "Razorpay shows this payment as refunded already" } });
        throw new AppError(409, REASON_TEXT.already_refunded);
      }
      if (!pay || pay.status !== "captured") return await fail(`payment lookup: ${pay?.status || "not found"}`, TEAM);
      paymentId = pay.id;
      amount = refundAmount(recorded, pay.amount);
      currency = pay.currency || currency;
    } catch (e: any) {
      if (e instanceof AppError) throw e;
      return await fail(`payment lookup error: ${e?.message || e}`, TEAM);
    }
    if (!(amount > 0)) return await fail("nothing captured to refund", TEAM);
    try {
      const r = await rzp.refundPayment(paymentId, amount, t.requestId, { reason: `SocioPost ${REFUND_DAYS}-day refund`, ref: t.ref });
      // Razorpay: "processed" = done; "pending" = on its way.
      res = { ok: r.ok, status: r.status === "processed" ? "COMPLETED" : r.status, refundId: r.refundId, error: r.error };
    } catch (e: any) {
      return await fail(`refund call error: ${e?.message || e}`, TEAM);
    }
  }
  if (!res.ok) return await fail(`${PROVIDER} refused: ${res.status}${res.issue ? ` (${res.issue})` : ""}${res.error ? ` (${res.error})` : ""}`, TEAM);

  const status: "completed" | "pending" = res.status === "COMPLETED" ? "completed" : "pending";
  let movedToFree = false;
  await prisma.$transaction(async (tx: any) => {
    if (t.kind === "plan") {
      // The payment behind the current plan is the newest plan payment still active.
      const latest = await tx.purchase.findFirst({ where: { workspaceId: t.workspaceId, kind: "subscription", status: "active" }, orderBy: { createdAt: "desc" }, select: { id: true } });
      movedToFree = latest?.id === t.id && !row.workspace?.ltdTierId;
      await tx.purchase.update({ where: { id: t.id }, data: { status: "refunded" } });
      if (movedToFree) {
        const paidPlan = t.planKey ? await tx.plan.findUnique({ where: { key: t.planKey } }) : null;
        await moveToFree(tx, t.workspaceId!, paidPlan);
      }
    } else {
      // The code stops working, so it can't be redeemed after the refund.
      await tx.appSumoCode.update({ where: { id: t.id }, data: { status: "revoked" } });
      await tx.purchase.updateMany({ where: { providerRef: `appsumo:${row.code}` }, data: { status: "refunded" } });
      if (t.workspaceId) {
        const ws = await tx.workspace.findUnique({ where: { id: t.workspaceId }, select: { ltdTierId: true } });
        movedToFree = !!ws && ws.ltdTierId === row.ltdTierId;
        if (movedToFree) await moveToFree(tx, t.workspaceId, tierAllowance(row.ltdTier));
      }
    }
    await tx.refund.update({ where: { id: refundId }, data: { status, amount, currency, providerRefundId: res.refundId || null, error: null, movedToFree } });
  });

  // A refunded plan must not renew and charge again.
  if (movedToFree && t.workspaceId) {
    const { stopRenewals } = await import("./subscriptions");
    await stopRenewals(t.workspaceId, "Refunded by SocioPost").catch((e: any) => logger.error({ err: e?.message, ref: t.ref }, "could not stop renewals after a refund"));
  }

  const amountLabel = fmtMoney(amount, currency);
  const after = t.kind === "lifetime"
    ? `Your lifetime code no longer works.${movedToFree ? " The workspace that used it is now on the Free plan; its posts and connected accounts are kept." : ""}`
    : movedToFree ? "Your workspace is now on the Free plan. Your posts and connected accounts are kept." : "";
  await sendEmail(
    user.email,
    `Your SocioPost refund of ${amountLabel}`,
    (provider === "razorpay"
      ? `Hi,\n\nWe've refunded ${amountLabel} for your ${t.item} to the UPI account, card or bank account it was paid with, through Razorpay. It usually arrives within 5 to 7 business days.`
      : `Hi,\n\nWe've refunded ${amountLabel} for your ${t.item} to the PayPal account or card it was paid with. PayPal usually shows it within a few days; a card can take up to 10 business days.`)
      + `\n\n${after ? after + "\n\n" : ""}Reference: ${res.refundId || t.requestId}\n\nThe SocioPost team`,
  ).catch((e: any) => logger.warn({ err: e?.message }, "refund email failed (refund itself went through)"));

  return { ok: true, status, amount, currency, amountLabel, item: t.item, kind: t.kind, movedToFree };
}

/** Called from a provider webhook: a refund reported as pending has now completed. */
export async function markRefundCompleted(providerRefundId: string): Promise<void> {
  if (!providerRefundId) return;
  await prisma.refund.updateMany({ where: { providerRefundId, status: "pending" }, data: { status: "completed" } });
}

/** Called from the Razorpay webhook: a refund Razorpay reported as pending has failed after all. */
export async function markRefundFailed(providerRefundId: string, error: string): Promise<void> {
  if (!providerRefundId) return;
  await prisma.refund.updateMany({ where: { providerRefundId, status: "pending" }, data: { status: "failed", error } });
}
