import express, { Router, type Request, type Response } from "express";
const raw = express.raw;
import crypto from "node:crypto";
import { z } from "zod";
import { prisma } from "../../lib/prisma";
import { authGuard, workspaceGuard } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { strictLimiter } from "../../middleware/rateLimit";
import { logger } from "../../lib/logger";
import { captureFailure, fulfilOnce, fulfilPayPalCapture, grantFromNotes } from "./fulfil";
import { markRefundCompleted } from "./refund";
import { paypalConfigured, createOrder as ppCreateOrder, captureOrder as ppCapture, verifyWebhook as ppVerify } from "../../lib/paypal";
import { AppError } from "../../middleware/error";
import { billingStatus, cancelAutoRenew, confirmSubscription, handleSubscriptionEvent, paymentHistory, startSubscription } from "./subscriptions";

// Payment providers: Razorpay for India (UPI/cards/Google Pay in its modal),
// PayPal for global/international (PayPal balance + card + Google Pay button).
// Checkout creates an order; entitlements are granted ONLY after the server
// confirms the payment (signed webhook, or a server-side PayPal capture) —
// never from a frontend "success".
export const billingRouter = Router();
billingRouter.use(authGuard, workspaceGuard);

const checkoutSchema = z.object({
  kind: z.enum(["subscription", "addon"]),
  planKey: z.string().optional(),
  bundleKey: z.string().optional(),
  interval: z.enum(["monthly", "annual"]).default("monthly"),
});

const RZP_CURRENCY = process.env.RAZORPAY_CURRENCY || "USD";

// Resolve the price (in minor units, e.g. cents/paise) for the requested item.
async function resolveAmount(kind: string, key: string, interval: string): Promise<{ amount: number; name: string }> {
  if (kind === "subscription") {
    const plan = await prisma.plan.findUnique({ where: { key } });
    if (!plan) throw new Error("Unknown plan");
    return { amount: interval === "annual" ? plan.annualPrice : plan.monthlyPrice, name: `${plan.name} (${interval})` };
  }
  const bundle = await prisma.addOnBundle.findUnique({ where: { key } });
  if (!bundle) throw new Error("Unknown add-on");
  return { amount: bundle.price, name: bundle.name };
}

// Create a Razorpay Order. Without keys, returns a simulated URL so the flow is
// demonstrable; with keys, returns the order so the client can open Checkout.
// Master kill-switch: payments are OFF unless PAYMENTS_ENABLED="true".
// Blocks real AND test/UAT checkout at the server, so nothing can be charged
// while the product is still being built.
const paymentsEnabled = () => process.env.PAYMENTS_ENABLED === "true";

billingRouter.post("/checkout", strictLimiter, validate(checkoutSchema), async (req, res) => {
  if (!paymentsEnabled()) return res.status(503).json({ disabled: true, error: "Payments are temporarily disabled while we finish building SocioPost." });
  const b = req.body as z.infer<typeof checkoutSchema>;
  const key = b.kind === "subscription" ? b.planKey : b.bundleKey;
  if (!key) return res.status(422).json({ error: "planKey or bundleKey required" });

  const { amount, name } = await resolveAmount(b.kind, key, b.interval);
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  // Notes ride with the order and come back on the webhook — that's how the
  // webhook knows which workspace/item to grant. (No entitlement is granted here.)
  const notes = { workspaceId: req.workspaceId!, kind: b.kind, key, interval: b.interval };

  if (!keyId || !keySecret) {
    return res.json({ simulated: true, provider: "razorpay", amount, currency: RZP_CURRENCY, name, checkoutUrl: `${process.env.APP_URL || "http://localhost:4000"}/?checkout=simulated&kind=${b.kind}&key=${key}`, note: "RAZORPAY_KEY_ID/SECRET not set — entitlement is granted only by the webhook in production." });
  }

  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const resp = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
    body: JSON.stringify({ amount, currency: RZP_CURRENCY, receipt: `w_${req.workspaceId}_${Date.now()}`, notes }),
  });
  if (!resp.ok) {
    const text = await resp.text();
    logger.warn({ status: resp.status, text }, "razorpay order create failed");
    return res.status(502).json({ error: "Could not create payment order" });
  }
  const order = (await resp.json()) as { id: string; amount: number; currency: string };
  // keyId is publishable (goes to the browser); the secret never leaves the server.
  res.json({ provider: "razorpay", orderId: order.id, keyId, amount: order.amount, currency: order.currency, name });
});

