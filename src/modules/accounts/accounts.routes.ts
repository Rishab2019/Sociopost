import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma";
import { encrypt } from "../../lib/crypto";
import { authGuard, workspaceGuard } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { AppError } from "../../middleware/error";

export const accountsRouter = Router();

// Public-ish: the integration registry (no secrets) + each network's content spec.
accountsRouter.get("/platforms", async (_req, res) => {
  const { SPECS } = await import("../integrations/specs");
  const platforms = await prisma.socialPlatform.findMany({ where: { enabled: true }, orderBy: { name: "asc" } });
  res.json(platforms.map((p) => ({ ...p, spec: SPECS[p.key] ?? null })));
});

accountsRouter.use(authGuard, workspaceGuard);

accountsRouter.get("/", async (req, res) => {
  const accounts = await prisma.socialAccount.findMany({
    where: { workspaceId: req.workspaceId },
    include: { platform: { select: { key: true, name: true } } },
  });
  // Never return token material.
  res.json(accounts.map((a) => ({ id: a.id, handle: a.handle, displayName: a.displayName, status: a.status, platform: a.platform })));
});

const connectSchema = z.object({
  platformKey: z.string(),
  handle: z.string(),
  externalId: z.string().optional(),
  // In production these arrive from the OAuth callback, never typed by the user.
  accessToken: z.string(),
  refreshToken: z.string().optional(),
  expiresAt: z.string().datetime().optional(),
});

// Connect an account. Tokens are encrypted at rest; the plaintext never persists.
accountsRouter.post("/connect", validate(connectSchema), async (req, res) => {
  const b = req.body as z.infer<typeof connectSchema>;
  const platform = await prisma.socialPlatform.findUnique({ where: { key: b.platformKey } });
  if (!platform) throw new AppError(404, "Unknown platform");

  // Enforce the account-count entitlement.
  const ent = await prisma.entitlement.findUnique({ where: { workspaceId: req.workspaceId } });
  const count = await prisma.socialAccount.count({ where: { workspaceId: req.workspaceId } });
  if (ent && count >= ent.maxAccounts) throw new AppError(402, "Account limit reached — upgrade to connect more");

  const account = await prisma.socialAccount.create({
    data: {
      workspaceId: req.workspaceId!,
      platformId: platform.id,
      handle: b.handle,
      externalId: b.externalId,
      token: {
        create: {
          accessEnc: encrypt(b.accessToken),
          refreshEnc: b.refreshToken ? encrypt(b.refreshToken) : null,
          expiresAt: b.expiresAt ? new Date(b.expiresAt) : null,
        },
      },
    },
  });
  res.status(201).json({ id: account.id, handle: account.handle, status: account.status });
});

accountsRouter.delete("/:id", async (req, res) => {
  const acct = await prisma.socialAccount.findFirst({ where: { id: req.params.id, workspaceId: req.workspaceId } });
  if (!acct) throw new AppError(404, "Account not found");
  await prisma.socialAccount.delete({ where: { id: acct.id } });
  res.json({ ok: true });
});
