import { beforeEach, describe, expect, it, vi } from "vitest";

// Admin workspaces are never metered; other workspaces still are.
const admin = { value: false };
vi.mock("../../lib/freePlan", () => ({
  isAdminWorkspace: vi.fn(async () => admin.value),
  isFreePlan: vi.fn(async () => !admin.value),
}));

const wallet = {
  id: "w1", textInRemaining: 0n, textOutRemaining: 0n, premiumTextInRemaining: 0n, premiumTextOutRemaining: 0n,
  economyImages: 0, advancedImages: 0, unitsRemaining: 0, adaptiveRemaining: 0, periodStart: new Date(0),
};
const tx = {
  creditWallet: { findUnique: vi.fn(async () => wallet), update: vi.fn() },
  creditLedger: { create: vi.fn(), createMany: vi.fn() },
  creditReservation: { create: vi.fn(), findUnique: vi.fn(async () => null), update: vi.fn() },
};
vi.mock("../../lib/prisma", () => ({
  prisma: {
    $transaction: vi.fn(async (fn: any) => fn(tx)),
    creditWallet: { findUnique: vi.fn(async () => wallet) },
    entitlement: { findUnique: vi.fn(async () => ({ maxPostChars: 1800, maxAccountsPerPost: 1 })) },
    aiKey: { findMany: vi.fn(async () => []) },
    workspace: { findUnique: vi.fn(async () => ({ plan: { key: "free" }, ltdTier: null })) },
  },
}));

import * as credits from "./credits.service";

describe("admin workspaces are free and unlimited", () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it("spends nothing and never refuses for an admin", async () => {
    admin.value = true;
    await expect(credits.consumeAdaptive("ws", "u")).resolves.toBeUndefined();
    await expect(credits.consumeImage("ws", "advanced", 1, "u")).resolves.toBeUndefined();
    await expect(credits.consumeUnits("ws", 5, "u")).resolves.toBeUndefined();
    const r = await credits.reserveText("ws", { textIn: 1000n, textOut: 800n }, "u", "premium");
    await expect(credits.finalizeText(r.reservationId, { textIn: 1n, textOut: 1n }, { textIn: 1n, textOut: 1n }, "u")).resolves.toBeUndefined();
    expect(tx.creditWallet.update).not.toHaveBeenCalled();
    expect(tx.creditLedger.create).not.toHaveBeenCalled();
  });

  it("reports unlimited balances with no caps for an admin", async () => {
    admin.value = true;
    const b = await credits.getBalances("ws");
    expect(b.unlimited).toBe(true);
    expect(b.isFree).toBe(false);
    expect(b.maxPostChars).toBe(0);
    expect(b.maxAccountsPerPost).toBe(100000);
    expect(b.draftRetentionDays).toBeNull();
  });

  it("still meters everyone else", async () => {
    admin.value = false;
    await expect(credits.consumeAdaptive("ws", "u")).rejects.toMatchObject({ status: 402 });
    await expect(credits.consumeImage("ws", "economy", 1, "u")).rejects.toMatchObject({ status: 402 });
    const b = await credits.getBalances("ws");
    expect(b.unlimited).toBe(false);
    expect(b.maxPostChars).toBe(1800);
  });
});
