import { logger } from "./logger";

// PayPal REST client. Global/international checkout runs through PayPal;
// India runs through Razorpay. Entitlements are granted ONLY after the server
// itself confirms a capture (capture API + signed webhook) — never from a
// frontend "success". Amounts are stored internally in minor units (cents);
// PayPal wants decimal major units, so we convert at the boundary.

const ENV = (process.env.PAYPAL_ENV || "live").toLowerCase();
export const paypalBase = ENV === "sandbox" ? "https://api-m.sandbox.paypal.com" : "https://api-m.paypal.com";

export function paypalConfigured(): boolean {
  return !!(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET);
}

// minor units (e.g. 1900) -> PayPal value string ("19.00")
export const toPayPalValue = (minor: number): string => ((minor || 0) / 100).toFixed(2);
// PayPal value string ("19.00") -> minor units (1900)
export const fromPayPalValue = (value: string): number => Math.round(parseFloat(value || "0") * 100);

// --- OAuth (client-credentials), cached until shortly before expiry ---
let tokenCache: { token: string; exp: number } | null = null;

async function accessToken(): Promise<string> {
  if (tokenCache && Date.now() < tokenCache.exp) return tokenCache.token;
  const id = process.env.PAYPAL_CLIENT_ID!;
  const secret = process.env.PAYPAL_CLIENT_SECRET!;
  const auth = Buffer.from(`${id}:${secret}`).toString("base64");
  const resp = await fetch(`${paypalBase}/v1/oauth2/token`, {
    method: "POST",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials",
  });
  if (!resp.ok) {
    const text = await resp.text().catch(() => "");
    throw new Error(`PayPal OAuth ${resp.status}: ${text.slice(0, 300)}`);
  }
  const j = (await resp.json()) as { access_token: string; expires_in: number };
  // Refresh 60s before the real expiry.
  tokenCache = { token: j.access_token, exp: Date.now() + (j.expires_in - 60) * 1000 };
  return j.access_token;
}

export interface CreateOrderInput {
  amountMinor: number;
  currency: string;
  description: string;
  // Compact JSON stored on the order; comes back on capture + webhook so we know
  // which workspace/item to grant. PayPal caps custom_id at 127 chars.
  notes: Record<string, string>;
}

export async function createOrder(input: CreateOrderInput): Promise<{ id: string }> {
  const token = await accessToken();
  const customId = JSON.stringify(input.notes).slice(0, 127);
  const resp = await fetch(`${paypalBase}/v2/checkout/orders`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [
        {
          amount: { currency_code: input.currency, value: toPayPalValue(input.amountMinor) },
          description: input.description.slice(0, 127),
          custom_id: customId,
        },
      ],
    }),
  });
  if (!resp.ok) {
    const text = await resp.text().catch(() => "");
    logger.warn({ status: resp.status, text }, "paypal create order failed");
    throw new Error("Could not create PayPal order");
  }
  const j = (await resp.json()) as { id: string };
  return { id: j.id };
}

export interface CaptureResult {
  ok: boolean;
  status: string;
  // PayPal's error issue code when the capture was refused, e.g.
  // INSTRUMENT_DECLINED (buyer should pick another card) or ORDER_ALREADY_CAPTURED.
  issue?: string;
  captureId?: string;
  amountMinor?: number;
  currency?: string;
  notes?: Record<string, string>;
}

// Read the capture out of an order body (from capture or a plain order lookup).
function readOrder(j: any): CaptureResult {
  const pu = j?.purchase_units?.[0];
  const cap = pu?.payments?.captures?.[0];
  const status = cap?.status || j?.status || "UNKNOWN";
  let notes: Record<string, string> | undefined;
  const custom = cap?.custom_id || pu?.custom_id;
  if (custom) { try { notes = JSON.parse(custom); } catch { /* ignore */ } }
  return {
    ok: status === "COMPLETED",
    status,
    captureId: cap?.id,
    amountMinor: cap?.amount?.value ? fromPayPalValue(cap.amount.value) : undefined,
    currency: cap?.amount?.currency_code,
    notes,
  };
}