// ---- Razorpay webhook (HMAC-SHA256 over the raw body) ----
// Handles order.paid / payment.captured. Idempotent via markWebhook.
export const razorpayWebhook = [
  raw({ type: "application/json" }),
  async (req: Request, res: Response) => {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!secret) return res.status(503).send("Razorpay webhook not configured");

    const sig = req.headers["x-razorpay-signature"] as string;
    const expected = crypto.createHmac("sha256", secret).update(req.body).digest("hex");
    // Constant-time compare to avoid signature-timing leaks.
    const ok = sig && expected.length === sig.length && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig));
    if (!ok) return res.status(400).send("Bad signature");

    const event = JSON.parse(req.body.toString());
    const order = event.payload?.order?.entity;
    const payment = event.payload?.payment?.entity;
    // Prefer the order id for idempotency/notes; fall back to the payment id.
    // order.paid and payment.captured both arrive for one payment, so key on the
    // order id (payment.order_id on the payment event) to fulfil only once.
    const dedupeId = order?.id || payment?.order_id || payment?.id || crypto.randomUUID();
    // Only act on a confirmed payment. Notes are set on the order at creation.
    if (event.event === "order.paid" || event.event === "payment.captured") {
      const notes = order?.notes || payment?.notes || {};
      const amount = order?.amount ?? payment?.amount ?? 0;
      const ref = order?.id || payment?.id;
      const out = await fulfilOnce("razorpay", `paid:${dedupeId}`, () => grantFromNotes(notes, amount, ref, "razorpay", RZP_CURRENCY));
      if (out.state === "duplicate") return res.json({ received: true, duplicate: true });
      // Non-2xx makes Razorpay retry, so a failed grant gets another go.
      if (out.state === "failed") return res.status(500).json({ received: true, retry: true });
    }
    res.json({ received: true });
  },
];

// ================= PayPal (global / international) =================
const PP_CURRENCY = process.env.PAYPAL_CURRENCY || "USD";

// Create a PayPal order for a subscription/add-on. Notes ride on the order's
// custom_id and come back on capture + webhook — that's how we know what to grant.
billingRouter.post("/paypal/create-order", strictLimiter, validate(checkoutSchema), async (req, res) => {
  if (!paymentsEnabled()) return res.status(503).json({ disabled: true, error: "Payments are temporarily disabled while we finish building SocioPost." });
  if (!paypalConfigured()) return res.status(503).json({ error: "PayPal is not configured" });
  const b = req.body as z.infer<typeof checkoutSchema>;
  const key = b.kind === "subscription" ? b.planKey : b.bundleKey;
  if (!key) return res.status(422).json({ error: "planKey or bundleKey required" });
  const { amount, name } = await resolveAmount(b.kind, key, b.interval);
  const notes: Record<string, string> = { workspaceId: req.workspaceId!, kind: b.kind, key, interval: b.interval };
  try {
    const order = await ppCreateOrder({ amountMinor: amount, currency: PP_CURRENCY, description: `SocioPost — ${name}`, notes });
    res.json({ provider: "paypal", orderId: order.id, amount, currency: PP_CURRENCY, name });
  } catch (e: any) {
    res.status(502).json({ error: e?.message || "Could not create PayPal order" });
  }
});

// Capture a PayPal order after the buyer approves it in the PayPal popup. The
// SERVER calls PayPal to capture and reads the status — the browser is not
// trusted. Entitlement is granted here (idempotent) and again by the webhook.
billingRouter.post("/paypal/capture", strictLimiter, async (req, res) => {
  if (!paymentsEnabled()) return res.status(503).json({ error: "Payments disabled" });
  if (!paypalConfigured()) return res.status(503).json({ error: "PayPal is not configured" });
  const orderId = String((req.body as any)?.orderId || "");
  if (!orderId) return res.status(422).json({ error: "orderId required" });
  try {
    const cap = await ppCapture(orderId);
    if (!cap.ok) {
      const f = captureFailure(cap, "PayPal is still clearing this payment. Your plan turns on as soon as it clears, and your receipt is emailed then.");
      return res.status(f.code).json(f.body);
    }
    // The plan goes to the workspace that created this order (the server wrote it
    // into the order when it was made), never to whoever sends the order id. So a
    // leaked or guessed order id can't move someone else's purchase to another workspace.
    const notes = { ...(cap.notes || {}) } as any;
    if ((notes.kind === "subscription" || notes.kind === "addon") && !notes.workspaceId) notes.workspaceId = req.workspaceId!;
    if (notes.workspaceId && notes.workspaceId !== req.workspaceId) {
      logger.warn({ orderId, caller: req.workspaceId }, "paypal capture: order belongs to another workspace; fulfilling it for its own workspace");
    }
    res.json(await fulfilPayPalCapture(cap, notes, orderId, PP_CURRENCY));
  } catch (e: any) {
    logger.warn({ err: e?.message }, "paypal capture route error");
    res.status(502).json({ error: "Could not capture PayPal payment" });
  }
});

// ---- Auto-renewing plans (PayPal Subscriptions) ----
// Monthly and yearly plans are bought as PayPal subscriptions: PayPal charges the
// buyer every month or year until they cancel. See subscriptions.ts.
const subSchema = z.object({
  planKey: z.string().min(1).max(40),
  interval: z.enum(["monthly", "annual"]).default("monthly"),
});
// Only the workspace owner buys, changes or cancels its plan.
function ownerOnly(req: Request, res: Response): boolean {
  if (req.memberRole === "OWNER") return true;
  res.status(403).json({ error: "Only the workspace owner can change its plan." });
  return false;
}
function sendBillingError(res: Response, e: any, fallback: string) {
  if (e instanceof AppError) return res.status(e.status).json({ error: e.message });
  logger.warn({ err: e?.message }, fallback);
  return res.status(502).json({ error: fallback });
}

