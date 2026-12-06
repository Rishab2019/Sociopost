import { Router } from "express";
import { prisma } from "../../lib/prisma";

export const plansRouter = Router();

// Public pricing data (no secrets). BigInt fields serialize via the app's BigInt patch.
plansRouter.get("/", async (_req, res) => {
  const [plans, ltds, addons] = await Promise.all([
    prisma.plan.findMany({ where: { active: true }, orderBy: { displayOrder: "asc" } }),
    prisma.ltdTier.findMany({ where: { active: true }, orderBy: { displayOrder: "asc" } }),
    prisma.addOnBundle.findMany({ where: { active: true }, orderBy: { displayOrder: "asc" } }),
  ]);
  res.json({ plans, ltds, addons });
});
