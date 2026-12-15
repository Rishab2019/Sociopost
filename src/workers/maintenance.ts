import { prisma } from "../lib/prisma";
import { deleteObject } from "../lib/storage";
import { logger } from "../lib/logger";

const MONTH_MS = 30 * 864e5;

/**
 * Monthly allowance reset: when a wallet's period is older than ~30 days, refill
 * balances from the workspace's entitlement (plan or LTD). Allowances reset — they
 * are NOT banked, per spec. Appends an allocation entry to the ledger.
 */
export async function resetAllowances() {
  const cutoff = new Date(Date.now() - MONTH_MS);
  const wallets = await prisma.creditWallet.findMany({
    where: { periodStart: { lt: cutoff } },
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
