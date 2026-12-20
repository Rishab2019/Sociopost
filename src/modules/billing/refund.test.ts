import { beforeEach, describe, expect, it, vi } from "vitest";

const { prisma, paypal, sendEmail, stopRenewals } = vi.hoisted(() => {
  const prisma: any = {
    purchase: { findUnique: vi.fn(), findMany: vi.fn(), findFirst: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
    workspaceMember: { findUnique: vi.fn(), findMany: vi.fn() },
    refund: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn(async () => ({})), updateMany: vi.fn() },
    plan: { findUnique: vi.fn(), findMany: vi.fn(async () => []) },
    workspace: { findUnique: vi.fn(), update: vi.fn() },
    entitlement: { upsert: vi.fn() },
    creditWallet: { findUnique: vi.fn(), update: vi.fn() },
    creditLedger: { create: vi.fn() },
    appSumoCode: { findUnique: vi.fn(), findMany: vi.fn(async () => []), update: vi.fn() },
  };
  prisma.$transaction = vi.fn(async (fn: any) => fn(prisma));
  return {
    prisma,
    paypal: { getCapture: vi.fn(), refundCapture: vi.fn(), paypalConfigured: vi.fn(() => true) },
    sendEmail: vi.fn(async () => {}),
    stopRenewals: vi.fn(async () => {}),
  };
});
vi.mock("../../lib/prisma", () => ({ prisma }));
vi.mock("../../lib/logger", () => ({ logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }));
vi.mock("../../lib/email", () => ({ sendEmail, sendReceipt: vi.fn() }));
vi.mock("../../lib/paypal", () => paypal);
vi.mock("./billing.service", () => ({ applyAddon: vi.fn(), applySubscription: vi.fn(), markWebhook: vi.fn(), unmarkWebhook: vi.fn() }));
vi.mock("./subscriptions", () => ({ stopRenewals }));

import { freeEntitlement, listRefundable, refundAmount, refundDecision, requestRefund, walletAfterRefund, REFUND_WINDOW_MS } from "./refund";

const NOW = new Date("2026-12-20T10:00:00Z");
const daysAgo = (d: number) => new Date(NOW.getTime() - d * 24 * 60 * 60 * 1000);
const purchase = (o: any = {}) => ({ id: "p1", workspaceId: "w1", kind: "subscription", provider: "paypal", providerRef: "CAP1", amount: 900, status: "active", createdAt: daysAgo(2), planKey: "starter", interval: "monthly", currency: "USD", refund: null, workspace: { name: "Acme", ltdTierId: null, plan: { name: "Starter" } }, ...o });

describe("refundDecision", () => {
  it("allows a PayPal plan payment inside 7 days", () => {
    const d = refundDecision(purchase(), { now: NOW, accountUsed: false });
    expect(d.eligible).toBe(true);
    expect(d.deadline.getTime()).toBe(daysAgo(2).getTime() + REFUND_WINDOW_MS);
  });
  it("allows the very last moment and refuses one second later", () => {
    const p = purchase({ createdAt: new Date(NOW.getTime() - REFUND_WINDOW_MS) });
    expect(refundDecision(p, { now: NOW, accountUsed: false }).eligible).toBe(true);
    expect(refundDecision(p, { now: new Date(NOW.getTime() + 1000), accountUsed: false }).reason).toBe("too_late");
  });
  it("refuses a second refund of the same payment", () => {
    expect(refundDecision(purchase({ status: "refunded" }), { now: NOW, accountUsed: false }).reason).toBe("already_refunded");
    expect(refundDecision(purchase(), { now: NOW, accountUsed: false, existing: { purchaseId: "p1", status: "pending", createdAt: NOW } }).reason).toBe("already_refunded");
    expect(refundDecision(purchase(), { now: NOW, accountUsed: false, existing: { purchaseId: "p1", status: "completed", createdAt: NOW } }).reason).toBe("already_refunded");
  });
  it("refuses a second refund on the same account", () => {
    expect(refundDecision(purchase(), { now: NOW, accountUsed: true }).reason).toBe("account_used");
  });
  it("lets a refund that failed at PayPal be retried, counted from when it was first asked for", () => {
    const existing = { purchaseId: "p1", status: "failed", createdAt: daysAgo(1) };
    const p = purchase({ createdAt: daysAgo(7.5) });
    expect(refundDecision(p, { now: NOW, accountUsed: false, existing }).eligible).toBe(true);
  });
  it("covers lifetime deals bought on the site, not ones an admin revoked", () => {
    const ltd = { kind: "ltd", provider: "paypal", providerRef: "CAPL", amount: 13900, status: "available", createdAt: daysAgo(3) };
    expect(refundDecision(ltd, { now: NOW, accountUsed: false }).eligible).toBe(true);
    expect(refundDecision({ ...ltd, status: "redeemed" }, { now: NOW, accountUsed: false }).eligible).toBe(true);
    expect(refundDecision({ ...ltd, status: "revoked" }, { now: NOW, accountUsed: false }).reason).toBe("paid_another_way");
    expect(refundDecision({ ...ltd, providerRef: null }, { now: NOW, accountUsed: false }).reason).toBe("nothing_charged");
  });
  it("leaves out add-ons, free grants and other payment methods", () => {
    expect(refundDecision(purchase({ kind: "addon_one_time" }), { now: NOW, accountUsed: false }).reason).toBe("not_a_plan");
    expect(refundDecision(purchase({ amount: 0 }), { now: NOW, accountUsed: false }).reason).toBe("nothing_charged");
    expect(refundDecision(purchase({ providerRef: null }), { now: NOW, accountUsed: false }).reason).toBe("nothing_charged");
    expect(refundDecision(purchase({ provider: "appsumo" }), { now: NOW, accountUsed: false }).reason).toBe("paid_another_way");
    // Razorpay (India) payments are refunded from the chat like PayPal ones.
    expect(refundDecision(purchase({ provider: "razorpay" }), { now: NOW, accountUsed: false }).eligible).toBe(true);
  });
});

