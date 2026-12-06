import { prisma } from "../../lib/prisma";
import { logger } from "../../lib/logger";
import { freshAccessToken } from "../oauth/refresh";
import { presignDownload, deleteObject } from "../../lib/storage";
import { adapterFor } from "../integrations/registry";
import { validateForPlatform } from "../integrations/validate";
import * as credits from "../credits/credits.service";

// Networks that fetch media by URL need a publicly reachable link at publish time.
async function resolveMediaUrls(keys: unknown): Promise<string[]> {
  if (!Array.isArray(keys)) return [];
  const out: string[] = [];
  for (const k of keys as string[]) {
    if (/^https?:\/\//.test(k)) out.push(k); // already a URL (user-supplied external image)
    else {
      const url = await presignDownload(k);
      if (url) out.push(url);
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
    accessToken = await freshAccessToken(acct.platform.key, acct.token);
  } catch (e) {
    logger.error({ destId }, "token resolve failed");
  }

  const rawText = dest.text?.trim() ? dest.text : dest.post.sharedText;
  const mediaUrls = await resolveMediaUrls(dest.mediaKeys);

  // Adapt & validate to the platform's demands before sending.
  const check = validateForPlatform(acct.platform.key, { text: rawText, mediaCount: mediaUrls.length });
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
  await prisma.post.update({ where: { id: postId }, data: { status: anyFailed ? "failed" : "done" } });
  // We don't keep a media library: the file is only held long enough to publish.
  // Now that every destination is terminal, purge the transient objects immediately.
  await purgePostMedia(dests);
}

// Delete the storage objects and asset rows a finished post referenced.
// Only transient assets are removed; a key that's an external URL isn't ours to delete.
async function purgePostMedia(dests: { mediaKeys: unknown }[]) {
  const keys = [...new Set(dests.flatMap((d) => (Array.isArray(d.mediaKeys) ? (d.mediaKeys as string[]) : [])))].filter(
    (k) => typeof k === "string" && !/^https?:\/\//.test(k),
  );
  if (!keys.length) return;
  const assets = await prisma.mediaAsset.findMany({ where: { storageKey: { in: keys } } });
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
