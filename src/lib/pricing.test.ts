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

  it("adaptive-post allowances keep >50% margin on every paid plan", () => {
    // An adaptive post's marginal cost is free-API publishing + a little infra.
    // Even at a conservative $0.50 each, every plan clears >50% margin.
    const perAdaptive = 0.5;
    const plans = [
      { price: 9, adaptive: 2 },
      { price: 19, adaptive: 4 },
      { price: 39, adaptive: 8 },
      { price: 79, adaptive: 30 },
    ];
    for (const p of plans) expect(margin(p.price, p.adaptive * perAdaptive)).toBeGreaterThan(0.5);
  });

  it("LTD net payout covers multiple years at a small monthly cost", () => {
    // LTD Starter: $49 net ~65% = $31.85; economy text 0.15M/0.06M (cut 40%) + $0.08 infra.
    const monthly = monthlyCost({ inTokens: 0.15e6, outTokens: 0.06e6, economyImages: 0, advancedImages: 0 }, DEFAULT_RATES, "economy") + 0.08;
    expect(ltdYearsCovered(49 * 0.65, monthly)).toBeGreaterThan(15);
  });
});
