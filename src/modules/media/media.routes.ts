import { Router } from "express";
import { z } from "zod";
import { randomToken } from "../../lib/crypto";
import { prisma } from "../../lib/prisma";
import { presignDownload, presignUpload, storageEnabled } from "../../lib/storage";
import { authGuard, workspaceGuard } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { AppError } from "../../middleware/error";

export const mediaRouter = Router();
mediaRouter.use(authGuard, workspaceGuard);

const signSchema = z.object({ filename: z.string(), contentType: z.string(), kind: z.enum(["image", "video"]) });

// Step 1: get a presigned URL so the browser uploads straight to the bucket.
mediaRouter.post("/sign", validate(signSchema), async (req, res) => {
  const b = req.body as z.infer<typeof signSchema>;
  if (!storageEnabled) throw new AppError(503, "Object storage is not configured");
  const key = `${req.workspaceId}/${randomToken().slice(0, 16)}-${b.filename}`;
  const url = await presignUpload(key, b.contentType);
  res.json({ uploadUrl: url, key });
});

const registerSchema = z.object({ key: z.string(), kind: z.enum(["image", "video"]), width: z.number().optional(), height: z.number().optional(), bytes: z.number().optional(), transient: z.boolean().default(true) });

// Step 2: register the uploaded object as a media asset.
mediaRouter.post("/register", validate(registerSchema), async (req, res) => {
  const b = req.body as z.infer<typeof registerSchema>;
  const asset = await prisma.mediaAsset.create({
    data: { workspaceId: req.workspaceId!, kind: b.kind, storageKey: b.key, width: b.width, height: b.height, bytes: b.bytes, transient: b.transient },
  });
  res.status(201).json(asset);
});

mediaRouter.get("/", async (req, res) => {
  const assets = await prisma.mediaAsset.findMany({ where: { workspaceId: req.workspaceId }, orderBy: { createdAt: "desc" }, take: 200 });
  const withUrls = await Promise.all(assets.map(async (a) => ({ ...a, url: await presignDownload(a.storageKey) })));
  res.json(withUrls);
});

mediaRouter.delete("/:id", async (req, res) => {
  const asset = await prisma.mediaAsset.findFirst({ where: { id: req.params.id, workspaceId: req.workspaceId } });
  if (!asset) throw new AppError(404, "Asset not found");
  await prisma.mediaAsset.delete({ where: { id: asset.id } });
  res.json({ ok: true });
});
