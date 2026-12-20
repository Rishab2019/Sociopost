// How long a paid plan runs. Pure, so the rules are easy to test.
//
// Every monthly or yearly plan has an end (Workspace.paidUntil). A renewal moves
// the end forward; past it, the workspace moves to Free. Lifetime deals, Free and
// plans the team set by hand (paidUntil null) never end.

export const DAY_MS = 864e5;
// Days a plan keeps working after its renewal date, so a renewal PayPal is still
// clearing (or retrying after a failed card) doesn't drop anyone to Free early.
export const GRACE_DAYS = 3;

// How many days before a plan's renewal date the app starts showing a banner,
// while no payment for the next period has been saved yet.
export const RENEWAL_NOTICE_DAYS = 3;

export const periodDays = (interval: string | null | undefined): number => (interval === "annual" ? 366 : 31);

/**
 * End of a plan paid for once (not auto-renewing). Paying again for the same plan
 * while it still runs adds the time to the current end, so paying early loses nothing.
 */
export function prepaidUntil(now: Date, currentEnd: Date | null | undefined, samePlan: boolean, interval: string | null | undefined): Date {
  const base = samePlan && currentEnd && currentEnd.getTime() > now.getTime() ? currentEnd.getTime() - GRACE_DAYS * DAY_MS : now.getTime();
  return new Date(Math.max(base, now.getTime()) + (periodDays(interval) + GRACE_DAYS) * DAY_MS);
}

/** End of an auto-renewing plan: PayPal's next billing date plus the grace days. */
export function subscriptionPaidUntil(nextBilling: Date | null | undefined, interval: string | null | undefined, now: Date): Date {
  const next = nextBilling && nextBilling.getTime() > now.getTime() ? nextBilling.getTime() : now.getTime() + periodDays(interval) * DAY_MS;
  return new Date(next + GRACE_DAYS * DAY_MS);
}

/** The renewal date shown to the buyer (paidUntil without the grace days). */
export function renewalDate(paidUntil: Date): Date {
  return new Date(paidUntil.getTime() - GRACE_DAYS * DAY_MS);
}

export interface ExpiryCandidate {
  paidUntil: Date | null;
  planKey: string | null;
  ltdTierId: string | null;
  isAdmin: boolean;
}

/** Should this workspace move to Free now? */
export function shouldExpire(w: ExpiryCandidate, now: Date): boolean {
  if (!w.paidUntil || w.paidUntil.getTime() > now.getTime()) return false;
  if (w.ltdTierId || w.isAdmin) return false;
  return !!w.planKey && w.planKey !== "free";
}

/** PayPal subscription status -> ours. */
export function mapSubStatus(s: string): string {
  switch (s) {
    case "ACTIVE": return "active";
    case "SUSPENDED": return "suspended";
    case "CANCELLED": return "cancelled";
    case "EXPIRED": return "expired";
    default: return "pending"; // APPROVAL_PENDING, APPROVED
  }
}

export type BillingState = "admin" | "lifetime" | "free" | "renews" | "payment_failed" | "ends" | "prepaid" | "managed";

export interface BillingViewInput {
  isAdmin: boolean;
  ltdTierName: string | null;
  planKey: string | null;
  planName: string | null;
  paidUntil: Date | null;
  sub: { status: string; interval: string; amount: number; currency: string } | null;
}

export interface BillingView {
  state: BillingState;
  planKey: string | null;
  planName: string | null;
  interval?: string;
  amount?: number;
  currency?: string;
  renewsOn?: string; // ISO
  endsOn?: string; // ISO: when the workspace moves to Free if nothing renews
  paidThrough?: string; // ISO: end of the paid time (endsOn without the grace days)
  canCancel: boolean;
  // How the current plan was last paid: "paypal" or "razorpay" (set by billingStatus).
  paidWith?: string;
  // Set when the renewal date is near (or passed) and no payment for the next
  // period is saved yet: the app shows a banner above every page.
  // charge_failed: the renewal date has passed and PayPal couldn't charge the
  // saved payment method; the app shows a red strip until a payment is saved.
  notice?: { kind: "renews" | "payment_failed" | "charge_failed" | "ends" | "prepaid"; on: string };
}

