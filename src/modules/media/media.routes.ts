import { Router } from "express";
import { z } from "zod";
import { randomToken } from "../../lib/crypto";
import { prisma } from "../../lib/prisma";
import { checkLibraryRoom } from "../../lib/libraryRoom";
import { isAdminWorkspace } from "../../lib/freePlan";
import { presignUpload, presignDownload, deleteObject, headObject, storageEnabled } from "../../lib/storage";
import { allowedUploadType, ownsKey, safeFilename } from "../../lib/mediaKeys";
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
  const [ent, ws, countUsed, bytesAgg] = await Promise.all([
    prisma.entitlement.findUnique({ where: { workspaceId }, select: { storedMedia: true, storageMb: true } }),
    prisma.workspace.findUnique({ where: { id: workspaceId }, select: { ltdTierId: true } }),
    prisma.mediaAsset.count({ where: { workspaceId, transient: false } }),
    prisma.mediaAsset.aggregate({ where: { workspaceId, transient: false }, _sum: { bytes: true } }),
  ]);
  const limit = ent?.storedMedia ?? 0;
  const bytesLimit = (ent?.storageMb ?? 0) * 1024 * 1024;
  const bytesUsed = bytesAgg._sum.bytes ?? 0;
  // Admins keep as many images as they like: no count or space cap.
  if (await isAdminWorkspace(workspaceId)) {
    return {
      lifetime: false, unlimited: true, limit: Number.MAX_SAFE_INTEGER, used: countUsed, remaining: Number.MAX_SAFE_INTEGER,
      bytesLimit: 0, bytesUsed, mbLimit: 0, mbUsed: Math.round((bytesUsed / (1024 * 1024)) * 10) / 10,
    };
  }
  return {
    unlimited: false,
    lifetime: !!ws?.ltdTierId,
    limit,
    used: countUsed,
    remaining: Math.max(0, limit - countUsed),
    bytesLimit,
    bytesUsed,
    mbLimit: ent?.storageMb ?? 0,
    mbUsed: Math.round((bytesUsed / (1024 * 1024)) * 10) / 10,
  };
}


const signSchema = z.object({ filename: z.string().max(255), contentType: z.string().max(100), kind: z.enum(["image", "video"]) });

// Step 1: get a presigned URL so the browser uploads straight to the bucket.
// Only ordinary image and video types; the file name is cleaned so it can't add
// folders or characters that break a page.
mediaRouter.post("/sign", validate(signSchema), async (req, res) => {
  const b = req.body as z.infer<typeof signSchema>;
  if (!storageEnabled) throw new AppError(503, "Object storage is not configured");
  if (!allowedUploadType(b.kind, b.contentType)) {
    throw new AppError(415, b.kind === "image" ? "Use a JPG, PNG, WebP, GIF, AVIF or HEIC image." : "Use an MP4, MOV or WebM video.");
  }
  const key = `${req.workspaceId}/${randomToken().slice(0, 16)}-${safeFilename(b.filename)}`;
  const url = await presignUpload(key, b.contentType);
  res.json({ uploadUrl: url, key });
});

const registerSchema = z.object({
  key: z.string().max(300),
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
  // Only a file this workspace uploaded (its key starts with the workspace id).
  if (!ownsKey(b.key, req.workspaceId!)) throw new AppError(403, "That file isn't in this workspace.");
  // Trust the bucket, not the browser, for the size (it counts against storage).
  if (storageEnabled) {
    const head = await headObject(b.key);
    if (!head) throw new AppError(400, "The upload didn't finish. Try again.");
    b.bytes = head.bytes;
  }
  if (!b.transient) {
    const q = await libraryQuota(req.workspaceId!);
    const msg = checkLibraryRoom(q, b.bytes ?? 0);
    if (msg) {
      // The file is already in the bucket; drop it so a refused save leaves nothing behind.
      await deleteObject(b.key).catch(() => undefined);
      throw new AppError(402, msg); // -> client shows the upgrade flow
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
