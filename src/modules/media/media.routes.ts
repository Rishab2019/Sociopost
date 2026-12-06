import { Router } from "express";
import { z } from "zod";
import { randomToken } from "../../lib/crypto";
import { prisma } from "../../lib/prisma";
import { presignUpload, presignDownload, deleteObject, storageEnabled } from "../../lib/storage";
import { authGuard, workspaceGuard } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { AppError } from "../../middleware/error";

export const mediaRouter = Router();
mediaRouter.use(authGuard, workspaceGuard);

// The reusable-library budget. Two independent caps so cost is bounded whatever
// the file mix: a friendly item COUNT, and a hard BYTE budget (storageMb) that
// stops a few large videos from blowing past the storage cost we modelled.
// Library = saved (non-transient) assets; transient post attachments never count.
async function libraryQuota(workspaceId: string) {
  const [ent, countUsed, bytesAgg] = await Promise.all([
    prisma.entitlement.findUnique({ where: { workspaceId }, select: { storedMedia: true, storageMb: true } }),
    prisma.mediaAsset.count({ where: { workspaceId, transient: false } }),
    prisma.mediaAsset.aggregate({ where: { workspaceId, transient: false }, _sum: { bytes: true } }),
  ]);
  const limit = ent?.storedMedia ?? 0;
  const bytesLimit = (ent?.storageMb ?? 0) * 1024 * 1024;
  const bytesUsed = bytesAgg._sum.bytes ?? 0;
  return {
    limit,
    used: countUsed,
    remaining: Math.max(0, limit - countUsed),
    bytesLimit,
    bytesUsed,
    mbLimit: ent?.storageMb ?? 0,
    mbUsed: Math.round((bytesUsed / (1024 * 1024)) * 10) / 10,
  };
}

// Reject a save that would exceed either cap, with a 402 the client turns into
// the upgrade flow. `incomingBytes` is the asset about to be kept.
function checkLibraryRoom(q: Awaited<ReturnType<typeof libraryQuota>>, incomingBytes = 0): string | null {
  if (q.limit === 0) return "Your plan doesn't include a media library — upgrade to keep images.";
  if (q.remaining < 1) return `Media library full (${q.used}/${q.limit}) — upgrade or free a slot.`;
  if (q.bytesLimit > 0 && q.bytesUsed + incomingBytes > q.bytesLimit)
    return `Storage limit reached (${q.mbUsed} of ${q.mbLimit} MB) — upgrade or remove a file.`;
  return null;
}

const signSchema = z.object({ filename: z.string(), contentType: z.string(), kind: z.enum(["image", "video"]) });

// Step 1: get a presigned URL so the browser uploads straight to the bucket.
mediaRouter.post("/sign", validate(signSchema), async (req, res) => {
  const b = req.body as z.infer<typeof signSchema>;
  if (!storageEnabled) throw new AppError(503, "Object storage is not configured");
  const key = `${req.workspaceId}/${randomToken().slice(0, 16)}-${b.filename}`;
  const url = await presignUpload(key, b.contentType);
  res.json({ uploadUrl: url, key });
});

const registerSchema = z.object({
  key: z.string(),
  kind: z.enum(["image", "video"]),
  width: z.number().optional(),
  height: z.number().optional(),
  bytes: z.number().optional(),
  transient: z.boolean().default(true), // false = keep in the reusable library (plan-gated)
});

// Step 2: register the uploaded object as a media asset. Saving to the library
// (transient:false) is gated by the plan's storedMedia allowance.
mediaRouter.post("/register", validate(registerSchema), async (req, res) => {
  const b = req.body as z.infer<typeof registerSchema>;
  if (!b.transient) {
    const q = await libraryQuota(req.workspaceId!);
    const msg = checkLibraryRoom(q, b.bytes ?? 0);
    if (msg) throw new AppError(402, msg); // -> client shows the upgrade flow
  }
  const asset = await prisma.mediaAsset.create({
    data: { workspaceId: req.workspaceId!, kind: b.kind, storageKey: b.key, width: b.width, height: b.height, bytes: b.bytes, transient: b.transient },
  });
  res.status(201).json(asset);
});

// The reusable library: only saved (non-transient) assets, with fresh signed URLs
// and the current quota so the UI can show "used / limit".
mediaRouter.get("/library", async (req, res) => {
  const [assets, quota] = await Promise.all([
    prisma.mediaAsset.findMany({ where: { workspaceId: req.workspaceId, transient: false }, orderBy: { createdAt: "desc" }, take: 500 }),
    libraryQuota(req.workspaceId!),
  ]);
  const items = await Promise.all(assets.map(async (a) => ({ ...a, url: await presignDownload(a.storageKey) })));
  res.json({ items, quota });
});

// Promote a transient upload into the library (plan-gated), or demote it back.
mediaRouter.post("/:id/save", async (req, res) => {
  const asset = await prisma.mediaAsset.findFirst({ where: { id: req.params.id, workspaceId: req.workspaceId } });
  if (!asset) throw new AppError(404, "Asset not found");
  if (!asset.transient) return res.json(asset); // already saved
  const q = await libraryQuota(req.workspaceId!);
  const msg = checkLibraryRoom(q, asset.bytes ?? 0);
  if (msg) throw new AppError(402, msg);
  const updated = await prisma.mediaAsset.update({ where: { id: asset.id }, data: { transient: false } });
  res.json(updated);
});

mediaRouter.post("/:id/unsave", async (req, res) => {
  const asset = await prisma.mediaAsset.findFirst({ where: { id: req.params.id, workspaceId: req.workspaceId } });
  if (!asset) throw new AppError(404, "Asset not found");
  const updated = await prisma.mediaAsset.update({ where: { id: asset.id }, data: { transient: true } });
  res.json(updated); // next publish/sweep will purge it
});

// Delete a library asset (frees a slot) and remove its object from storage.
mediaRouter.delete("/:id", async (req, res) => {
  const asset = await prisma.mediaAsset.findFirst({ where: { id: req.params.id, workspaceId: req.workspaceId } });
  if (!asset) throw new AppError(404, "Asset not found");
  try {
    await deleteObject(asset.storageKey);
  } catch {
    /* object may already be gone; the row is what frees the slot */
  }
  await prisma.mediaAsset.delete({ where: { id: asset.id } });
  res.json({ ok: true });
});