/**
 * Banner while a renewal is near and not saved yet. A saved renewal moves
 * paidUntil a full period on, so the banner goes away by itself once it's paid.
 */
export function renewalNotice(v: BillingView, now: Date): BillingView["notice"] {
  if (v.state === "payment_failed" && v.endsOn) {
    const due = v.paidThrough ? new Date(v.paidThrough).getTime() : 0;
    return { kind: now.getTime() >= due ? "charge_failed" : "payment_failed", on: v.endsOn };
  }
  if (!v.paidThrough || !(v.state === "renews" || v.state === "ends" || v.state === "prepaid")) return undefined;
  const due = new Date(v.paidThrough).getTime();
  if (now.getTime() < due - RENEWAL_NOTICE_DAYS * DAY_MS) return undefined;
  return { kind: v.state, on: v.state === "renews" ? v.paidThrough : v.paidThrough };
}

/** What Settings → Plan & billing shows, plus the renewal banner. */
export function billingView(i: BillingViewInput, now: Date = new Date()): BillingView {
  const v = billingViewBase(i);
  const notice = renewalNotice(v, now);
  return notice ? { ...v, notice } : v;
}

function billingViewBase(i: BillingViewInput): BillingView {
  const base = { planKey: i.planKey, planName: i.ltdTierName || i.planName, canCancel: false };
  if (i.isAdmin) return { ...base, state: "admin" };
  if (i.ltdTierName) return { ...base, state: "lifetime" };
  if (!i.planKey || i.planKey === "free") return { ...base, state: "free" };
  if (!i.paidUntil) return { ...base, state: "managed" };
  const endsOn = i.paidUntil.toISOString();
  const paidThrough = renewalDate(i.paidUntil).toISOString();
  const s = i.sub;
  const money = { ...(s ? { interval: s.interval, amount: s.amount, currency: s.currency } : {}), paidThrough };
  if (s && s.status === "active") return { ...base, ...money, state: "renews", renewsOn: renewalDate(i.paidUntil).toISOString(), endsOn, canCancel: true };
  if (s && (s.status === "past_due" || s.status === "suspended")) return { ...base, ...money, state: "payment_failed", endsOn, canCancel: true };
  if (s && s.status === "cancelled") return { ...base, ...money, state: "ends", endsOn };
  return { ...base, state: "prepaid", endsOn, paidThrough };
}

export interface PaymentRow {
  paidAt: string;
  item: string;
  amount: number;
  currency: string;
  coversUntil: string | null;
  renewal: boolean; // a later payment for the same plan (not the first one)
  refunded: boolean;
}

/** Labels saved plan payments, newest first. Pure. */
export function labelPayments(rows: Array<{ createdAt: Date; planKey: string | null; interval: string | null; amount: number; currency: string | null; periodEnd: Date | null; status: string }>, planName: (key: string) => string | undefined, fallbackCurrency: string): PaymentRow[] {
  return rows.map((r, i) => {
    // Anything older in the list for the same plan and billing period makes this a renewal.
    const renewal = rows.slice(i + 1).some((o) => o.planKey === r.planKey && o.interval === r.interval && o.status !== "refunded");
    return {
      paidAt: r.createdAt.toISOString(),
      item: `${planName(r.planKey || "") || "Plan"} (${r.interval === "annual" ? "yearly" : "monthly"})`,
      amount: r.amount,
      currency: r.currency || fallbackCurrency,
      coversUntil: r.periodEnd ? r.periodEnd.toISOString() : null,
      renewal,
      refunded: r.status === "refunded",
    };
  });
}
