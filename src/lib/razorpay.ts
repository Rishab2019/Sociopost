import crypto from "node:crypto";
import { logger } from "./logger";

// Razorpay client: checkout for buyers in India (UPI, Indian cards, netbanking,
// wallets). Plans are priced in USD cents in the database; Razorpay charges in
// rupees, converted at RAZORPAY_INR_PER_USD and rounded to a price ending in 9.
// Entitlements are granted only after the server itself has read the payment
// from Razorpay (signed checkout callback + API read, or the signed webhook).

const API = "https://api.razorpay.com/v1";

const real = (v: string | undefined) => !!v && v.trim().length > 4 && !/^(x+|changeme|placeholder|todo|your[_-]?)/i.test(v.trim());

const keysSet = () => real(process.env.RAZORPAY_KEY_ID) && real(process.env.RAZORPAY_KEY_SECRET);

/** Razorpay test keys (rzp_test_...) are in: no real money moves, so only testers may see the checkout. */
export function razorpayTestKeys(): boolean {
  return keysSet() && /^rzp_test_/i.test((process.env.RAZORPAY_KEY_ID || "").trim());
}

/**
 * Orders can be made and confirmed. Live keys need the webhook secret as well: a key
 * alone can take money that is never granted if the buyer closes the page. Test keys
 * work without it, since only testers reach them and no real money moves.
 */
export function razorpayConfigured(): boolean {
  return keysSet() && (razorpayTestKeys() || real(process.env.RAZORPAY_WEBHOOK_SECRET));
}

/** Razorpay is offered to every buyer only when payments are on and live keys plus the webhook secret are set. */
export function razorpayLive(): boolean {
  return process.env.PAYMENTS_ENABLED === "true" && razorpayConfigured() && !razorpayTestKeys();
}

/** Whether Razorpay is offered to one signed-in person: everyone when live; with test keys, testers only. */
export function razorpayOpenTo(tester: boolean): boolean {
  return process.env.PAYMENTS_ENABLED === "true" && razorpayConfigured() && (!razorpayTestKeys() || tester);
}

/** off: not set up; test: test keys in, testers only; live: every buyer. */
export function razorpayMode(): "off" | "test" | "live" {
  if (!(process.env.PAYMENTS_ENABLED === "true" && razorpayConfigured())) return "off";
  return razorpayTestKeys() ? "test" : "live";
}

export const razorpayCurrency = (): string => (process.env.RAZORPAY_CURRENCY || "INR").toUpperCase();

export const DEFAULT_INR_PER_USD = 92;
export function inrPerUsd(): number {
  const n = Number(process.env.RAZORPAY_INR_PER_USD);
  return Number.isFinite(n) && n >= 10 && n <= 1000 ? n : DEFAULT_INR_PER_USD;
}

/** USD cents -> paise, rounded to a whole-rupee price ending in 9 (e.g. $5 at 92 -> ₹459). Pure. */
export function usdCentsToPaise(usdCents: number, rate: number = inrPerUsd()): number {
  if (!(usdCents > 0)) return 0;
  const rupees = (usdCents / 100) * rate;
  const nice = Math.max(9, Math.ceil(rupees / 10) * 10 - 1);
  return nice * 100;
}

/** What Razorpay charges for a USD price, in its currency's minor units. */
export function chargeAmount(usdCents: number): { amount: number; currency: string } {
  const currency = razorpayCurrency();
  return { amount: currency === "INR" ? usdCentsToPaise(usdCents) : usdCents, currency };
}

/** The rupee price shown to buyers in India, or null when Razorpay doesn't charge in rupees. */
export function inrPrice(usdCents: number): number | null {
  return razorpayCurrency() === "INR" ? usdCentsToPaise(usdCents) : null;
}