describe("refundAmount", () => {
  it("is never more than was paid or captured", () => {
    expect(refundAmount(900, 900)).toBe(900);
    expect(refundAmount(900, 1900)).toBe(900);
    expect(refundAmount(1900, 900)).toBe(900);
    expect(refundAmount(900, undefined)).toBe(0);
    expect(refundAmount(-5, 900)).toBe(0);
  });
});

describe("walletAfterRefund", () => {
  const paid = { textInTokens: 1000n, textOutTokens: 400n, premiumTextInTokens: 0n, premiumTextOutTokens: 0n, economyImages: 50, advancedImages: 0, monthlyUnits: 900, adaptivePosts: 300 };
  const free = { textInTokens: 0n, textOutTokens: 0n, premiumTextInTokens: 0n, premiumTextOutTokens: 0n, economyImages: 0, advancedImages: 0, monthlyUnits: 90, adaptivePosts: 30 };
  it("takes back the plan's allowance and keeps unspent add-on credits", () => {
    const w = { textInRemaining: 1500n, textOutRemaining: 100n, premiumTextInRemaining: 0n, premiumTextOutRemaining: 0n, economyImages: 60, advancedImages: 0, unitsRemaining: 500, adaptiveRemaining: 300 };
    expect(walletAfterRefund(w, paid, free)).toEqual({ textInRemaining: 500n, textOutRemaining: 0n, premiumTextInRemaining: 0n, premiumTextOutRemaining: 0n, economyImages: 10, advancedImages: 0, unitsRemaining: 90, adaptiveRemaining: 30 });
  });
  it("never raises a balance", () => {
    const w = { textInRemaining: 0n, textOutRemaining: 0n, premiumTextInRemaining: 0n, premiumTextOutRemaining: 0n, economyImages: 0, advancedImages: 0, unitsRemaining: 10, adaptiveRemaining: 2 };
    const r = walletAfterRefund(w, paid, free);
    expect(r.unitsRemaining).toBe(10);
    expect(r.adaptiveRemaining).toBe(2);
  });
  it("clamps to Free when the plan isn't known", () => {
    const w = { textInRemaining: 1500n, textOutRemaining: 100n, premiumTextInRemaining: 0n, premiumTextOutRemaining: 0n, economyImages: 60, advancedImages: 0, unitsRemaining: 500, adaptiveRemaining: 300 };
    expect(walletAfterRefund(w, null, free).textInRemaining).toBe(0n);
    expect(walletAfterRefund(w, null, free).unitsRemaining).toBe(90);
  });
});

