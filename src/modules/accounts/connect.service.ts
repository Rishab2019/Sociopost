import { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { encrypt } from "../../lib/crypto";
import { AppError } from "../../middleware/error";
import { isAdminWorkspace } from "../../lib/freePlan";

export interface NewAccount {
  platformKey: string;
  handle: string;
  displayName?: string | null;
  externalId?: string | null;
  accessToken: string;
  refreshToken?: string | null;
  expiresAt?: Date | null;
  meta?: Record<string, unknown> | null;
}

/** How many more accounts this workspace may connect (Infinity when no entitlement row). */
export async function remainingSlots(workspaceId: string): Promise<number> {
  // Admins connect as many accounts as they like.
  if (await isAdminWorkspace(workspaceId)) return Number.POSITIVE_INFINITY;
  const ent = await prisma.entitlement.findUnique({ where: { workspaceId } });
  if (!ent) return Number.POSITIVE_INFINITY;
  const count = await prisma.socialAccount.count({ where: { workspaceId } });
  return Math.max(0, ent.maxAccounts - count);
}

/**
 * Create a connected account, or — when the same platform + external id is
 * already connected in this workspace — replace its token (a reconnect). A
 * reconnect never counts against the account limit.
 */
export async function upsertAccount(workspaceId: string, a: NewAccount): Promise<{ id: string; handle: string; status: string; reconnected: boolean }> {
  const platform = await prisma.socialPlatform.findUnique({ where: { key: a.platformKey } });
  if (!platform) throw new AppError(404, "Unknown platform");

  const tokenData = {
    accessEnc: encrypt(a.accessToken),
    refreshEnc: a.refreshToken ? encrypt(a.refreshToken) : null,
    expiresAt: a.expiresAt ?? null,
  };
  const meta = a.meta ? (a.meta as Prisma.InputJsonValue) : Prisma.DbNull;

  if (a.externalId) {
    const existing = await prisma.socialAccount.findFirst({
      where: { workspaceId, platformId: platform.id, externalId: a.externalId },
    });
    if (existing) {
      const updated = await prisma.socialAccount.update({
        where: { id: existing.id },
        data: {
          handle: a.handle,
          displayName: a.displayName ?? existing.displayName,
          status: "connected",
          meta,
          token: { upsert: { create: tokenData, update: tokenData } },
        },
      });
      return { id: updated.id, handle: updated.handle, status: updated.status, reconnected: true };
    }
  }

  if ((await remainingSlots(workspaceId)) < 1) throw new AppError(402, "Account limit reached — upgrade to connect more");

  const created = await prisma.socialAccount.create({
    data: {
      workspaceId,
      platformId: platform.id,
      handle: a.handle,
      displayName: a.displayName ?? null,
      externalId: a.externalId ?? null,
      meta,
      token: { create: tokenData },
    },
  });
  return { id: created.id, handle: created.handle, status: created.status, reconnected: false };
}