function safeEqualHex(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

/** Webhook signature: HMAC-SHA256 of the raw body with the webhook secret. Pure. */
export function verifyWebhookSignature(rawBody: Buffer | string, signature: string | undefined, secret: string): boolean {
  if (!secret || !signature) return false;
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  return safeEqualHex(expected, String(signature));
}

/** Checkout callback signature: HMAC-SHA256 of "order_id|payment_id" with the key secret. Pure. */
export function verifyPaymentSignature(orderId: string, paymentId: string, signature: string | undefined, keySecret: string): boolean {
  if (!orderId || !paymentId || !signature || !keySecret) return false;
  const expected = crypto.createHmac("sha256", keySecret).update(`${orderId}|${paymentId}`).digest("hex");
  return safeEqualHex(expected, String(signature));
}

async function rzp<T = any>(method: "GET" | "POST", path: string, body?: unknown): Promise<{ ok: boolean; status: number; data: T }> {
  const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
  const resp = await fetch(`${API}${path}`, {
    method,
    headers: { Authorization: `Basic ${auth}`, ...(body ? { "Content-Type": "application/json" } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  let data: any = null;
  try { data = await resp.json(); } catch { data = null; }
  if (!resp.ok) logger.warn({ status: resp.status, path: path.replace(/(pay|order|rfnd)_[A-Za-z0-9]+/g, "$1_…"), err: data?.error?.description }, "razorpay api error");
  return { ok: resp.ok, status: resp.status, data };
}

export interface RzpOrder { id: string; amount: number; currency: string; status: string; notes: Record<string, string> }
export interface RzpPayment { id: string; order_id: string | null; amount: number; currency: string; status: string; captured: boolean; amount_refunded: number; notes: Record<string, string> | [] }

export async function createOrder(input: { amount: number; currency: string; receipt: string; notes: Record<string, string> }): Promise<RzpOrder> {
  const r = await rzp<RzpOrder>("POST", "/orders", { amount: input.amount, currency: input.currency, receipt: input.receipt.slice(0, 40), notes: input.notes });
  if (!r.ok || !r.data?.id) throw new Error("Could not create Razorpay order");
  return r.data;
}

export async function getOrder(orderId: string): Promise<RzpOrder | null> {
  const r = await rzp<RzpOrder>("GET", `/orders/${encodeURIComponent(orderId)}`);
  return r.ok ? r.data : null;
}

export async function getPayment(paymentId: string): Promise<RzpPayment | null> {
  const r = await rzp<RzpPayment>("GET", `/payments/${encodeURIComponent(paymentId)}`);
  return r.ok ? r.data : null;
}

/** The captured payment of an order (older records stored the order id instead of the payment id). */
export async function capturedPaymentOfOrder(orderId: string): Promise<RzpPayment | null> {
  const r = await rzp<{ items: RzpPayment[] }>("GET", `/orders/${encodeURIComponent(orderId)}/payments`);
  if (!r.ok) return null;
  return (r.data?.items || []).find((p) => p.status === "captured" || p.status === "refunded") || null;
}

/** Captures an authorized payment (only needed when the account isn't set to capture automatically). */
export async function capturePayment(p: RzpPayment): Promise<RzpPayment | null> {
  const r = await rzp<RzpPayment>("POST", `/payments/${encodeURIComponent(p.id)}/capture`, { amount: p.amount, currency: p.currency });
  return r.ok ? r.data : null;
}

export interface RzpRefundResult { ok: boolean; status: string; refundId?: string; error?: string }

export async function refundPayment(paymentId: string, amount: number, receipt: string, notes: Record<string, string>): Promise<RzpRefundResult> {
  const r = await rzp<any>("POST", `/payments/${encodeURIComponent(paymentId)}/refund`, { amount, receipt: receipt.slice(0, 40), notes, speed: "normal" });
  if (!r.ok) return { ok: false, status: `HTTP ${r.status}`, error: r.data?.error?.description };
  return { ok: true, status: String(r.data?.status || "pending"), refundId: r.data?.id };
}

/** Notes as a plain object (Razorpay sends [] when an entity has none). Pure. */
export function notesOf(x: { notes?: unknown } | null | undefined): Record<string, string> {
  const n = x?.notes;
  return n && typeof n === "object" && !Array.isArray(n) ? (n as Record<string, string>) : {};
}

export type ConfirmedPayment = { orderId: string; payment: RzpPayment; notes: Record<string, string> };

/**
 * Reads a payment back from Razorpay and checks it belongs to the order, is for
 * the order's full amount and is captured (capturing it if only authorized).
 * Returns null when it isn't a completed payment for this order.
 */
export async function confirmOrderPayment(orderId: string, paymentId: string): Promise<ConfirmedPayment | null> {
  const [order, pay] = await Promise.all([getOrder(orderId), getPayment(paymentId)]);
  if (!order || !pay || pay.order_id !== order.id) return null;
  let payment = pay;
  if (payment.status === "authorized") payment = (await capturePayment(payment)) || payment;
  if (payment.status !== "captured") return null;
  if (payment.amount !== order.amount || payment.currency !== order.currency) return null;
  return { orderId: order.id, payment, notes: notesOf(order) };
}
