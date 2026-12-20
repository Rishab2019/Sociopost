import { Router } from "express";
import { prisma } from "../../lib/prisma";
import { inrPrice } from "../../lib/razorpay";

export const plansRouter = Router();

// Public pricing data (no secrets). BigInt fields serialize via the app's BigInt patch.
plansRouter.get("/", async (_req, res) => {
  const [plans, ltds, addons] = await Promise.all([
    prisma.plan.findMany({ where: { active: true }, orderBy: { displayOrder: "asc" } }),
    prisma.ltdTier.findMany({ where: { active: true }, orderBy: { displayOrder: "asc" } }),
    prisma.addOnBundle.findMany({ where: { active: true }, orderBy: { displayOrder: "asc" } }),
  ]);
  // Rupee prices for buyers in India (Razorpay), worked out from the USD prices.
  res.json({
    plans: plans.map((p: any) => ({ ...p, monthlyPriceInr: inrPrice(p.monthlyPrice), annualPriceInr: inrPrice(p.annualPrice) })),
    ltds: ltds.map((l: any) => ({ ...l, oneTimePriceInr: inrPrice(l.oneTimePrice) })),
    addons: addons.map((a: any) => ({ ...a, priceInr: inrPrice(a.price) })),
  });
});
