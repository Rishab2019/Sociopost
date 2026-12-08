import express, { Router, type Request, type Response } from "express";
const raw = express.raw;
import crypto from "node:crypto";
import { z } from "zod";
import { prisma } from "../../lib/prisma";
import { authGuard, workspaceGuard } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { logger } from "../../lib/logger";
import { applyAddon, applySubscription, markWebhook } from "./billing.service";
import { prisma as db } from "../../lib/prisma";
import { randomCode } from "../../lib/crypto";
import { sendEmail } from "../../lib/email";

// Fulfil an early-bird LTD pre-order: mint a redeem code for the tier and email
// it to the buyer, who redeems it in-app after signing up. Idempotency is handled
// by markWebhook upstream, so this runs once per paid order.
async function fulfilPreorder(tierKey: string, email: string) {
  const tier = await db.ltdTier.findUnique({ where: { key: tierKey } });
  if (!tier) return;
  const code = randomCode("PRE");
  await db.appSumoCode.create({ data: { code, ltdTierId: tier.id, status: "available" } });
  await sendEmail(
    email,
    `Your SocioPost ${tier.name} lifetime code`,
    `Thanks for backing SocioPost! Redeem this code in the app to unlock your ${tier.name} lifetime plan:\n\n${code}\n\nSign up at the app, then go to Plans → Redeem.`,
  );
}

// Razorpay is the sole payment provider. Checkout creates an Order; the browser
// completes payment with Razorpay Checkout; entitlements are granted ONLY by the
// signed webhook below — never from a frontend "success".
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

billingRouter.post("/checkout", validate(checkoutSchema), async (req, res) => {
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
      if (notes.kind === "subscription") await applySubscription(notes.workspaceId, notes.key, ref, amount, "razorpay");
      else if (notes.kind === "addon") await applyAddon(notes.workspaceId, notes.key, ref, "razorpay");
      else if (notes.kind === "preorder") await fulfilPreorder(notes.tier, notes.email);
      else logger.warn({ event: event.event, ref }, "razorpay webhook: no actionable notes");
    }
    res.json({ received: true });
  },
];
