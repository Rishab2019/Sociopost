import express, { Router, type Request, type Response } from "express";
const raw = express.raw;
import crypto from "node:crypto";
import { z } from "zod";
import { prisma } from "../../lib/prisma";
import { authGuard, workspaceGuard } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { logger } from "../../lib/logger";
import { applyAddon, applySubscription, markWebhook } from "./billing.service";

// ---- Checkout (authenticated) ----
export const billingRouter = Router();
billingRouter.use(authGuard, workspaceGuard);

const checkoutSchema = z.object({
  kind: z.enum(["subscription", "addon"]),
  planKey: z.string().optional(),
  bundleKey: z.string().optional(),
  interval: z.enum(["monthly", "annual"]).default("monthly"),
});

// Creates a Stripe Checkout Session when configured; otherwise returns a simulated
// URL so the flow is demonstrable without keys. Entitlements are NEVER granted here —
// only the signed webhook grants them.
billingRouter.post("/checkout", validate(checkoutSchema), async (req, res) => {
  const b = req.body as z.infer<typeof checkoutSchema>;
  const key = b.kind === "subscription" ? b.planKey : b.bundleKey;
  if (!key) return res.status(422).json({ error: "planKey or bundleKey required" });

  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (!stripeKey) {
    return res.json({ simulated: true, checkoutUrl: `${process.env.APP_URL || "http://localhost:4000"}/?checkout=simulated&kind=${b.kind}&key=${key}`, note: "STRIPE_SECRET_KEY not set — entitlement is granted only by the webhook in production." });
  }

  const { default: Stripe } = await import("stripe");
  const stripe = new Stripe(stripeKey);
  const session = await stripe.checkout.sessions.create({
    mode: b.kind === "subscription" ? "subscription" : "payment",
    success_url: `${process.env.APP_URL}/?checkout=success`,
    cancel_url: `${process.env.APP_URL}/?checkout=cancel`,
    line_items: [{ price: process.env[`STRIPE_PRICE_${key.toUpperCase()}`] || "", quantity: 1 }],
    metadata: { workspaceId: req.workspaceId!, kind: b.kind, key },
  });
  res.json({ checkoutUrl: session.url });
});

// ---- Stripe webhook (raw body + signature verification) ----
export const stripeWebhook = [
  raw({ type: "application/json" }),
  async (req: Request, res: Response) => {
    const sig = req.headers["stripe-signature"] as string;
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!secret) return res.status(503).send("Stripe webhook not configured");
    try {
      const { default: Stripe } = await import("stripe");
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "");
      const event = stripe.webhooks.constructEvent(req.body, sig, secret); // verifies signature
      if (!(await markWebhook("stripe", event.id))) return res.json({ received: true, duplicate: true });

      if (event.type === "checkout.session.completed") {
        const s = event.data.object as any;
        const { workspaceId, kind, key } = s.metadata || {};
        if (kind === "subscription") await applySubscription(workspaceId, key, s.id, s.amount_total ?? 0, "stripe");
        else if (kind === "addon") await applyAddon(workspaceId, key, s.id, "stripe");
      }
      res.json({ received: true });
    } catch (e: any) {
      logger.warn({ err: e?.message }, "stripe webhook rejected");
      res.status(400).send(`Webhook error: ${e?.message}`);
    }
  },
];

// ---- Razorpay webhook (HMAC-SHA256 over the raw body) ----
export const razorpayWebhook = [
  raw({ type: "application/json" }),
  async (req: Request, res: Response) => {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!secret) return res.status(503).send("Razorpay webhook not configured");
    const sig = req.headers["x-razorpay-signature"] as string;
    const expected = crypto.createHmac("sha256", secret).update(req.body).digest("hex");
    if (expected !== sig) return res.status(400).send("Bad signature");
    const event = JSON.parse(req.body.toString());
    if (!(await markWebhook("razorpay", event.payload?.payment?.entity?.id || crypto.randomUUID()))) return res.json({ received: true, duplicate: true });
    const notes = event.payload?.payment?.entity?.notes || {};
    if (notes.kind === "subscription") await applySubscription(notes.workspaceId, notes.key, event.payload.payment.entity.id, event.payload.payment.entity.amount, "razorpay");
    else if (notes.kind === "addon") await applyAddon(notes.workspaceId, notes.key, event.payload.payment.entity.id, "razorpay");
    res.json({ received: true });
  },
];
