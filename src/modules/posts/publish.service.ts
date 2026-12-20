import { prisma } from "../../lib/prisma";
import { logger } from "../../lib/logger";
import { freshAccessToken, tokenExpired } from "../oauth/refresh";
import { kindFromUrl } from "../integrations/adapters/media";
import type { MediaItem } from "../integrations/adapters/types";
import { presignDownload, deleteObject } from "../../lib/storage";
import { isExternalUrl, ownsKey } from "../../lib/mediaKeys";
import { adapterFor } from "../integrations/registry";
import { validateForPlatform } from "../integrations/validate";
import * as credits from "../credits/credits.service";

// Networks that fetch media by URL need a publicly reachable link at publish time.
// Each item carries its kind (from the stored asset, else guessed from the file name)
// so adapters can pick the right endpoint for images vs video.
// Only this workspace's own files are used (a key naming another workspace's file
// is skipped); external links are fetched later through publicFetch.
export async function resolveMedia(keys: unknown, workspaceId: string): Promise<MediaItem[]> {
  if (!Array.isArray(keys)) return [];
  keys = (keys as unknown[]).filter((k) => typeof k === "string" && (isExternalUrl(k) || ownsKey(k, workspaceId)));
  const stored = (keys as string[]).filter((k) => !isExternalUrl(k));
  const assets = stored.length ? await prisma.mediaAsset.findMany({ where: { storageKey: { in: stored }, workspaceId } }) : [];
  const kindOf = new Map(assets.map((a) => [a.storageKey, a.kind === "video" ? "video" : "image"] as const));
  const out: MediaItem[] = [];
  for (const k of keys as string[]) {
    if (typeof k !== "string") continue;
    if (/^https?:\/\//.test(k)) out.push({ url: k, kind: kindFromUrl(k) }); // user-supplied external file
    else {
      const url = await presignDownload(k);
      if (url) out.push({ url, kind: kindOf.get(k) ?? kindFromUrl(k) });
    }
  }
  return out;
}

const MAX_ATTEMPTS = 3;

/**
 * Publish a single destination. Idempotent-ish: once PUBLISHED it won't re-publish.
 * Each destination has its own job/status; a failure on one never affects siblings.
 */
export async function publishDestination(destId: string): Promise<void> {
  const dest = await prisma.postDestination.findUnique({
    where: { id: destId },
    include: { socialAccount: { include: { platform: true, token: true, workspace: true } }, post: true },
  });
  if (!dest) return;
  if (dest.status === "PUBLISHED") return; // never republish a success

  await prisma.postDestination.update({ where: { id: destId }, data: { status: "PUBLISHING", attempts: { increment: 1 } } });

  const acct = dest.socialAccount;
  const adapter = adapterFor(acct.platform.key);

  // Get a fresh token (auto-refreshes if near expiry); in-memory only.
  let accessToken = "";
  try {
    accessToken = await freshAccessToken(acct.platform.key, acct.token, acct);
  } catch (e) {
    logger.error({ destId }, "token resolve failed");
  }

  const rawText = dest.text?.trim() ? dest.text : dest.post.sharedText;
  // A sign-in that has lapsed and can't be renewed (e.g. LinkedIn after 60 days)
  // needs the user to reconnect; retrying won't help.
  if (acct.token && (await tokenExpired(acct.token.id))) {
    await prisma.socialAccount.update({ where: { id: acct.id }, data: { status: "expired" } });
    await prisma.postDestination.update({
      where: { id: destId },
      data: { status: "ACTION_REQUIRED", lastError: `Your ${acct.platform.name} sign-in expired. Reconnect it in Accounts, then publish again.` },
    });
    await maybeFinalizePost(dest.postId);
    return;
  }

  const media = await resolveMedia(dest.mediaKeys, acct.workspaceId);
  const mediaUrls = media.map((m) => m.url);

  // Adapt & validate to the platform's demands before sending.
  const check = validateForPlatform(acct.platform.key, {
    text: rawText,
    mediaCount: media.length,
    hasVideo: media.some((m) => m.kind === "video"),
    hasImage: media.some((m) => m.kind === "image"),
  });
  if (!check.ok) {
    // A hard requirement is unmet (e.g. media missing) — surface it, don't call the API.
    await prisma.postDestination.update({ where: { id: destId }, data: { status: "ACTION_REQUIRED", lastError: check.errors.join(" ") } });
    await maybeFinalizePost(dest.postId);
    return;
  }

  const result = await adapter.publish({
    accessToken,
    text: check.adaptedText, // truncated/adapted to fit the network
    externalAccountId: acct.externalId ?? undefined,
    mediaUrls,
    media,
    meta: acct.meta && typeof acct.meta === "object" ? (acct.meta as Record<string, any>) : undefined,
  });

  if (result.ok) {
    await prisma.postDestination.update({
      where: { id: destId },
      data: { status: "PUBLISHED", externalPostId: result.externalPostId, publishedAt: new Date(), lastError: null },
    });
    // One publishing destination unit per successful publish.
    try {
      await credits.consumeUnits(acct.workspaceId, 1, "system:publish");
    } catch {
      /* out of units — the post still published; surfaced in usage */
    }
    await maybeFinalizePost(dest.postId);
    return;
  }

  if (result.actionRequired) {
    await prisma.postDestination.update({ where: { id: destId }, data: { status: "ACTION_REQUIRED", lastError: result.message } });
    await maybeFinalizePost(dest.postId);
    return;
  }

  // Hard failure: retry up to MAX_ATTEMPTS, else mark FAILED.
  const current = await prisma.postDestination.findUnique({ where: { id: destId } });
  const terminal = (current?.attempts ?? MAX_ATTEMPTS) >= MAX_ATTEMPTS;
  await prisma.postDestination.update({
    where: { id: destId },
    data: { status: terminal ? "FAILED" : "RETRY_PENDING", lastError: result.message },
  });
  await maybeFinalizePost(dest.postId);
  if (!terminal) throw new Error(result.message); // let the queue retry with backoff
}

// Roll the parent post's status up from its destinations.
async function maybeFinalizePost(postId: string) {
  const dests = await prisma.postDestination.findMany({ where: { postId } });
  const anyPending = dests.some((d) => ["QUEUED", "PUBLISHING", "RETRY_PENDING", "SCHEDULED"].includes(d.status));
  if (anyPending) return;
  const anyFailed = dests.some((d) => d.status === "FAILED");
  const post = await prisma.post.update({ where: { id: postId }, data: { status: anyFailed ? "failed" : "done" } });
  // We don't keep a media library: the file is only held long enough to publish.
  // Now that every destination is terminal, purge the transient objects immediately.
  await purgePostMedia(dests, post.workspaceId);
}

// Delete the storage objects and asset rows a finished post referenced.
// Only transient assets are removed; a key that's an external URL isn't ours to delete.
// Only the post's own workspace's files, so a post can never delete another workspace's upload.
async function purgePostMedia(dests: { mediaKeys: unknown }[], workspaceId: string) {
  const keys = [...new Set(dests.flatMap((d) => (Array.isArray(d.mediaKeys) ? (d.mediaKeys as string[]) : [])))].filter(
    (k) => typeof k === "string" && !/^https?:\/\//.test(k),
  );
  if (!keys.length) return;
  const assets = await prisma.mediaAsset.findMany({ where: { storageKey: { in: keys }, workspaceId } });
  for (const a of assets) {
    if (!a.transient) continue; // a non-transient asset (if any) is left alone
    try {
      await deleteObject(a.storageKey);
    } catch (e) {
      logger.warn({ key: a.storageKey }, "media purge: object delete failed (will be swept later)");
    }
  }
  await prisma.mediaAsset.deleteMany({ where: { storageKey: { in: assets.filter((a) => a.transient).map((a) => a.storageKey) } } });
}
