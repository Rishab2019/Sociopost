// Pure cost/margin helpers — mirror the admin profitability model. No I/O, fully testable.

export interface Rates {
  ecoIn: number; // USD per 1M input tokens (economy)
  ecoOut: number;
  premIn: number;
  premOut: number;
  ecoImg: number; // USD per economy image
  advImg: number; // USD per advanced image
}

export const DEFAULT_RATES: Rates = {
  ecoIn: 0.15, ecoOut: 0.6, premIn: 2, premOut: 10, ecoImg: 0.04, advImg: 0.08, // Google 1K image list price + 18% GST
};

export interface Allowance {
  inTokens: number; // monthly input tokens
  outTokens: number;
  economyImages: number;
  advancedImages: number;
}

/** Provider cost (USD) to serve an allowance fully in a month, under a routing choice. */
export function monthlyCost(a: Allowance, rates: Rates, routing: "economy" | "premium"): number {
  const inRate = routing === "premium" ? rates.premIn : rates.ecoIn;
  const outRate = routing === "premium" ? rates.premOut : rates.ecoOut;
  return (
    (a.inTokens / 1_000_000) * inRate +
    (a.outTokens / 1_000_000) * outRate +
    a.economyImages * rates.ecoImg +
    a.advancedImages * rates.advImg
  );
}

/** Gross margin (0..1) for a priced item at full usage. */
export function margin(priceUsd: number, costUsd: number): number {
  if (priceUsd <= 0) return 0;
  return (priceUsd - costUsd) / priceUsd;
}

/** Years a one-time LTD net payout covers at a fixed monthly cost. */
export function ltdYearsCovered(netPayoutUsd: number, monthlyCostUsd: number): number {
  if (monthlyCostUsd <= 0) return Infinity;
  return netPayoutUsd / monthlyCostUsd / 12;
}
