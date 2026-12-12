import { describe, expect, it } from "vitest";
import { DEFAULT_RATES, ltdYearsCovered, margin, monthlyCost } from "./pricing";

describe("pricing", () => {
  it("add-on bundles keep >50% margin even on premium routing", () => {
    // Allowances from the seed (tuned for >50% worst-case).
    const bundles = [
      { price: 2.99, a: { inTokens: 0.2e6, outTokens: 0.06e6, economyImages: 8, advancedImages: 0 } },
      { price: 4.99, a: { inTokens: 0.35e6, outTokens: 0.1e6, economyImages: 12, advancedImages: 0 } },
      { price: 9.99, a: { inTokens: 0.5e6, outTokens: 0.2e6, economyImages: 0, advancedImages: 18 } },
      { price: 19.99, a: { inTokens: 1e6, outTokens: 0.4e6, economyImages: 0, advancedImages: 30 } },
      { price: 39.99, a: { inTokens: 2e6, outTokens: 0.8e6, economyImages: 0, advancedImages: 70 } },
      { price: 69.99, a: { inTokens: 4e6, outTokens: 1.5e6, economyImages: 0, advancedImages: 120 } },
    ];
    for (const b of bundles) {
      const cost = monthlyCost(b.a, DEFAULT_RATES, "premium");
      expect(margin(b.price, cost)).toBeGreaterThan(0.5);
    }
  });

  it("economy routing is cheaper than premium", () => {
    const a = { inTokens: 1e6, outTokens: 0.5e6, economyImages: 10, advancedImages: 5 };
    expect(monthlyCost(a, DEFAULT_RATES, "economy")).toBeLessThan(monthlyCost(a, DEFAULT_RATES, "premium"));
  });

  it("free plan costs well under $1 a month at full use", () => {
    // Free: 30 AI posts (2,000 in + 800 out each), 5 economy images, 5 GB, infra.
    const cost = monthlyCost({ inTokens: 30 * 2000, outTokens: 30 * 800, economyImages: 5, advancedImages: 0 }, DEFAULT_RATES, "economy") + 0.08 + 5 * 0.015;
    expect(cost).toBeLessThan(1);
  });

  it("monthly and annual plans keep >50% margin at full use of every allowance", () => {
    // Worst case: a user spends ALL of their economy and premium text, every image,
    // all storage, plus infra per seat and a 4.5% payment fee (Razorpay intl + GST).
    // Allowances mirror prisma/seed.ts: one AI post = 2,000 in + 800 out tokens.
    const infra = 0.08, r = DEFAULT_RATES, fee = 0.045;
    const t = (posts: number) => [posts * 2000, posts * 800];
    const plans = [
      // price, AI posts, premium AI posts, ecoImg, advImg, seats, storageGb
      { price: 5, ai: 150, prem: 0, eImg: 25, aImg: 0, users: 1, gb: 20 }, // Solo
      { price: 9, ai: 300, prem: 0, eImg: 50, aImg: 0, users: 2, gb: 50 }, // Starter
      { price: 19, ai: 600, prem: 100, eImg: 100, aImg: 10, users: 5, gb: 100 }, // Creator
      { price: 39, ai: 1200, prem: 150, eImg: 200, aImg: 30, users: 10, gb: 200 }, // Growth
      { price: 79, ai: 2500, prem: 350, eImg: 350, aImg: 80, users: 25, gb: 400 }, // Agency
      { price: 199, ai: 6000, prem: 1000, eImg: 800, aImg: 250, users: 25, gb: 1000 }, // Business (from)
    ];
    for (const p of plans) {
      const [ei, eo] = t(p.ai - p.prem), [pi, po] = t(p.prem);
      for (const price of [p.price, (p.price * 10) / 12]) { // monthly and annual (2 months free)
        const ecoCost = monthlyCost({ inTokens: ei, outTokens: eo, economyImages: p.eImg, advancedImages: p.aImg }, r, "economy");
        const premCost = monthlyCost({ inTokens: pi, outTokens: po, economyImages: 0, advancedImages: 0 }, r, "premium");
        const cost = ecoCost + premCost + infra * p.users + p.gb * 0.015 + price * fee;
        expect(margin(price, cost)).toBeGreaterThan(0.5);
      }
    }
  });

  it("lifetime deals keep >50% margin over three years, sold directly or through AppSumo", () => {
    // Full use every month for 36 months: economy AI posts, the higher of per-seat or
    // per-plan infra, storage, against the net take (4.5% fee direct, 65% AppSumo payout).
    const ltds = [
      // price, AI posts, seats, brands, storageGb
      { price: 69, ai: 150, users: 2, ws: 3, gb: 5 }, // LTD Starter
      { price: 129, ai: 400, users: 3, ws: 8, gb: 15 }, // LTD Professional
      { price: 229, ai: 700, users: 6, ws: 20, gb: 40 }, // LTD Agency
    ];
    for (const l of ltds) {
      const infra = Math.max(0.08 * l.users, 0.25 + 0.03 * l.ws);
      const monthly = monthlyCost({ inTokens: l.ai * 2000, outTokens: l.ai * 800, economyImages: 0, advancedImages: 0 }, DEFAULT_RATES, "economy") + infra + l.gb * 0.015;
      for (const net of [l.price * (1 - 0.045), l.price * 0.65]) {
        expect((net - 36 * monthly) / net).toBeGreaterThan(0.5);
      }
    }
  });

  it("LTD net payout covers multiple years at a small monthly cost", () => {
    // LTD Starter: $69 at a 65% AppSumo payout = $44.85; 150 AI posts/mo economy + $0.08 infra.
    const monthly = monthlyCost({ inTokens: 150 * 2000, outTokens: 150 * 800, economyImages: 0, advancedImages: 0 }, DEFAULT_RATES, "economy") + 0.08;
    expect(ltdYearsCovered(69 * 0.65, monthly)).toBeGreaterThan(15);
  });
});
