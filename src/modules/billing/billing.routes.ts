import express, { Router, type Request, type Response } from "express";
const raw = express.raw;
import crypto from "node:crypto";
import { z } from "zod";
import { prisma } from "../../lib/prisma";
import { authGuard, workspaceGuard } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { strictLimiter } from "../../middleware/rateLimit";
import { logger } from "../../lib/logger";
import { applyAddon, applySubscription, markWebhook } from "./billing.service";
import { prisma as db } from "../../lib/prisma";
import { randomCode } from "../../lib/crypto";
import { sendEmail, sendReceipt } from "../../lib/email";
import { paypalConfigured, createOrder as ppCreateOrder, captureOrder as ppCapture, verifyWebhook as ppVerify } from "../../lib/paypal";

// Format a minor-unit amount (cents/paise) for a receipt, by currency.
function fmtMoney(minor: number, currency: string): string {
  const major = (minor || 0) / 100;
  const sym: Record<string, string> = { USD: "$", INR: "₹", EUR: "€", GBP: "£" };
  const s = sym[currency] || "";
  return `${s}${major.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}${s ? "" : " " + currency}`;
}
const todayLabel = () => new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

// Look up a workspace's owner email + name so a receipt can be addressed.
async function workspaceBuyer(workspaceId: string): Promise<{ email: string; name?: string } | null> {
  const m = await prisma.workspaceMember.findFirst({ where: { workspaceId }, orderBy: { memberRole: "asc" }, include: { user: { select: { email: true, name: true } } } });
  return m?.user ? { email: m.user.email, name: m.user.name ?? undefined } : null;
}

// Fulfil an early-bird LTD pre-order: mint a redeem code for the tier and email
// it to the buyer, who redeems it in-app after signing up. Idempotency is handled
// by markWebhook upstream, so this runs once per paid order.
async function fulfilPreorder(tierKey: string, email: string, amount = 0, ref = "") {
  const tier = await db.ltdTier.findUnique({ where: { key: tierKey } });
  if (!tier) return;
  const code = randomCode("PRE");
  await db.appSumoCode.create({ data: { code, ltdTierId: tier.id, status: "available" } });
  await sendReceipt(email, {
    itemName: `${tier.name} (lifetime)`,
    amountLabel: fmtMoney(amount || tier.oneTimePrice, RZP_CURRENCY),
    dateLabel: todayLabel(),
    reference: ref || `pre_${Date.now()}`,
    redeemCode: code,
    note: "Sign up (or log in) at the app, then go to Plans → Redeem and enter this code to unlock your lifetime plan.",
  });
}

// Grant entitlements from the notes carried on an order/capture. Provider-agnostic:
// used by the Razorpay webhook and by the PayPal capture + webhook. Must only ever
// be reached AFTER a server-confirmed payment. Idempotency is the caller's job
// (markWebhook), so this does the grant + receipt and nothing else.
async function grantFromNotes(notes: any, amount: number, ref: string, provider: string, currency: string) {
  if (notes?.kind === "subscription") {
    await applySubscription(notes.workspaceId, notes.key, ref, amount, provider);
    const buyer = await workspaceBuyer(notes.workspaceId);
    const plan = await prisma.plan.findUnique({ where: { key: notes.key } });
    if (buyer && plan) {
      await sendReceipt(buyer.email, {
        name: buyer.name,
        itemName: `${plan.name} plan`,
        amountLabel: fmtMoney(amount, currency),
        dateLabel: todayLabel(),
        reference: ref,
      }).catch(() => {});
    }
  } else if (notes?.kind === "addon") {
    await applyAddon(notes.workspaceId, notes.key, ref, provider);
  } else if (notes?.kind === "preorder") {
    await fulfilPreorder(notes.tier, notes.email, amount, ref);
  } else {
    logger.warn({ ref, provider }, "webhook/capture: no actionable notes");
  }
}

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
    const dedupeId = order?.id || payment?.id || crypto.randomUUID();
    if (!(await markWebhook("razorpay", `${event.event}:${dedupeId}`))) return res.json({ received: true, duplicate: true });

    // Only act on a confirmed payment. Notes are set on the order at creation.
    if (event.event === "order.paid" || event.event === "payment.captured") {
      const notes = order?.notes || payment?.notes || {};
      const amount = order?.amount ?? payment?.amount ?? 0;
      const ref = order?.id || payment?.id;
      await grantFromNotes(notes, amount, ref, "razorpay", RZP_CURRENCY);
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
    if (!cap.ok) return res.status(402).json({ error: "Payment not completed", status: cap.status });
    // Bind the grant to THIS workspace — ignore any workspaceId that might differ
    // from the authenticated caller for subscription/addon notes.
    const notes = { ...(cap.notes || {}) } as any;
    if (notes.kind === "subscription" || notes.kind === "addon") notes.workspaceId = req.workspaceId!;
    const ref = cap.captureId || orderId;
    if (await markWebhook("paypal", `capture:${ref}`)) {
      await grantFromNotes(notes, cap.amountMinor ?? 0, ref, "paypal", cap.currency || PP_CURRENCY);
    }
    res.json({ ok: true, status: cap.status, reference: ref });
  } catch (e: any) {
    logger.warn({ err: e?.message }, "paypal capture route error");
    res.status(502).json({ error: "Could not capture PayPal payment" });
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
      if (!(await markWebhook("paypal", `capture:${ref}`))) return res.json({ received: true, duplicate: true });
      let notes: any = {};
      if (resource.custom_id) { try { notes = JSON.parse(resource.custom_id); } catch { /* ignore */ } }
      const amount = resource.amount?.value ? Math.round(parseFloat(resource.amount.value) * 100) : 0;
      const currency = resource.amount?.currency_code || PP_CURRENCY;
      await grantFromNotes(notes, amount, ref, "paypal", currency);
    }
    res.json({ received: true });
  },
];
