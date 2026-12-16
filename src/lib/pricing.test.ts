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

  it("the $9 image pack (10 images) keeps >50% margin, even at about 19 rupees an image", () => {
    const cost = monthlyCost({ inTokens: 0, outTokens: 0, economyImages: 10, advancedImages: 0 }, DEFAULT_RATES, "economy") + 9 * 0.045;
    expect(margin(9, cost)).toBeGreaterThan(0.5);
    expect(margin(9, 10 * 0.22 + 9 * 0.045)).toBeGreaterThan(0.5);
  });

  it("economy routing is cheaper than premium", () => {
    const a = { inTokens: 1e6, outTokens: 0.5e6, economyImages: 10, advancedImages: 5 };
    expect(monthlyCost(a, DEFAULT_RATES, "economy")).toBeLessThan(monthlyCost(a, DEFAULT_RATES, "premium"));
  });

  it("free plan costs only its seat: no AI, no images, no storage", () => {
    // Free: no AI writing, no AI images, no media library or storage quota; infra per seat only.
    const cost = monthlyCost({ inTokens: 0, outTokens: 0, economyImages: 0, advancedImages: 0 }, DEFAULT_RATES, "economy") + 0.08;
    expect(cost).toBeCloseTo(0.08, 5);
  });

  it("monthly and annual plans keep >50% margin at full use of every allowance", () => {
    // Worst case: a user spends ALL of their economy and premium text, every image,
    // all storage, plus infra per seat and a 4.5% payment fee (Razorpay intl + GST).
    // Allowances mirror prisma/seed.ts: one AI post = 2,000 in + 800 out tokens.
    const infra = 0.08, r = DEFAULT_RATES, fee = 0.045;
    const t = (posts: number) => [posts * 2000, posts * 800];
    const plans = [
      // price, AI posts, premium AI posts, ecoImg, advImg, seats, storageGb (tin/tout: explicit tokens)
      { price: 5, ai: 150, prem: 0, eImg: 8, aImg: 0, users: 1, gb: 4 }, // Solo
      { price: 9, ai: 250, prem: 0, eImg: 20, aImg: 0, users: 1, gb: 10 }, // Starter
      { price: 19, ai: 750, prem: 0, eImg: 60, aImg: 0, users: 2, gb: 20 }, // Creator
      { price: 39, ai: 0, prem: 0, tin: 3e6, tout: 1e6, eImg: 120, aImg: 30, users: 5, gb: 40 }, // Growth
      { price: 79, ai: 0, prem: 0, tin: 6e6, tout: 2e6, eImg: 200, aImg: 75, users: 10, gb: 80 }, // Agency
      { price: 199, ai: 6000, prem: 1000, eImg: 600, aImg: 200, users: 25, gb: 200 }, // Business (from)
    ];
    for (const p of plans) {
      const [ei, eo] = "tin" in p ? [p.tin as number, p.tout as number] : t(p.ai - p.prem), [pi, po] = t(p.prem);
      for (const price of [p.price, (p.price * 10) / 12]) { // monthly and annual (2 months free)
        const ecoCost = monthlyCost({ inTokens: ei, outTokens: eo, economyImages: p.eImg, advancedImages: p.aImg }, r, "economy");
        const premCost = monthlyCost({ inTokens: pi, outTokens: po, economyImages: 0, advancedImages: 0 }, r, "premium");
        const cost = ecoCost + premCost + infra * p.users + p.gb * 0.015 + price * fee;
        expect(margin(price, cost)).toBeGreaterThan(0.5);
      }
    }
  });

  it("lifetime deals keep >50% margin over 30 years at full use, sold directly or through AppSumo", () => {
    // Full use every month for 360 months: the included economy AI posts, $0.08 infra
    // per seat and storage at its cap, against the net take (4.5% fee direct, 65%
    // AppSumo payout). Lifetime deals include no images: images, and any AI past the
    // allowance, run on the buyer's own key at no cost to us (or come from add-ons).
    // Allowances mirror prisma/seed.ts.
    const ltds = [
      // price, AI posts, AI images, seats, storageGb
      { price: 139, ai: 30, img: 0, users: 1, gb: 0.05 }, // LTD Starter
      { price: 269, ai: 60, img: 0, users: 2, gb: 0.15 }, // LTD Professional
      { price: 449, ai: 100, img: 0, users: 3, gb: 0.5 }, // LTD Agency
    ];
    for (const l of ltds) {
      const monthly = monthlyCost({ inTokens: l.ai * 2000, outTokens: l.ai * 800, economyImages: l.img, advancedImages: 0 }, DEFAULT_RATES, "economy") + 0.08 * l.users + l.gb * 0.015;
      for (const net of [l.price * (1 - 0.045), l.price * 0.65]) {
        expect((net - 360 * monthly) / net).toBeGreaterThan(0.5);
        expect(ltdYearsCovered(net, monthly)).toBeGreaterThan(60); // break-even beyond 60 years
      }
    }
  });
});
