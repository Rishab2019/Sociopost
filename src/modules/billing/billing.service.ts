import { prisma } from "../../lib/prisma";
import * as credits from "../credits/credits.service";
import { AppError } from "../../middleware/error";
import { prepaidUntil, renewalDate } from "./period";

const bmax = (a: bigint, b: bigint) => (a > b ? a : b);
const bmin = (a: bigint, b: bigint) => (a < b ? a : b);
const nmax = (a: number, b: number) => Math.max(a, b);
const nmin = (a: number, b: number) => Math.min(a, b);

/**
 * Apply a subscription plan to a workspace: update entitlement + allocate the wallet.
 *
 * Wallet allocation depends on how the plan is changing (compared by displayOrder):
 *  - new / first-time, or same-plan renewal  -> full fresh allocation, period reset to now.
 *  - UPGRADE (to a higher plan, mid-cycle)    -> carry over usage: add only the per-resource
 *    DIFFERENCE between the plans. Remaining becomes "new plan allowance minus what was already
 *    used", so total monthly consumption can never exceed the highest plan reached (margin-safe),
 *    and the billing period is kept (a full reset happens at the normal renewal).
 *  - DOWNGRADE (to a lower plan, mid-cycle)   -> clamp each balance down to the new allowance,
 *    period kept. (Usually you'd schedule this for period end; clamping is the safe interim.)
 */
export async function applySubscription(workspaceId: string, planKey: string, providerRef: string, amount: number, provider: string, interval: string = "monthly", currency?: string, opts: { paidUntil?: Date } = {}): Promise<boolean> {
  const plan = await prisma.plan.findUnique({ where: { key: planKey } });
  if (!plan) throw new AppError(404, "Unknown plan");
  // Already applied for this payment (a second webhook event, or a retry after a
  // partial failure): never grant twice.
  if (await alreadyApplied(providerRef)) return false;

  await prisma.$transaction(async (tx) => {
    const ws = await tx.workspace.findUnique({ where: { id: workspaceId }, include: { plan: true } });
    const wallet = await tx.creditWallet.findUnique({ where: { workspaceId } });
    const cur = ws?.plan ?? null;

    const mode: "fresh" | "upgrade" | "downgrade" =
      !wallet || !cur ? "fresh"
      : plan.displayOrder > cur.displayOrder ? "upgrade"
      : plan.displayOrder < cur.displayOrder ? "downgrade"
      : "fresh"; // same tier -> treat as renewal (fresh allocation)

    // Every paid period ends. An auto-renewing plan passes PayPal's next billing
    // date; a one-time payment runs one period from now (or from the current end,
    // when the same plan is paid again early).
    const paidUntil = opts.paidUntil ?? prepaidUntil(new Date(), ws?.paidUntil, cur?.id === plan.id, interval);
    await tx.workspace.update({ where: { id: workspaceId }, data: { planId: plan.id, ltdTierId: null, paidUntil } });

    const ent = { maxAccounts: plan.maxAccounts, maxWorkspaces: plan.maxWorkspaces, maxUsers: plan.maxUsers, monthlyUnits: plan.monthlyUnits, textInTokens: plan.textInTokens, textOutTokens: plan.textOutTokens, premiumTextInTokens: plan.premiumTextInTokens, premiumTextOutTokens: plan.premiumTextOutTokens, economyImages: plan.economyImages, advancedImages: plan.advancedImages, adaptivePosts: plan.adaptivePosts, maxPostChars: plan.maxPostChars, maxAccountsPerPost: plan.maxAccountsPerPost, storedMedia: plan.storedMedia, premiumModels: plan.premiumModels, storageMb: plan.storageMb };
    await tx.entitlement.upsert({ where: { workspaceId }, update: ent, create: { workspaceId, ...ent } });

    // Full allocation for a fresh subscription / renewal, and for the wallet's first creation.
    const full = { textInRemaining: plan.textInTokens, textOutRemaining: plan.textOutTokens, premiumTextInRemaining: plan.premiumTextInTokens, premiumTextOutRemaining: plan.premiumTextOutTokens, economyImages: plan.economyImages, advancedImages: plan.advancedImages, unitsRemaining: plan.monthlyUnits, adaptiveRemaining: plan.adaptivePosts };

    if (!wallet) {
      await tx.creditWallet.create({ data: { workspaceId, ...full } });
    } else if (mode === "fresh") {
      await tx.creditWallet.update({ where: { workspaceId }, data: { ...full, periodStart: new Date() } });
    } else if (mode === "upgrade") {
      // Carry over usage: remaining += max(0, newAllowance - oldAllowance). Period unchanged.
      const o = cur!;
      await tx.creditWallet.update({
        where: { workspaceId },
        data: {
          textInRemaining: wallet.textInRemaining + bmax(0n, plan.textInTokens - o.textInTokens),
          textOutRemaining: wallet.textOutRemaining + bmax(0n, plan.textOutTokens - o.textOutTokens),
          premiumTextInRemaining: wallet.premiumTextInRemaining + bmax(0n, plan.premiumTextInTokens - o.premiumTextInTokens),
          premiumTextOutRemaining: wallet.premiumTextOutRemaining + bmax(0n, plan.premiumTextOutTokens - o.premiumTextOutTokens),
          economyImages: wallet.economyImages + nmax(0, plan.economyImages - o.economyImages),
          advancedImages: wallet.advancedImages + nmax(0, plan.advancedImages - o.advancedImages),
          unitsRemaining: wallet.unitsRemaining + nmax(0, plan.monthlyUnits - o.monthlyUnits),
          adaptiveRemaining: wallet.adaptiveRemaining + nmax(0, plan.adaptivePosts - o.adaptivePosts),
        },
      });
    } else {
      // downgrade: never give more than the new plan allows; keep the period.
      await tx.creditWallet.update({
        where: { workspaceId },
        data: {
          textInRemaining: bmin(wallet.textInRemaining, plan.textInTokens),
          textOutRemaining: bmin(wallet.textOutRemaining, plan.textOutTokens),
          premiumTextInRemaining: bmin(wallet.premiumTextInRemaining, plan.premiumTextInTokens),
          premiumTextOutRemaining: bmin(wallet.premiumTextOutRemaining, plan.premiumTextOutTokens),
          economyImages: nmin(wallet.economyImages, plan.economyImages),
          advancedImages: nmin(wallet.advancedImages, plan.advancedImages),
          unitsRemaining: nmin(wallet.unitsRemaining, plan.monthlyUnits),
          adaptiveRemaining: nmin(wallet.adaptiveRemaining, plan.adaptivePosts),
        },
      });
    }

    await tx.purchase.create({ data: { workspaceId, kind: "subscription", amount, provider, providerRef, status: "active", periodEnd: renewalDate(paidUntil), planKey: plan.key, interval: interval === "annual" ? "annual" : "monthly", currency: currency || null } });
  });
  return true;
}