// Look up an order as it stands now (used when a capture is retried and PayPal
// says the order was already captured, so the buyer isn't told it failed).
export async function getOrder(orderId: string): Promise<CaptureResult> {
  const token = await accessToken();
  const resp = await fetch(`${paypalBase}/v2/checkout/orders/${encodeURIComponent(orderId)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const j: any = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    logger.warn({ status: resp.status, body: j }, "paypal get order failed");
    return { ok: false, status: j?.name || `HTTP_${resp.status}` };
  }
  return readOrder(j);
}

// Server-side capture. This is the authoritative confirmation that money moved —
// we call PayPal ourselves and read the status, we do NOT trust the browser.
export async function captureOrder(orderId: string): Promise<CaptureResult> {
  const token = await accessToken();
  const resp = await fetch(`${paypalBase}/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  });
  const j: any = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const issue: string | undefined = j?.details?.[0]?.issue;
    logger.warn({ status: resp.status, body: j }, "paypal capture failed");
    // A double click or a retried request: the money already moved, so read the
    // order and report it as it really is.
    if (issue === "ORDER_ALREADY_CAPTURED") return getOrder(orderId);
    return { ok: false, status: j?.name || `HTTP_${resp.status}`, issue };
  }
  return readOrder(j);
}

// Verify a webhook using PayPal's verify-webhook-signature API. Requires the
// PAYPAL_WEBHOOK_ID of the webhook registered in the dashboard.
export async function verifyWebhook(headers: Record<string, string | undefined>, rawBody: string): Promise<boolean> {
  const webhookId = process.env.PAYPAL_WEBHOOK_ID;
  if (!webhookId) return false;
  const token = await accessToken();
  const h = (k: string) => headers[k] || headers[k.toLowerCase()];
  const resp = await fetch(`${paypalBase}/v1/notifications/verify-webhook-signature`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      transmission_id: h("paypal-transmission-id"),
      transmission_time: h("paypal-transmission-time"),
      cert_url: h("paypal-cert-url"),
      auth_algo: h("paypal-auth-algo"),
      transmission_sig: h("paypal-transmission-sig"),
      webhook_id: webhookId,
      webhook_event: JSON.parse(rawBody),
    }),
  });
  if (!resp.ok) {
    logger.warn({ status: resp.status }, "paypal verify-webhook-signature failed");
    return false;
  }
  const j = (await resp.json()) as { verification_status: string };
  return j.verification_status === "SUCCESS";
}

// ---- Refunds ----

export interface CaptureInfo {
  ok: boolean;
  status: string; // COMPLETED, PARTIALLY_REFUNDED, REFUNDED, PENDING, DECLINED...
  amountMinor?: number;
  currency?: string;
}

