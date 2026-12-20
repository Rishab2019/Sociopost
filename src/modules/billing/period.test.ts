import { describe, it, expect } from "vitest";
import { DAY_MS, GRACE_DAYS, RENEWAL_NOTICE_DAYS, billingView, labelPayments, mapSubStatus, prepaidUntil, renewalDate, shouldExpire, subscriptionPaidUntil } from "./period";
import { mergeWebhookEvents, readSubscription } from "../../lib/paypal";

const now = new Date("2027-01-10T00:00:00Z");
const days = (n: number) => n * DAY_MS;

describe("prepaidUntil", () => {
  it("runs one month plus grace from now for a new plan", () => {
    expect(prepaidUntil(now, null, false, "monthly").getTime()).toBe(now.getTime() + days(31 + GRACE_DAYS));
  });
  it("runs a year plus grace for a yearly plan", () => {
    expect(prepaidUntil(now, null, false, "annual").getTime()).toBe(now.getTime() + days(366 + GRACE_DAYS));
  });
  it("adds to the current end when the same plan is paid again early", () => {
    const end = new Date(now.getTime() + days(10 + GRACE_DAYS));
    expect(prepaidUntil(now, end, true, "monthly").getTime()).toBe(now.getTime() + days(10 + 31 + GRACE_DAYS));
  });
  it("starts from now when switching plans or when the old time has run out", () => {
    const end = new Date(now.getTime() + days(10));
    expect(prepaidUntil(now, end, false, "monthly").getTime()).toBe(now.getTime() + days(31 + GRACE_DAYS));
    const past = new Date(now.getTime() - days(1));
    expect(prepaidUntil(now, past, true, "monthly").getTime()).toBe(now.getTime() + days(31 + GRACE_DAYS));
  });
});

describe("subscriptionPaidUntil", () => {
  it("is PayPal's next billing date plus grace", () => {
    const next = new Date(now.getTime() + days(30));
    expect(subscriptionPaidUntil(next, "monthly", now).getTime()).toBe(next.getTime() + days(GRACE_DAYS));
    expect(renewalDate(subscriptionPaidUntil(next, "monthly", now)).getTime()).toBe(next.getTime());
  });
  it("falls back to one period when PayPal gives no future date", () => {
    expect(subscriptionPaidUntil(null, "annual", now).getTime()).toBe(now.getTime() + days(366 + GRACE_DAYS));
    expect(subscriptionPaidUntil(new Date(now.getTime() - 1), "monthly", now).getTime()).toBe(now.getTime() + days(31 + GRACE_DAYS));
  });
});

describe("shouldExpire", () => {
  const past = new Date(now.getTime() - 1);
  it("moves a paid plan past its end to Free", () => {
    expect(shouldExpire({ paidUntil: past, planKey: "creator", ltdTierId: null, isAdmin: false }, now)).toBe(true);
  });
  it("never ends admins, lifetime deals, Free or plans with no end date", () => {
    expect(shouldExpire({ paidUntil: past, planKey: "creator", ltdTierId: null, isAdmin: true }, now)).toBe(false);
    expect(shouldExpire({ paidUntil: past, planKey: null, ltdTierId: "ltd1", isAdmin: false }, now)).toBe(false);
    expect(shouldExpire({ paidUntil: past, planKey: "free", ltdTierId: null, isAdmin: false }, now)).toBe(false);
    expect(shouldExpire({ paidUntil: null, planKey: "enterprise", ltdTierId: null, isAdmin: false }, now)).toBe(false);
  });
  it("keeps a plan that still has time", () => {
    expect(shouldExpire({ paidUntil: new Date(now.getTime() + 1), planKey: "solo", ltdTierId: null, isAdmin: false }, now)).toBe(false);
  });
});

describe("mapSubStatus", () => {
  it("maps PayPal statuses", () => {
    expect(mapSubStatus("ACTIVE")).toBe("active");
    expect(mapSubStatus("APPROVAL_PENDING")).toBe("pending");
    expect(mapSubStatus("APPROVED")).toBe("pending");
    expect(mapSubStatus("SUSPENDED")).toBe("suspended");
    expect(mapSubStatus("CANCELLED")).toBe("cancelled");
    expect(mapSubStatus("EXPIRED")).toBe("expired");
  });
});

describe("billingView", () => {
  const paidUntil = new Date(now.getTime() + days(20 + GRACE_DAYS));
  const base = { isAdmin: false, ltdTierName: null, planKey: "creator", planName: "Creator", paidUntil };
  const sub = (status: string) => ({ status, interval: "monthly", amount: 1900, currency: "USD" });
  it("shows the renewal date for an active subscription, with cancel", () => {
    const v = billingView({ ...base, sub: sub("active") });
    expect(v.state).toBe("renews");
    expect(v.canCancel).toBe(true);
    expect(v.renewsOn).toBe(new Date(now.getTime() + days(20)).toISOString());
  });
  it("warns when a renewal failed", () => {
    expect(billingView({ ...base, sub: sub("past_due") }).state).toBe("payment_failed");
    expect(billingView({ ...base, sub: sub("suspended") }).state).toBe("payment_failed");
  });
  it("shows the end date once auto-renew is off", () => {
    const v = billingView({ ...base, sub: sub("cancelled") });
    expect(v.state).toBe("ends");
    expect(v.canCancel).toBe(false);
    expect(v.paidThrough).toBe(new Date(now.getTime() + days(20)).toISOString());
  });
  it("covers one-time payments, lifetime, Free, admin and hand-set plans", () => {
    expect(billingView({ ...base, sub: null }).state).toBe("prepaid");
    expect(billingView({ ...base, ltdTierName: "LTD Pro", planKey: null, sub: null }).state).toBe("lifetime");
    expect(billingView({ ...base, planKey: "free", paidUntil: null, sub: null }).state).toBe("free");
    expect(billingView({ ...base, isAdmin: true, sub: null }).state).toBe("admin");
    expect(billingView({ ...base, planKey: "enterprise", paidUntil: null, sub: null }).state).toBe("managed");
  });
});

