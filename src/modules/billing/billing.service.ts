import { prisma } from "../../lib/prisma";
import * as credits from "../credits/credits.service";
import { AppError } from "../../middleware/error";

/** Apply a subscription plan to a workspace: entitlement + fresh wallet allocation. */
export async function applySubscription(workspaceId: string, planKey: string, providerRef: string, amount: number, provider: string) {
  const plan = await prisma.plan.findUnique({ where: { key: planKey } });
  if (!plan) throw new AppError(404, "Unknown plan");

  await prisma.$transaction(async (tx) => {
    await tx.workspace.update({ where: { id: workspaceId }, data: { planId: plan.id, ltdTierId: null } });
    await tx.entitlement.upsert({
      where: { workspaceId },
      update: { maxAccounts: plan.maxAccounts, maxWorkspaces: plan.maxWorkspaces, maxUsers: plan.maxUsers, monthlyUnits: plan.monthlyUnits, textInTokens: plan.textInTokens, textOutTokens: plan.textOutTokens, premiumTextInTokens: plan.premiumTextInTokens, premiumTextOutTokens: plan.premiumTextOutTokens, economyImages: plan.economyImages, advancedImages: plan.advancedImages, adaptivePosts: plan.adaptivePosts, maxPostChars: plan.maxPostChars, storedMedia: plan.storedMedia, premiumModels: plan.premiumModels, storageMb: plan.storageMb },
      create: { workspaceId, maxAccounts: plan.maxAccounts, maxWorkspaces: plan.maxWorkspaces, maxUsers: plan.maxUsers, monthlyUnits: plan.monthlyUnits, textInTokens: plan.textInTokens, textOutTokens: plan.textOutTokens, premiumTextInTokens: plan.premiumTextInTokens, premiumTextOutTokens: plan.premiumTextOutTokens, economyImages: plan.economyImages, advancedImages: plan.advancedImages, adaptivePosts: plan.adaptivePosts, maxPostChars: plan.maxPostChars, storedMedia: plan.storedMedia, premiumModels: plan.premiumModels, storageMb: plan.storageMb },
    });
    await tx.creditWallet.upsert({
      where: { workspaceId },
      update: { textInRemaining: plan.textInTokens, textOutRemaining: plan.textOutTokens, premiumTextInRemaining: plan.premiumTextInTokens, premiumTextOutRemaining: plan.premiumTextOutTokens, economyImages: plan.economyImages, advancedImages: plan.advancedImages, unitsRemaining: plan.monthlyUnits, adaptiveRemaining: plan.adaptivePosts, periodStart: new Date() },
      create: { workspaceId, textInRemaining: plan.textInTokens, textOutRemaining: plan.textOutTokens, premiumTextInRemaining: plan.premiumTextInTokens, premiumTextOutRemaining: plan.premiumTextOutTokens, economyImages: plan.economyImages, advancedImages: plan.advancedImages, unitsRemaining: plan.monthlyUnits, adaptiveRemaining: plan.adaptivePosts },
    });
    await tx.purchase.create({ data: { workspaceId, kind: "subscription", amount, provider, providerRef, status: "active", periodEnd: new Date(Date.now() + 31 * 864e5) } });
  });
}

/** Apply an add-on bundle: top up credits and bump entitlement extras. */
export async function applyAddon(workspaceId: string, bundleKey: string, providerRef: string, provider: string) {
  const bundle = await prisma.addOnBundle.findUnique({ where: { key: bundleKey } });
  if (!bundle) throw new AppError(404, "Unknown bundle");

  await prisma.entitlement.update({
    where: { workspaceId },
    data: {
      maxAccounts: { increment: bundle.extraAccounts },
      maxWorkspaces: { increment: bundle.extraWorkspaces },
      maxUsers: { increment: bundle.extraUsers },
      storageMb: { increment: bundle.storageMb },
      ...(bundle.premiumModels ? { premiumModels: true } : {}),
    },
  });
  await credits.grant(
    workspaceId,
    { textIn: bundle.textInTokens, textOut: bundle.textOutTokens, economyImages: bundle.economyImages, advancedImages: bundle.advancedImages, adaptive: bundle.adaptivePosts },
    "grant",
    `addon:${bundleKey}`,
  );
  await prisma.purchase.create({ data: { workspaceId, bundleId: bundle.id, kind: "addon_one_time", amount: bundle.price, provider, providerRef, status: "active" } });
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
