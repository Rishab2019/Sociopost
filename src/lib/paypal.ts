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
