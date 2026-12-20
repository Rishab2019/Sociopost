import { prisma } from "../../lib/prisma";
import { AppError } from "../../middleware/error";
import { logger } from "../../lib/logger";

/**
 * Redeem an AppSumo code against a workspace. Idempotent and race-safe:
 * the code flips available -> redeemed via a guarded updateMany, so a double
 * submit or concurrent request can't redeem twice.
 */
export async function redeemCode(code: string, workspaceId: string) {
  const existing = await prisma.appSumoCode.findUnique({ where: { code }, include: { ltdTier: true } });
  if (!existing) throw new AppError(404, "Code not found");
  if (existing.status === "redeemed" && existing.redeemedByWorkspaceId === workspaceId) {
    return { tier: existing.ltdTier.name, alreadyRedeemed: true };
  }
  if (existing.status !== "available") throw new AppError(409, `Code is ${existing.status}`);

  const tier = existing.ltdTier;

  const out = await prisma.$transaction(async (tx) => {
    const claim = await tx.appSumoCode.updateMany({
      where: { id: existing.id, status: "available" },
      data: { status: "redeemed", redeemedByWorkspaceId: workspaceId, redeemedAt: new Date() },
    });
    if (claim.count !== 1) throw new AppError(409, "Code was just redeemed");

    // Apply the lifetime tier to the workspace: entitlement + wallet allocation.
    await tx.workspace.update({ where: { id: workspaceId }, data: { ltdTierId: tier.id, planId: null, paidUntil: null } });
    await tx.entitlement.upsert({
      where: { workspaceId },
      update: {
        maxAccounts: tier.maxAccounts, maxWorkspaces: tier.maxWorkspaces, maxUsers: tier.maxUsers,
        monthlyUnits: tier.monthlyUnits, textInTokens: tier.textInTokens, textOutTokens: tier.textOutTokens,
        adaptivePosts: tier.adaptivePosts, maxPostChars: tier.maxPostChars, maxAccountsPerPost: tier.maxAccountsPerPost, storedMedia: tier.storedMedia, storageMb: tier.storageMb, economyImages: tier.economyImages, advancedImages: 0, premiumTextInTokens: 0n, premiumTextOutTokens: 0n, premiumModels: false,
      },
      create: {
        workspaceId, maxAccounts: tier.maxAccounts, maxWorkspaces: tier.maxWorkspaces, maxUsers: tier.maxUsers,
        monthlyUnits: tier.monthlyUnits, textInTokens: tier.textInTokens, textOutTokens: tier.textOutTokens,
        adaptivePosts: tier.adaptivePosts, maxPostChars: tier.maxPostChars, maxAccountsPerPost: tier.maxAccountsPerPost, storedMedia: tier.storedMedia, storageMb: tier.storageMb, economyImages: tier.economyImages,
      },
    });
    await tx.creditWallet.upsert({
      where: { workspaceId },
      update: { textInRemaining: tier.textInTokens, textOutRemaining: tier.textOutTokens, premiumTextInRemaining: 0n, premiumTextOutRemaining: 0n, economyImages: tier.economyImages, advancedImages: 0, unitsRemaining: tier.monthlyUnits, adaptiveRemaining: tier.adaptivePosts, periodStart: new Date() },
      create: { workspaceId, textInRemaining: tier.textInTokens, textOutRemaining: tier.textOutTokens, economyImages: tier.economyImages, unitsRemaining: tier.monthlyUnits, adaptiveRemaining: tier.adaptivePosts },
    });
    await tx.purchase.create({
      data: { workspaceId, kind: "ltd", amount: tier.oneTimePrice, provider: "appsumo", providerRef: `appsumo:${existing.code}`, status: "active" },
    });

    return { tier: tier.name, alreadyRedeemed: false };
  });
  // The lifetime deal replaces a monthly/yearly plan: stop it from renewing.
  const { stopRenewals } = await import("../billing/subscriptions");
  await stopRenewals(workspaceId, "Replaced by a SocioPost lifetime deal").catch((e: any) => logger.error({ err: e?.message, workspaceId }, "could not stop renewals after a lifetime redeem"));
  return out;
}