// Read one capture as PayPal has it now, so a refund is checked against what
// PayPal really charged (and whether any of it was refunded already).
export async function getCapture(captureId: string): Promise<CaptureInfo> {
  const token = await accessToken();
  const resp = await fetch(`${paypalBase}/v2/payments/captures/${encodeURIComponent(captureId)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const j: any = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    logger.warn({ status: resp.status, name: j?.name }, "paypal get capture failed");
    return { ok: false, status: j?.name || `HTTP_${resp.status}` };
  }
  return {
    ok: true,
    status: String(j?.status || "UNKNOWN"),
    amountMinor: j?.amount?.value ? fromPayPalValue(j.amount.value) : undefined,
    currency: j?.amount?.currency_code,
  };
}

export interface RefundResult {
  ok: boolean;
  status: string; // COMPLETED | PENDING | error name
  refundId?: string;
  issue?: string;
}

// Refund a capture for an exact amount. requestId goes in PayPal-Request-Id:
// PayPal treats a repeat with the same id as the same request, so a retry after
// a timeout returns the first refund instead of sending the money twice.
export async function refundCapture(captureId: string, amountMinor: number, currency: string, requestId: string, note?: string): Promise<RefundResult> {
  const token = await accessToken();
  const resp = await fetch(`${paypalBase}/v2/payments/captures/${encodeURIComponent(captureId)}/refund`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "PayPal-Request-Id": requestId, Prefer: "return=representation" },
    body: JSON.stringify({
      amount: { value: toPayPalValue(amountMinor), currency_code: currency },
      ...(note ? { note_to_payer: note.slice(0, 255) } : {}),
    }),
  });
  const j: any = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const issue: string | undefined = j?.details?.[0]?.issue;
    logger.warn({ status: resp.status, name: j?.name, issue }, "paypal refund failed");
    return { ok: false, status: j?.name || `HTTP_${resp.status}`, issue };
  }
  const status = String(j?.status || "UNKNOWN");
  return { ok: status === "COMPLETED" || status === "PENDING", status, refundId: j?.id };
}

// ---- Subscriptions (auto-renewing plans) ----
// A plan is bought as a PayPal subscription: PayPal charges the buyer every
// month or year until they cancel. Each charge arrives as PAYMENT.SALE.COMPLETED;
// we only grant a plan period for a payment PayPal reports as completed.

async function ppJson(method: string, path: string, body?: unknown, requestId?: string): Promise<{ ok: boolean; status: number; j: any }> {
  const token = await accessToken();
  const headers: Record<string, string> = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
  if (requestId) headers["PayPal-Request-Id"] = requestId;
  const resp = await fetch(`${paypalBase}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const j: any = resp.status === 204 ? {} : await resp.json().catch(() => ({}));
  return { ok: resp.ok, status: resp.status, j };
}

/** Creates the one PayPal catalog product that every SocioPost plan hangs off. */
export async function createProduct(requestId: string): Promise<string> {
  const r = await ppJson("POST", "/v1/catalogs/products", { name: "SocioPost", description: "SocioPost plans", type: "SERVICE", category: "SOFTWARE" }, requestId);
  if (!r.ok || !r.j?.id) {
    logger.warn({ status: r.status, name: r.j?.name }, "paypal create product failed");
    throw new Error("Could not set up PayPal plans");
  }
  return String(r.j.id);
}

export interface BillingPlanInput {
  productId: string;
  name: string;
  interval: "monthly" | "annual";
  amountMinor: number;
  currency: string;
}

/** Creates a PayPal billing plan: a fixed price every month or year, no end date. */
export async function createBillingPlan(input: BillingPlanInput, requestId: string): Promise<string> {
  const r = await ppJson("POST", "/v1/billing/plans", {
    product_id: input.productId,
    name: input.name.slice(0, 127),
    status: "ACTIVE",
    billing_cycles: [
      {
        frequency: { interval_unit: input.interval === "annual" ? "YEAR" : "MONTH", interval_count: 1 },
        tenure_type: "REGULAR",
        sequence: 1,
        total_cycles: 0, // renews until cancelled
        pricing_scheme: { fixed_price: { value: toPayPalValue(input.amountMinor), currency_code: input.currency } },
      },
    ],
    payment_preferences: {
      auto_bill_outstanding: true, // a missed payment is retried with the next one
      payment_failure_threshold: 3, // PayPal suspends after 3 failed tries
    },
  }, requestId);
  if (!r.ok || !r.j?.id) {
    logger.warn({ status: r.status, name: r.j?.name, details: r.j?.details }, "paypal create plan failed");
    throw new Error("Could not set up PayPal plans");
  }
  return String(r.j.id);
}

/** Starts a subscription for the buyer to approve in the PayPal window. custom_id carries the workspace. */
// startTime: first charge later (turning auto-renew on for a plan already paid
// to that date). Without it, PayPal charges when the buyer approves.
export async function createSubscription(planId: string, customId: string, returnUrl: string, requestId: string, startTime?: Date): Promise<string> {
  const r = await ppJson("POST", "/v1/billing/subscriptions", {
    plan_id: planId,
    custom_id: customId.slice(0, 127),
    ...(startTime ? { start_time: startTime.toISOString() } : {}),
    application_context: {
      brand_name: "SocioPost",
      shipping_preference: "NO_SHIPPING",
      user_action: "SUBSCRIBE_NOW",
      return_url: returnUrl,
      cancel_url: returnUrl,
    },
  }, requestId);
  if (!r.ok || !r.j?.id) {
    logger.warn({ status: r.status, name: r.j?.name, details: r.j?.details }, "paypal create subscription failed");
    throw new Error("Could not start PayPal");
  }
  return String(r.j.id);
}

export interface PayPalSubscription {
  id: string;
  status: string; // APPROVAL_PENDING | APPROVED | ACTIVE | SUSPENDED | CANCELLED | EXPIRED
  planId: string;
  customId: string;
  nextBillingTime: Date | null;
  cyclesCompleted: number;
}

/** Reads a PayPal subscription object (from the API or a webhook resource). Pure. */
export function readSubscription(j: any): PayPalSubscription {
  const cycles = Array.isArray(j?.billing_info?.cycle_executions) ? j.billing_info.cycle_executions : [];
  const regular = cycles.find((c: any) => c?.tenure_type === "REGULAR") || cycles[0];
  const next = j?.billing_info?.next_billing_time ? new Date(j.billing_info.next_billing_time) : null;
  return {
    id: String(j?.id || ""),
    status: String(j?.status || "UNKNOWN"),
    planId: String(j?.plan_id || ""),
    customId: String(j?.custom_id || ""),
    nextBillingTime: next && !isNaN(next.getTime()) ? next : null,
    cyclesCompleted: Number(regular?.cycles_completed) || 0,
  };
}

export async function getSubscription(id: string): Promise<PayPalSubscription | null> {
  const r = await ppJson("GET", `/v1/billing/subscriptions/${encodeURIComponent(id)}`);
  if (!r.ok) {
    logger.warn({ status: r.status, name: r.j?.name }, "paypal get subscription failed");
    return null;
  }
  return readSubscription(r.j);
}

export interface SubscriptionPayment {
  id: string; // the transaction (sale) id; also what a refund is made against
  status: string;
  amountMinor: number;
  currency: string;
  time: Date;
}

/** Completed payments on a subscription between two times. */
export async function listSubscriptionPayments(id: string, from: Date, to: Date): Promise<SubscriptionPayment[]> {
  const q = `start_time=${encodeURIComponent(from.toISOString())}&end_time=${encodeURIComponent(to.toISOString())}`;
  const r = await ppJson("GET", `/v1/billing/subscriptions/${encodeURIComponent(id)}/transactions?${q}`);
  if (!r.ok) {
    logger.warn({ status: r.status, name: r.j?.name }, "paypal list subscription transactions failed");
    return [];
  }
  const list = Array.isArray(r.j?.transactions) ? r.j.transactions : [];
  return list
    .map((t: any) => ({
      id: String(t?.id || ""),
      status: String(t?.status || ""),
      amountMinor: fromPayPalValue(t?.amount_with_breakdown?.gross_amount?.value || "0"),
      currency: String(t?.amount_with_breakdown?.gross_amount?.currency_code || ""),
      time: new Date(t?.time || 0),
    }))
    .filter((t: SubscriptionPayment) => t.id && t.status === "COMPLETED");
}

/** Stops a subscription from renewing. Already cancelled counts as done. */
export async function cancelSubscription(id: string, reason: string): Promise<boolean> {
  const r = await ppJson("POST", `/v1/billing/subscriptions/${encodeURIComponent(id)}/cancel`, { reason: reason.slice(0, 127) });
  if (r.ok) return true;
  const issue = r.j?.details?.[0]?.issue;
  if (r.status === 422 && issue === "SUBSCRIPTION_STATUS_INVALID") return true; // already cancelled or expired
  logger.warn({ status: r.status, name: r.j?.name, issue }, "paypal cancel subscription failed");
  return false;
}

// Events the PayPal webhook must send for auto-renewing plans (and the one-time
// checkouts and refunds that were already handled).
export const REQUIRED_WEBHOOK_EVENTS = [
  "PAYMENT.CAPTURE.COMPLETED",
  "PAYMENT.CAPTURE.REFUNDED",
  "PAYMENT.SALE.COMPLETED",
  "BILLING.SUBSCRIPTION.ACTIVATED",
  "BILLING.SUBSCRIPTION.PAYMENT.FAILED",
  "BILLING.SUBSCRIPTION.SUSPENDED",
  "BILLING.SUBSCRIPTION.CANCELLED",
  "BILLING.SUBSCRIPTION.EXPIRED",
];

/** The event list to save on the webhook: what it has plus what's missing. Pure. */
export function mergeWebhookEvents(current: string[], required: string[]): { events: string[]; added: string[] } {
  if (current.includes("*")) return { events: current, added: [] }; // already sends everything
  const added = required.filter((e) => !current.includes(e));
  return { events: [...current, ...added], added };
}

/**
 * On start-up: makes sure the webhook in PAYPAL_WEBHOOK_ID sends every event
 * SocioPost needs, adding any missing ones and keeping the rest.
 */
export async function ensureWebhookEvents(): Promise<{ ok: boolean; added: string[] }> {
  const id = process.env.PAYPAL_WEBHOOK_ID;
  if (!id || !paypalConfigured()) return { ok: false, added: [] };
  const got = await ppJson("GET", `/v1/notifications/webhooks/${encodeURIComponent(id)}`);
  if (!got.ok) {
    logger.warn({ status: got.status, name: got.j?.name }, "paypal webhook lookup failed; tick the subscription events by hand");
    return { ok: false, added: [] };
  }
  const current: string[] = (Array.isArray(got.j?.event_types) ? got.j.event_types : []).map((e: any) => String(e?.name || "")).filter(Boolean);
  const { events, added } = mergeWebhookEvents(current, REQUIRED_WEBHOOK_EVENTS);
  if (!added.length) return { ok: true, added };
  const r = await ppJson("PATCH", `/v1/notifications/webhooks/${encodeURIComponent(id)}`, [
    { op: "replace", path: "/event_types", value: events.map((name) => ({ name })) },
  ]);
  if (!r.ok) {
    logger.warn({ status: r.status, name: r.j?.name, details: r.j?.details }, "paypal webhook update failed; tick the subscription events by hand");
    return { ok: false, added: [] };
  }
  return { ok: true, added };
}