/** Apply an add-on bundle: top up credits and bump entitlement extras. */
export async function applyAddon(workspaceId: string, bundleKey: string, providerRef: string, provider: string, paid?: { amount: number; currency: string }): Promise<boolean> {
  const bundle = await prisma.addOnBundle.findUnique({ where: { key: bundleKey } });
  if (!bundle) throw new AppError(404, "Unknown bundle");
  if (await alreadyApplied(providerRef)) return false;

  await prisma.entitlement.update({
    where: { workspaceId },
    data: {
      maxAccounts: { increment: bundle.extraAccounts },
      maxWorkspaces: { increment: bundle.extraWorkspaces },
      maxUsers: { increment: bundle.extraUsers },
      storageMb: { increment: bundle.storageMb },
      storedMedia: { increment: bundle.storedMedia },
      ...(bundle.premiumModels ? { premiumModels: true } : {}),
    },
  });
  await credits.grant(
    workspaceId,
    { textIn: bundle.textInTokens, textOut: bundle.textOutTokens, economyImages: bundle.economyImages, advancedImages: bundle.advancedImages, adaptive: bundle.adaptivePosts },
    "grant",
    `addon:${bundleKey}`,
  );
  await prisma.purchase.create({ data: { workspaceId, bundleId: bundle.id, kind: "addon_one_time", amount: paid && paid.amount > 0 ? paid.amount : bundle.price, currency: paid && paid.amount > 0 ? paid.currency : null, provider, providerRef, status: "active" } });
  return true;
}

async function alreadyApplied(providerRef: string): Promise<boolean> {
  if (!providerRef) return false;
  return !!(await prisma.purchase.findUnique({ where: { providerRef } }));
}

/** Idempotency: record a webhook event; returns false if already processed. */
export async function markWebhook(provider: string, eventId: string): Promise<boolean> {
  try {
    await prisma.webhookEvent.create({ data: { provider, eventId } });
    return true;
  } catch {
    return false; // unique violation -> already handled
  }
}

/** Undo markWebhook when fulfilment failed, so the provider's retry can finish it. */
export async function unmarkWebhook(provider: string, eventId: string): Promise<void> {
  await prisma.webhookEvent.deleteMany({ where: { provider, eventId } });
}
