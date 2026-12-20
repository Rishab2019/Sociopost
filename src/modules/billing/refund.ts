import { prisma } from "../../lib/prisma";
import { logger } from "../../lib/logger";
import { sendEmail } from "../../lib/email";
import { AppError } from "../../middleware/error";
import { getCapture, paypalConfigured, refundCapture, type RefundResult } from "../../lib/paypal";
import { fmtMoney } from "./fulfil";

// SocioPost's refund promise: any paid plan payment can be refunded in full
// within 7 days, no questions asked, from the support chat.
//  - Only what that payment charged, never more (capped by what PayPal captured).
//  - Once per payment (Refund.purchaseId is unique).
//  - Once per account (Refund.accountKey is unique), so nobody can buy, use the
//    plan's allowance, refund and buy again in a loop.
//  - Refunding the payment behind the workspace's current plan moves it to Free.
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
  purchaseId: string;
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
  if (p.kind !== "subscription") return no("not_a_plan");
  if (!(p.amount > 0) || !p.providerRef) return no("nothing_charged");
  if (p.status === "refunded" || (opts.existing && opts.existing.status !== "failed")) return no("already_refunded");
  if (opts.accountUsed) return no("account_used");
  // A retry of a refund that failed at PayPal counts from when it was first asked for.
  const askedAt = opts.existing?.status === "failed" ? opts.existing.createdAt : opts.now;
  if (askedAt.getTime() > deadline.getTime()) return no("too_late");
  if (p.provider !== "paypal") return no("paid_another_way");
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
  purchaseId: string;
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

