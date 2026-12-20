import { prisma } from "../lib/prisma";
import { deleteObject } from "../lib/storage";
import { logger } from "../lib/logger";
import { draftRetentionDays } from "../lib/draftRetention";

const MONTH_MS = 30 * 864e5;

/**
 * Monthly allowance reset: when a wallet's period is older than ~30 days, refill
 * balances from the workspace's entitlement (plan or LTD). Allowances reset — they
 * are NOT banked, per spec. Appends an allocation entry to the ledger.
 */
export async function resetAllowances() {
  const cutoff = new Date(Date.now() - MONTH_MS);
  const wallets = await prisma.creditWallet.findMany({
    // A plan whose paid time ran out is moved to Free by expirePaidPlans; don't
    // refill it from the paid allowance in the meantime.
    where: { periodStart: { lt: cutoff }, workspace: { OR: [{ paidUntil: null }, { paidUntil: { gte: new Date() } }] } },
    include: { workspace: { include: { entitlement: true } } },
    take: 500,
  });
  for (const w of wallets) {
    const ent = w.workspace.entitlement;
    if (!ent) continue;
    await prisma.$transaction(async (tx) => {
      const updated = await tx.creditWallet.update({
        where: { id: w.id },
        data: {
          textInRemaining: ent.textInTokens,
          textOutRemaining: ent.textOutTokens,
          premiumTextInRemaining: ent.premiumTextInTokens,
          premiumTextOutRemaining: ent.premiumTextOutTokens,
          economyImages: ent.economyImages,
          advancedImages: ent.advancedImages,
          unitsRemaining: ent.monthlyUnits,
          adaptiveRemaining: ent.adaptivePosts,
          periodStart: new Date(),
        },
      });
      await tx.creditLedger.create({
        data: { walletId: w.id, kind: "allocation", resource: "units", amount: BigInt(ent.monthlyUnits), balanceAfter: BigInt(updated.unitsRemaining), actor: "system:reset", reason: "monthly allocation" },
      });
    });
  }
  if (wallets.length) logger.info({ count: wallets.length }, "allowances reset");
}

/**
 * Delete transient media older than 24h (uploads kept only until a post is published).
 * Saved library assets (transient=false) are never touched.
 */
export async function cleanupTransientMedia() {
  const cutoff = new Date(Date.now() - 864e5);
  // A draft or a post scheduled more than a day ahead still needs its image: skip any
  // key a not-yet-published destination points at. publish.service purges it once the post finishes.
  const pending = await prisma.postDestination.findMany({
    where: { status: { in: [...PENDING_DEST_STATUSES] } },
    select: { mediaKeys: true },
  });
  const inUse = [...keysInUse(pending)];
  const stale = await prisma.mediaAsset.findMany({
    where: { transient: true, createdAt: { lt: cutoff }, ...(inUse.length ? { storageKey: { notIn: inUse } } : {}) },
    take: 500,
  });
  for (const a of stale) {
    try {
      await deleteObject(a.storageKey);
    } catch (e) {
      logger.warn({ key: a.storageKey }, "storage delete failed");
    }
    await prisma.mediaAsset.delete({ where: { id: a.id } });
  }
  if (stale.length) logger.info({ count: stale.length }, "transient media cleaned");
}

/** Destination states whose media must survive until they publish. */
export const PENDING_DEST_STATUSES = ["DRAFT", "SCHEDULED", "QUEUED", "PUBLISHING", "RETRY_PENDING"] as const;

/** Storage keys referenced by the given destinations' mediaKeys (a JSON array of strings). */
export function keysInUse(dests: { mediaKeys: unknown }[]): Set<string> {
  const out = new Set<string>();
  for (const d of dests) if (Array.isArray(d.mediaKeys)) for (const k of d.mediaKeys) if (typeof k === "string") out.add(k);
  return out;
}

/**
 * Delete drafts that have outlived their plan's retention (see lib/draftRetention).
 * Only posts whose every destination is still a draft are touched. Their images
 * become unreferenced and are removed by cleanupTransientMedia on a later run.
 */
export async function expireDrafts(now = new Date()) {
  const cutoff = new Date(now.getTime() - 864e5); // no plan keeps drafts less than a day
  const candidates = await prisma.post.findMany({
    where: { status: "draft", updatedAt: { lt: cutoff }, destinations: { every: { status: "DRAFT" } } },
    select: { id: true, updatedAt: true, workspace: { select: { plan: { select: { key: true } }, ltdTier: { select: { key: true } }, members: { where: { user: { role: "ADMIN" } }, select: { userId: true }, take: 1 } } } },
    orderBy: { updatedAt: "asc" },
    take: 500,
  });
  // Admin workspaces keep drafts until they're deleted, like the top plans.
  const expired = candidates.filter((p) => !p.workspace?.members?.length && isDraftExpired(p.updatedAt, draftRetentionDays(p.workspace?.plan?.key, p.workspace?.ltdTier?.key), now));
  if (!expired.length) return;
  const ids = expired.map((p) => p.id);
  // Destinations go with their post (onDelete: Cascade). Re-checking status and age
  // skips a draft that was scheduled or saved again since it was read.
  await prisma.post.deleteMany({ where: { id: { in: ids }, status: "draft", updatedAt: { lt: cutoff } } });
  logger.info({ count: ids.length }, "expired drafts deleted");
}

/** True when a draft last saved at `savedAt` is past `days` (null = kept until deleted). */
export function isDraftExpired(savedAt: Date, days: number | null, now = new Date()): boolean {
  return days != null && now.getTime() - savedAt.getTime() > days * 864e5;
}

/**
 * Drop sign-in leftovers: OAuth states nobody returned from, and account choices
 * (which hold encrypted tokens) the user never finished picking.
 */
export async function cleanupOAuthLeftovers(now = new Date()) {
  await prisma.oAuthState.deleteMany({ where: { expiresAt: { lt: now } } });
  await prisma.pendingConnection.deleteMany({ where: { expiresAt: { lt: now } } });
}