describe("freeEntitlement", () => {
  it("is the Free plan plus add-on packs still owned", () => {
    const free: any = { maxAccounts: 3, maxWorkspaces: 1, maxUsers: 1, monthlyUnits: 90, textInTokens: 0n, textOutTokens: 0n, premiumTextInTokens: 0n, premiumTextOutTokens: 0n, economyImages: 0, advancedImages: 0, adaptivePosts: 30, maxPostChars: 2000, maxAccountsPerPost: 3, storedMedia: 0, premiumModels: false, storageMb: 0 };
    const e = freeEntitlement(free, [{ extraAccounts: 5, extraWorkspaces: 0, extraUsers: 1, storageMb: 1024, storedMedia: 50, premiumModels: false }]);
    expect(e.maxAccounts).toBe(8);
    expect(e.maxUsers).toBe(2);
    expect(e.storageMb).toBe(1024);
    expect(e.storedMedia).toBe(50);
    expect(e.textInTokens).toBe(0n);
    expect(e.premiumModels).toBe(false);
  });
});

describe("requestRefund", () => {
  const user = { id: "u1", email: "buyer@example.com", emailVerified: true };
  beforeEach(() => {
    vi.clearAllMocks();
    prisma.purchase.findUnique.mockResolvedValue(purchase());
    prisma.workspaceMember.findUnique.mockResolvedValue({ memberRole: "OWNER" });
    prisma.refund.findUnique.mockResolvedValue(null);
    prisma.refund.create.mockResolvedValue({ id: "r1" });
    prisma.plan.findUnique.mockImplementation(async ({ where }: any) => (where.key === "free" ? { id: "free", key: "free", maxAccounts: 3, monthlyUnits: 90 } : { id: "starter", key: "starter", name: "Starter", textInTokens: 0n, textOutTokens: 0n, premiumTextInTokens: 0n, premiumTextOutTokens: 0n, economyImages: 0, advancedImages: 0, monthlyUnits: 900, adaptivePosts: 300 }));
    prisma.purchase.findFirst.mockResolvedValue({ id: "p1" });
    prisma.purchase.findMany.mockResolvedValue([]);
    prisma.workspace.findUnique.mockResolvedValue({ id: "w1", plan: null });
    prisma.creditWallet.findUnique.mockResolvedValue(null);
    paypal.paypalConfigured.mockReturnValue(true);
    paypal.getCapture.mockResolvedValue({ ok: true, status: "COMPLETED", amountMinor: 900, currency: "USD" });
    paypal.refundCapture.mockResolvedValue({ ok: true, status: "COMPLETED", refundId: "RF1" });
  });

  it("refunds exactly what was paid, once, and moves the workspace to Free", async () => {
    const out = await requestRefund(user, "plan:p1", { now: NOW });
    expect(out).toMatchObject({ ok: true, status: "completed", amount: 900, currency: "USD", movedToFree: true });
    expect(paypal.refundCapture).toHaveBeenCalledWith("CAP1", 900, "USD", "sociopost-refund-p1", expect.any(String));
    expect(prisma.refund.create.mock.calls[0][0].data).toMatchObject({ purchaseId: "p1", accountKey: "u1", status: "pending" });
    expect(prisma.purchase.update).toHaveBeenCalledWith({ where: { id: "p1" }, data: { status: "refunded" } });
    expect(prisma.workspace.update).toHaveBeenCalledWith({ where: { id: "w1" }, data: { planId: "free", ltdTierId: null, paidUntil: null } });
    // A refunded plan must not renew and charge again.
    expect(stopRenewals).toHaveBeenCalledWith("w1", expect.any(String));
    expect(sendEmail).toHaveBeenCalledWith("buyer@example.com", expect.stringContaining("$9.00"), expect.any(String));
  });

  it("never refunds more than PayPal captured", async () => {
    paypal.getCapture.mockResolvedValue({ ok: true, status: "COMPLETED", amountMinor: 500, currency: "USD" });
    const out = await requestRefund(user, "plan:p1", { now: NOW });
    expect(out.amount).toBe(500);
    expect(paypal.refundCapture.mock.calls[0][1]).toBe(500);
  });

  it("keeps the plan when the refunded payment isn't the one behind it", async () => {
    prisma.purchase.findFirst.mockResolvedValue({ id: "p2" });
    const out = await requestRefund(user, "plan:p1", { now: NOW });
    expect(out.movedToFree).toBe(false);
    expect(prisma.workspace.update).not.toHaveBeenCalled();
  });

  it("refuses someone who isn't the workspace owner", async () => {
    prisma.workspaceMember.findUnique.mockResolvedValue({ memberRole: "EDITOR" });
    await expect(requestRefund(user, "plan:p1", { now: NOW })).rejects.toMatchObject({ status: 404 });
    expect(paypal.refundCapture).not.toHaveBeenCalled();
  });

  it("refuses after 7 days", async () => {
    prisma.purchase.findUnique.mockResolvedValue(purchase({ createdAt: daysAgo(8) }));
    await expect(requestRefund(user, "plan:p1", { now: NOW })).rejects.toMatchObject({ status: 409 });
    expect(paypal.refundCapture).not.toHaveBeenCalled();
  });

  it("refuses a second refund on the account", async () => {
    prisma.refund.findUnique.mockResolvedValue({ purchaseId: "other", status: "completed" });
    await expect(requestRefund(user, "plan:p1", { now: NOW })).rejects.toMatchObject({ status: 409, message: expect.stringContaining("one refund") });
    expect(paypal.refundCapture).not.toHaveBeenCalled();
  });

  it("stops a double click: the second claim fails before PayPal is called", async () => {
    prisma.refund.create.mockRejectedValue(Object.assign(new Error("unique"), { code: "P2002", meta: { target: ["purchaseId"] } }));
    await expect(requestRefund(user, "plan:p1", { now: NOW })).rejects.toMatchObject({ status: 409 });
    expect(paypal.refundCapture).not.toHaveBeenCalled();
  });

  it("does nothing when PayPal shows the payment refunded already", async () => {
    paypal.getCapture.mockResolvedValue({ ok: true, status: "REFUNDED", amountMinor: 900, currency: "USD" });
    await expect(requestRefund(user, "plan:p1", { now: NOW })).rejects.toMatchObject({ status: 409 });
    expect(paypal.refundCapture).not.toHaveBeenCalled();
  });

  it("hands a PayPal failure to the team and keeps the plan", async () => {
    paypal.refundCapture.mockResolvedValue({ ok: false, status: "UNPROCESSABLE_ENTITY", issue: "REFUND_TIME_LIMIT_EXCEEDED" });
    const onFail = vi.fn(async () => {});
    await expect(requestRefund(user, "plan:p1", { now: NOW, onFail })).rejects.toMatchObject({ status: 502 });
    expect(onFail).toHaveBeenCalledWith(expect.objectContaining({ email: "buyer@example.com", problem: expect.stringContaining("REFUND_TIME_LIMIT_EXCEEDED") }));
    expect(prisma.refund.update).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ status: "failed" }) }));
    expect(prisma.purchase.update).not.toHaveBeenCalled();
  });

  it("retries a failed refund with the same PayPal request id, so it can't go out twice", async () => {
    prisma.purchase.findUnique.mockResolvedValue(purchase({ refund: { id: "r1", purchaseId: "p1", status: "failed", createdAt: daysAgo(1) } }));
    prisma.refund.updateMany.mockResolvedValue({ count: 1 });
    await requestRefund(user, "plan:p1", { now: NOW });
    expect(prisma.refund.create).not.toHaveBeenCalled();
    expect(paypal.refundCapture.mock.calls[0][3]).toBe("sociopost-refund-p1");
  });

  it("refuses a ref it doesn't recognise", async () => {
    await expect(requestRefund(user, "p1", { now: NOW })).rejects.toMatchObject({ status: 404 });
    await expect(requestRefund(user, "bogus:p1", { now: NOW })).rejects.toMatchObject({ status: 404 });
  });
});