/** The account owner's recent payments, each with whether it can be refunded now and why not. */
export async function listRefundable(userId: string, now = new Date()): Promise<{ policyDays: number; accountRefund: { status: string; amountLabel: string } | null; items: RefundableItem[] }> {
  const ids = await ownedWorkspaceIds(userId);
  const accountRefund = await prisma.refund.findUnique({ where: { accountKey: userId } });
  if (!ids.length) return { policyDays: REFUND_DAYS, accountRefund: accountRefund ? { status: accountRefund.status, amountLabel: fmtMoney(accountRefund.amount, accountRefund.currency) } : null, items: [] };
  const since = new Date(now.getTime() - LIST_DAYS * DAY_MS);
  const purchases = await prisma.purchase.findMany({
    where: { workspaceId: { in: ids }, createdAt: { gte: since }, kind: { in: ["subscription", "addon_one_time"] } },
    include: { workspace: { select: { name: true, plan: { select: { name: true } } } }, bundle: { select: { name: true } }, refund: true },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  const plans = await prisma.plan.findMany({ select: { key: true, name: true } });
  const planName = new Map<string, string>(plans.map((p: { key: string; name: string }) => [p.key, p.name]));
  const items = purchases.map((p: any): RefundableItem => {
    const d = refundDecision(p, { now, existing: p.refund, accountUsed: !!accountRefund && accountRefund.purchaseId !== p.id });
    const currency = p.refund?.currency || p.currency || process.env.PAYPAL_CURRENCY || "USD";
    const item = p.kind === "subscription" ? planLabel(p.planKey ? planName.get(p.planKey) : p.workspace?.plan?.name, p.interval) : `${p.bundle?.name || "Add-on"} (add-on pack)`;
    return {
      purchaseId: p.id,
      item,
      workspace: p.workspace?.name || "",
      amount: p.amount,
      currency,
      amountLabel: fmtMoney(p.amount, currency),
      paidAt: p.createdAt.toISOString(),
      deadline: d.deadline.toISOString(),
      eligible: d.eligible,
      reason: d.reason,
      message: d.reason ? REASON_TEXT[d.reason] : undefined,
      refundStatus: p.refund?.status,
    };
  });
  return { policyDays: REFUND_DAYS, accountRefund: accountRefund ? { status: accountRefund.status, amountLabel: fmtMoney(accountRefund.amount, accountRefund.currency) } : null, items };
}

/** Puts the workspace on Free after its current plan's payment was refunded. Runs inside the caller's transaction. */
async function moveToFree(tx: any, workspaceId: string, paidPlanKey: string | null): Promise<void> {
  const ws = await tx.workspace.findUnique({ where: { id: workspaceId }, include: { plan: true } });
  const free = await tx.plan.findUnique({ where: { key: "free" } });
  const paid = paidPlanKey ? await tx.plan.findUnique({ where: { key: paidPlanKey } }) : ws?.plan ?? null;
  const addons = await tx.purchase.findMany({ where: { workspaceId, kind: "addon_one_time", status: "active" }, include: { bundle: true } });
  const ent = freeEntitlement(free, addons.map((a: any) => a.bundle).filter(Boolean));
  await tx.workspace.update({ where: { id: workspaceId }, data: { planId: free?.id ?? null } });
  await tx.entitlement.upsert({ where: { workspaceId }, update: ent, create: { workspaceId, ...ent } });
  const wallet = await tx.creditWallet.findUnique({ where: { workspaceId } });
  if (wallet) {
    const next = walletAfterRefund(wallet, paid, free);
    await tx.creditWallet.update({ where: { workspaceId }, data: next });
    await tx.creditLedger.create({
      data: { walletId: wallet.id, kind: "deduct", resource: "units", amount: BigInt(next.unitsRemaining - wallet.unitsRemaining), balanceAfter: BigInt(next.unitsRemaining), actor: "system:refund", reason: "plan refunded: moved to Free" },
    });
  }
}

export interface RefundOutcome {
  ok: true;
  status: "completed" | "pending";
  amount: number;
  currency: string;
  amountLabel: string;
  item: string;
  movedToFree: boolean;
}

type FailHook = (info: { email: string; userId: string; item: string; amountLabel: string; problem: string }) => Promise<void>;

/**
 * Refunds one plan payment for its account owner, after checking every rule
 * again on the server. onFail is told when PayPal won't take the refund, so a
 * person can follow up (the support module passes the team's inbox).
 */
export async function requestRefund(user: { id: string; email: string }, purchaseId: string, opts: { now?: Date; onFail?: FailHook } = {}): Promise<RefundOutcome> {
  const now = opts.now || new Date();
  const p = await prisma.purchase.findUnique({ where: { id: purchaseId }, include: { refund: true, workspace: { select: { name: true, ltdTierId: true, plan: { select: { name: true } } } } } });
  // Only the workspace's owner can refund its payments; anyone else sees "not found".
  const owner = p ? await prisma.workspaceMember.findUnique({ where: { workspaceId_userId: { workspaceId: p.workspaceId, userId: user.id } } }) : null;
  if (!p || !owner || owner.memberRole !== "OWNER") throw new AppError(404, "I couldn't find that payment on your account.");

  const accountRefund = await prisma.refund.findUnique({ where: { accountKey: user.id } });
  const d = refundDecision(p, { now, existing: p.refund, accountUsed: !!accountRefund && accountRefund.purchaseId !== p.id });
  if (!d.eligible) throw new AppError(409, REASON_TEXT[d.reason!]);
  if (!paypalConfigured()) throw new AppError(503, "Refunds aren't available right now. Use \"Talk to a person\" and the team will help.");

  const plan = p.planKey ? await prisma.plan.findUnique({ where: { key: p.planKey }, select: { name: true } }) : null;
  const item = planLabel(plan?.name || p.workspace?.plan?.name, p.interval);
  const requestId = `sociopost-refund-${p.id}`;

  // Claim the refund first. The unique keys make a second click, a second tab or
  // a second payment on the same account stop here, before PayPal is called.
  let refundId: string;
  if (p.refund) {
    const claimed = await prisma.refund.updateMany({ where: { id: p.refund.id, status: "failed" }, data: { status: "pending", error: null } });
    if (claimed.count !== 1) throw new AppError(409, REASON_TEXT.already_refunded);
    refundId = p.refund.id;
  } else {
    try {
      const row = await prisma.refund.create({
        data: { purchaseId: p.id, workspaceId: p.workspaceId, userId: user.id, email: user.email, accountKey: user.id, amount: 0, currency: p.currency || process.env.PAYPAL_CURRENCY || "USD", provider: "paypal", requestId, status: "pending", planKey: p.planKey },
      });
      refundId = row.id;
    } catch (e: any) {
      if (e?.code === "P2002") throw new AppError(409, String(e?.meta?.target || "").includes("accountKey") ? REASON_TEXT.account_used : REASON_TEXT.already_refunded);
      throw e;
    }
  }

  const fail = async (problem: string, buyerMsg: string): Promise<never> => {
    await prisma.refund.update({ where: { id: refundId }, data: { status: "failed", error: problem.slice(0, 500) } }).catch(() => {});
    logger.warn({ purchaseId: p.id, problem }, "refund not completed");
    if (opts.onFail) await opts.onFail({ email: user.email, userId: user.id, item, amountLabel: fmtMoney(p.amount, p.currency || "USD"), problem }).catch(() => {});
    throw new AppError(502, buyerMsg);
  };
  const TEAM = "PayPal didn't take the refund just now, so I've passed it to the SocioPost team. They'll finish it and reply to your account email.";

  // What PayPal really charged for this payment, and whether any of it went back already.
  let amount = 0;
  let currency = p.currency || "USD";
  try {
    const cap = await getCapture(p.providerRef!);
    if (cap.ok && (cap.status === "REFUNDED" || cap.status === "PARTIALLY_REFUNDED")) {
      await prisma.refund.update({ where: { id: refundId }, data: { status: "failed", error: `PayPal shows this capture as ${cap.status} already` } });
      throw new AppError(409, REASON_TEXT.already_refunded);
    }
    if (!cap.ok || cap.status !== "COMPLETED") return await fail(`capture lookup: ${cap.status}`, TEAM);
    amount = refundAmount(p.amount, cap.amountMinor);
    currency = cap.currency || currency;
  } catch (e: any) {
    if (e instanceof AppError) throw e;
    return await fail(`capture lookup error: ${e?.message || e}`, TEAM);
  }
  if (!(amount > 0)) return await fail("nothing captured to refund", TEAM);

  let res: RefundResult;
  try {
    res = await refundCapture(p.providerRef!, amount, currency, requestId, `SocioPost ${REFUND_DAYS}-day refund`);
  } catch (e: any) {
    return await fail(`refund call error: ${e?.message || e}`, TEAM);
  }
  if (!res.ok) return await fail(`PayPal refused: ${res.status}${res.issue ? ` (${res.issue})` : ""}`, TEAM);

  const status: "completed" | "pending" = res.status === "COMPLETED" ? "completed" : "pending";
  let movedToFree = false;
  await prisma.$transaction(async (tx: any) => {
    // The payment behind the current plan is the newest plan payment still active.
    const latest = await tx.purchase.findFirst({ where: { workspaceId: p.workspaceId, kind: "subscription", status: "active" }, orderBy: { createdAt: "desc" }, select: { id: true } });
    movedToFree = latest?.id === p.id && !p.workspace?.ltdTierId;
    await tx.purchase.update({ where: { id: p.id }, data: { status: "refunded" } });
    if (movedToFree) await moveToFree(tx, p.workspaceId, p.planKey);
    await tx.refund.update({ where: { id: refundId }, data: { status, amount, currency, providerRefundId: res.refundId || null, error: null, movedToFree } });
  });

  const amountLabel = fmtMoney(amount, currency);
  await sendEmail(
    user.email,
    `Your SocioPost refund of ${amountLabel}`,
    `Hi,\n\nWe've refunded ${amountLabel} for your ${item} to the PayPal account or card you paid with. PayPal usually shows it within a few days; a card can take up to 10 business days.\n\n${movedToFree ? "Your workspace is now on the Free plan. Your posts and connected accounts are kept.\n\n" : ""}Reference: ${res.refundId || requestId}\n\nThe SocioPost team`,
  ).catch((e: any) => logger.warn({ err: e?.message }, "refund email failed (refund itself went through)"));

  return { ok: true, status, amount, currency, amountLabel, item, movedToFree };
}

/** Called from the PayPal webhook: a refund PayPal reported as PENDING has now completed. */
export async function markRefundCompleted(providerRefundId: string): Promise<void> {
  if (!providerRefundId) return;
  await prisma.refund.updateMany({ where: { providerRefundId, status: "pending" }, data: { status: "completed" } });
}