describe("readSubscription", () => {
  it("reads a PayPal subscription body", () => {
    const s = readSubscription({
      id: "I-ABC", status: "ACTIVE", plan_id: "P-1", custom_id: "ws_1",
      billing_info: { next_billing_time: "2027-02-10T10:00:00Z", cycle_executions: [{ tenure_type: "REGULAR", cycles_completed: 2 }] },
    });
    expect(s).toEqual({ id: "I-ABC", status: "ACTIVE", planId: "P-1", customId: "ws_1", nextBillingTime: new Date("2027-02-10T10:00:00Z"), cyclesCompleted: 2 });
  });
  it("copes with missing fields", () => {
    const s = readSubscription({ id: "I-X", status: "APPROVAL_PENDING" });
    expect(s.nextBillingTime).toBeNull();
    expect(s.cyclesCompleted).toBe(0);
  });
});

describe("renewal banner", () => {
  const sub = (status: string) => ({ status, interval: "monthly", amount: 1900, currency: "USD" });
  const at = (renewInDays: number) => ({ isAdmin: false, ltdTierName: null, planKey: "creator", planName: "Creator", paidUntil: new Date(now.getTime() + days(renewInDays + GRACE_DAYS)) });
  it("shows nothing while the renewal date is far off", () => {
    expect(billingView({ ...at(RENEWAL_NOTICE_DAYS + 1), sub: sub("active") }, now).notice).toBe(undefined);
  });
  it("shows the renewal date once it is within 3 days and not paid yet", () => {
    const v = billingView({ ...at(2), sub: sub("active") }, now);
    expect(v.notice).toEqual({ kind: "renews", on: new Date(now.getTime() + days(2)).toISOString() });
  });
  it("keeps showing after the date passes until the renewal is saved", () => {
    expect(billingView({ ...at(-1), sub: sub("active") }, now).notice?.kind).toBe("renews");
  });
  it("goes away once the renewal is saved (the end moves a month on)", () => {
    expect(billingView({ ...at(30), sub: sub("active") }, now).notice).toBe(undefined);
  });
  it("warns when a renewal payment failed before its date", () => {
    expect(billingView({ ...at(20), sub: sub("past_due") }, now).notice?.kind).toBe("payment_failed");
  });
  it("shows the failed-charge strip once the date has passed and the charge failed", () => {
    expect(billingView({ ...at(-1), sub: sub("past_due") }, now).notice?.kind).toBe("charge_failed");
    expect(billingView({ ...at(0), sub: sub("suspended") }, now).notice?.kind).toBe("charge_failed");
  });
  it("drops the strip once a payment is saved (the plan renews again)", () => {
    expect(billingView({ ...at(30), sub: sub("active") }, now).notice).toBe(undefined);
  });
  it("tells a plan with auto-renew off that it ends", () => {
    expect(billingView({ ...at(1), sub: sub("cancelled") }, now).notice?.kind).toBe("ends");
  });
  it("never shows for Free, lifetime, admin or hand-set plans", () => {
    expect(billingView({ ...at(1), planKey: "free", paidUntil: null, sub: null }, now).notice).toBe(undefined);
    expect(billingView({ ...at(1), ltdTierName: "LTD Pro", sub: null }, now).notice).toBe(undefined);
    expect(billingView({ ...at(1), isAdmin: true, sub: null }, now).notice).toBe(undefined);
    expect(billingView({ ...at(1), planKey: "enterprise", paidUntil: null, sub: null }, now).notice).toBe(undefined);
  });
});

describe("labelPayments", () => {
  const row = (d: number, planKey: string, status = "active") => ({ createdAt: new Date(now.getTime() - days(d)), planKey, interval: "monthly", amount: 1900, currency: "USD", periodEnd: new Date(now.getTime() - days(d) + days(31)), status });
  it("marks later payments of the same plan as renewals", () => {
    const out = labelPayments([row(1, "creator"), row(31, "creator"), row(61, "solo")], (k) => ({ creator: "Creator", solo: "Solo" } as any)[k], "USD");
    expect(out.map((p) => p.renewal)).toEqual([true, false, false]);
    expect(out[0].item).toBe("Creator (monthly)");
    expect(out[0].coversUntil).toBe(new Date(now.getTime() - days(1) + days(31)).toISOString());
  });
  it("does not count a refunded payment as the one being renewed", () => {
    const out = labelPayments([row(1, "creator"), row(31, "creator", "refunded")], () => "Creator", "USD");
    expect(out[0].renewal).toBe(false);
    expect(out[1].refunded).toBe(true);
  });
});

describe("mergeWebhookEvents", () => {
  it("adds only the missing events and keeps the rest", () => {
    const out = mergeWebhookEvents(["PAYMENT.CAPTURE.COMPLETED", "CHECKOUT.ORDER.APPROVED"], ["PAYMENT.CAPTURE.COMPLETED", "PAYMENT.SALE.COMPLETED"]);
    expect(out).toEqual({ events: ["PAYMENT.CAPTURE.COMPLETED", "CHECKOUT.ORDER.APPROVED", "PAYMENT.SALE.COMPLETED"], added: ["PAYMENT.SALE.COMPLETED"] });
  });
  it("changes nothing when the webhook already sends every event", () => {
    expect(mergeWebhookEvents(["*"], ["PAYMENT.SALE.COMPLETED"]).added).toEqual([]);
  });
});