describe("lifetime deal refunds", () => {
  const user = { id: "u1", email: "Buyer@Example.com", emailVerified: true };
  const tier = { id: "t1", key: "ltd_starter", name: "Starter lifetime", textInTokens: 60000n, textOutTokens: 24000n, economyImages: 0, monthlyUnits: 900, adaptivePosts: 60 };
  const code = (o: any = {}) => ({ id: "c1", code: "PRE-ABC", ltdTierId: "t1", ltdTier: tier, status: "redeemed", redeemedByWorkspaceId: "w9", buyerEmail: "buyer@example.com", provider: "paypal", providerRef: "CAPL", amount: 13900, currency: "USD", paidAt: daysAgo(2), createdAt: daysAgo(2), refund: null, ...o });
  beforeEach(() => {
    vi.clearAllMocks();
    prisma.appSumoCode.findUnique.mockResolvedValue(code());
    prisma.workspaceMember.findUnique.mockResolvedValue(null);
    prisma.workspaceMember.findMany.mockResolvedValue([]);
    prisma.refund.findUnique.mockResolvedValue(null);
    prisma.refund.create.mockResolvedValue({ id: "r2" });
    prisma.workspace.findUnique.mockResolvedValue({ ltdTierId: "t1" });
    prisma.plan.findUnique.mockResolvedValue({ id: "free", key: "free" });
    prisma.purchase.findMany.mockResolvedValue([]);
    prisma.creditWallet.findUnique.mockResolvedValue(null);
    paypal.paypalConfigured.mockReturnValue(true);
    paypal.getCapture.mockResolvedValue({ ok: true, status: "COMPLETED", amountMinor: 13900, currency: "USD" });
    paypal.refundCapture.mockResolvedValue({ ok: true, status: "COMPLETED", refundId: "RF2" });
  });

  it("refunds the buyer, revokes the code and moves the workspace off the lifetime plan", async () => {
    const out = await requestRefund(user, "ltd:c1", { now: NOW });
    expect(out).toMatchObject({ ok: true, kind: "lifetime", amount: 13900, movedToFree: true });
    expect(paypal.refundCapture).toHaveBeenCalledWith("CAPL", 13900, "USD", "sociopost-refund-ltd-c1", expect.any(String));
    expect(prisma.refund.create.mock.calls[0][0].data).toMatchObject({ codeId: "c1", kind: "lifetime", accountKey: "u1" });
    expect(prisma.appSumoCode.update).toHaveBeenCalledWith({ where: { id: "c1" }, data: { status: "revoked" } });
    expect(prisma.purchase.updateMany).toHaveBeenCalledWith({ where: { providerRef: "appsumo:PRE-ABC" }, data: { status: "refunded" } });
    expect(prisma.workspace.update).toHaveBeenCalledWith({ where: { id: "w9" }, data: { planId: "free", ltdTierId: null, paidUntil: null } });
  });

  it("revokes an unredeemed code without touching any workspace", async () => {
    prisma.appSumoCode.findUnique.mockResolvedValue(code({ status: "available", redeemedByWorkspaceId: null }));
    const out = await requestRefund(user, "ltd:c1", { now: NOW });
    expect(out.movedToFree).toBe(false);
    expect(prisma.appSumoCode.update).toHaveBeenCalled();
    expect(prisma.workspace.update).not.toHaveBeenCalled();
  });

  it("lets the owner of the workspace that redeemed it ask, but nobody else", async () => {
    const other = { id: "u2", email: "someone@else.com" };
    await expect(requestRefund(other, "ltd:c1", { now: NOW })).rejects.toMatchObject({ status: 404 });
    prisma.workspaceMember.findUnique.mockResolvedValue({ memberRole: "OWNER" });
    await expect(requestRefund(other, "ltd:c1", { now: NOW })).resolves.toMatchObject({ ok: true });
  });

  it("doesn't match the buyer by an email the account hasn't confirmed", async () => {
    const unconfirmed = { id: "u3", email: "buyer@example.com", emailVerified: false };
    await expect(requestRefund(unconfirmed, "ltd:c1", { now: NOW })).rejects.toMatchObject({ status: 404 });
    expect(paypal.refundCapture).not.toHaveBeenCalled();
    prisma.plan.findMany.mockResolvedValue([]);
    const out = await listRefundable(unconfirmed, NOW);
    expect(out.emailVerified).toBe(false);
    expect(out.items).toHaveLength(0);
  });

  it("can't refund an AppSumo code (no payment on it)", async () => {
    prisma.appSumoCode.findUnique.mockResolvedValue(code({ provider: null, providerRef: null, amount: null, paidAt: null, buyerEmail: null }));
    await expect(requestRefund(user, "ltd:c1", { now: NOW })).rejects.toMatchObject({ status: 404 });
    expect(paypal.refundCapture).not.toHaveBeenCalled();
  });

  it("lists the buyer's lifetime deal with its deadline", async () => {
    prisma.appSumoCode.findMany.mockResolvedValue([code()]);
    prisma.plan.findMany.mockResolvedValue([]);
    const out = await listRefundable(user, NOW);
    expect(out.items).toHaveLength(1);
    expect(out.items[0]).toMatchObject({ ref: "ltd:c1", kind: "lifetime", eligible: true, amountLabel: "$139.00", item: "Starter lifetime (lifetime deal)" });
  });
});
