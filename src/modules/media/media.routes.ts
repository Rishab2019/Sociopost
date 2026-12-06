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

// How many reusable library assets this workspace may keep, and how many it has.
// Library = saved (non-transient) assets. Post attachments are transient and are
// purged after publishing, so they never count against this cap.
async function libraryQuota(workspaceId: string) {
  const [ent, used] = await Promise.all([
    prisma.entitlement.findUnique({ where: { workspaceId }, select: { storedMedia: true } }),
    prisma.mediaAsset.count({ where: { workspaceId, transient: false } }),
  ]);
  const limit = ent?.storedMedia ?? 0;
  return { limit, used, remaining: Math.max(0, limit - used) };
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
    if (q.remaining < 1) {
      // 402 -> the client shows the same "upgrade for more" flow used elsewhere.
      throw new AppError(402, q.limit === 0 ? "Your plan doesn't include a media library — upgrade to keep images." : `Media library full (${q.used}/${q.limit}) — upgrade or free a slot.`);
    }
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
  if (q.remaining < 1) throw new AppError(402, q.limit === 0 ? "Your plan doesn't include a media library — upgrade to keep images." : `Media library full (${q.used}/${q.limit}) — upgrade or free a slot.`);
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