billingRouter.post("/paypal/subscription", strictLimiter, validate(subSchema), async (req, res) => {
  if (!paymentsEnabled()) return res.status(503).json({ disabled: true, error: "Payments are temporarily disabled while we finish building SocioPost." });
  if (!paypalConfigured()) return res.status(503).json({ error: "PayPal is not configured" });
  if (!ownerOnly(req, res)) return;
  const b = req.body as z.infer<typeof subSchema>;
  try {
    const out = await startSubscription(req.workspaceId!, b.planKey, b.interval);
    res.json({ provider: "paypal", subscriptionId: out.id, firstChargeAt: out.firstChargeAt });
  } catch (e: any) {
    sendBillingError(res, e, "Couldn't start PayPal. Please try again.");
  }
});

// After the buyer approves in the PayPal window. The server reads the
// subscription from PayPal; the browser's word is never taken for it.
billingRouter.post("/paypal/subscription/confirm", strictLimiter, async (req, res) => {
  if (!paypalConfigured()) return res.status(503).json({ error: "PayPal is not configured" });
  const id = String((req.body as any)?.subscriptionId || "");
  if (!id || id.length > 64) return res.status(422).json({ error: "subscriptionId required" });
  try {
    res.json(await confirmSubscription(req.workspaceId!, id));
  } catch (e: any) {
    sendBillingError(res, e, "We couldn't check the subscription with PayPal just now.");
  }
});

// Settings → Plan & billing: the plan, when it renews or ends.
billingRouter.get("/subscription", async (req, res) => {
  res.json(await billingStatus(req.workspaceId!));
});

// Plan payments saved in SocioPost (first payment and every renewal).
billingRouter.get("/payments", async (req, res) => {
  res.json({ payments: await paymentHistory(req.workspaceId!) });
});

// Stops renewals. The plan keeps working until the end of what was paid.
billingRouter.post("/subscription/cancel", strictLimiter, async (req, res) => {
  if (!ownerOnly(req, res)) return;
  try {
    res.json({ ok: true, ...(await cancelAutoRenew(req.workspaceId!)) });
  } catch (e: any) {
    sendBillingError(res, e, "PayPal didn't take the cancellation just now. Please try again in a minute.");
  }
});

// ---- PayPal webhook (signature verified via PayPal's API over the raw body) ----
// Redundant with the capture grant above; both are idempotent via markWebhook.
export const paypalWebhook = [
  raw({ type: "application/json" }),
  async (req: Request, res: Response) => {
    if (!process.env.PAYPAL_WEBHOOK_ID) return res.status(503).send("PayPal webhook not configured");
    const rawBody = req.body.toString();
    const ok = await ppVerify(req.headers as Record<string, string | undefined>, rawBody).catch(() => false);
    if (!ok) return res.status(400).send("Bad signature");

    const event = JSON.parse(rawBody);
    // Only act when money is actually captured.
    if (event.event_type === "PAYMENT.CAPTURE.COMPLETED") {
      const resource = event.resource || {};
      const ref = resource.id || event.id;
      let notes: any = {};
      if (resource.custom_id) { try { notes = JSON.parse(resource.custom_id); } catch { /* ignore */ } }
      const amount = resource.amount?.value ? Math.round(parseFloat(resource.amount.value) * 100) : 0;
      const currency = resource.amount?.currency_code || PP_CURRENCY;
      const out = await fulfilOnce("paypal", `capture:${ref}`, () => grantFromNotes(notes, amount, ref, "paypal", currency));
      if (out.state === "duplicate") return res.json({ received: true, duplicate: true });
      // Non-2xx makes PayPal resend the event, so a failed grant gets another go.
      if (out.state === "failed") return res.status(500).json({ received: true, retry: true });
    }
    // Auto-renewing plans: renewals, failed payments, cancellations. These only
    // arrive if the events are ticked on the PayPal webhook (see DEPLOY.md).
    if (event.event_type === "PAYMENT.SALE.COMPLETED" || String(event.event_type || "").startsWith("BILLING.SUBSCRIPTION.")) {
      try {
        await handleSubscriptionEvent(event);
      } catch (e: any) {
        logger.error({ err: e?.message, type: event.event_type, id: event.id }, "paypal subscription event failed; PayPal will resend it");
        return res.status(500).json({ received: true, retry: true });
      }
    }
    // A 7-day refund that PayPal first reported as PENDING has gone through.
    // (Only arrives if PAYMENT.CAPTURE.REFUNDED is ticked on the PayPal webhook.)
    if (event.event_type === "PAYMENT.CAPTURE.REFUNDED" && event.resource?.status === "COMPLETED") {
      await markRefundCompleted(String(event.resource.id || "")).catch((e: any) => logger.warn({ err: e?.message }, "refund webhook update failed"));
    }
    res.json({ received: true });
  },
];
