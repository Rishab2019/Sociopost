import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma";
import { randomCode } from "../../lib/crypto";
import { adminGuard, authGuard } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { grant } from "../credits/credits.service";
import { AppError } from "../../middleware/error";

export const adminRouter = Router();
adminRouter.use(authGuard, adminGuard);

// ---- Business enquiries + waitlist (admin review) ----
adminRouter.get("/enquiries", async (_req, res) => {
  const items = await prisma.businessEnquiry.findMany({ orderBy: { createdAt: "desc" }, take: 500 });
  res.json(items);
});

adminRouter.post("/enquiries/:id/handled", async (req, res) => {
  const row = await prisma.businessEnquiry.update({ where: { id: req.params.id }, data: { handled: true } });
  res.json(row);
});

adminRouter.get("/waitlist", async (_req, res) => {
  const items = await prisma.waitlist.findMany({ orderBy: { createdAt: "desc" }, take: 2000 });
  res.json(items);
});

// ---- AppSumo code generation ----
const genSchema = z.object({ tierKey: z.string(), count: z.number().int().min(1).max(1000).default(1) });

adminRouter.post("/codes/generate", validate(genSchema), async (req, res) => {
  const { tierKey, count } = req.body as z.infer<typeof genSchema>;
  const tier = await prisma.ltdTier.findUnique({ where: { key: tierKey } });
  if (!tier) throw new AppError(404, "Unknown LTD tier");
  const codes = Array.from({ length: count }, () => ({ code: randomCode(), ltdTierId: tier.id }));
  await prisma.appSumoCode.createMany({ data: codes, skipDuplicates: true });
  res.status(201).json({ created: codes.length, sample: codes.slice(0, 5).map((c) => c.code) });
});

adminRouter.get("/codes", async (req, res) => {
  const status = req.query.status as string | undefined;
  const codes = await prisma.appSumoCode.findMany({
    where: status ? { status } : {},
    include: { ltdTier: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
    take: 500,
  });
  res.json(codes);
});

adminRouter.post("/codes/:id/revoke", async (req, res) => {
  const updated = await prisma.appSumoCode.updateMany({ where: { id: req.params.id, status: "available" }, data: { status: "revoked" } });
  res.json({ revoked: updated.count });
});

// ---- Users ----
adminRouter.get("/users", async (_req, res) => {
  const users = await prisma.user.findMany({
    select: { id: true, email: true, name: true, role: true, createdAt: true, memberships: { select: { workspaceId: true, memberRole: true } } },
    orderBy: { createdAt: "desc" },
    take: 500,
  });
  res.json(users);
});

// ---- Credit adjustments (append to the ledger) ----
const adjustSchema = z.object({
  workspaceId: z.string(),
  textIn: z.number().optional(),
  textOut: z.number().optional(),
  economyImages: z.number().optional(),
  advancedImages: z.number().optional(),
  units: z.number().optional(),
  reason: z.string().optional(),
});

adminRouter.post("/credits/adjust", validate(adjustSchema), async (req, res) => {
  const b = req.body as z.infer<typeof adjustSchema>;
  const updated = await grant(
    b.workspaceId,
    { textIn: b.textIn ? BigInt(b.textIn) : undefined, textOut: b.textOut ? BigInt(b.textOut) : undefined, economyImages: b.economyImages, advancedImages: b.advancedImages, units: b.units },
    "grant",
    `admin:${req.userId}`,
  );
  res.json({ ok: true, wallet: { textInRemaining: updated.textInRemaining.toString(), textOutRemaining: updated.textOutRemaining.toString(), economyImages: updated.economyImages, advancedImages: updated.advancedImages, unitsRemaining: updated.unitsRemaining } });
});

// ---- AI cost / usage overview ----
adminRouter.get("/usage", async (_req, res) => {
  const agg = await prisma.aIUsageLog.groupBy({ by: ["modelKey", "kind"], _sum: { inTokens: true, outTokens: true, images: true, providerCostUsd: true }, _count: true });
  res.json(agg);
});
