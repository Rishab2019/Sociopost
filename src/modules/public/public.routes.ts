import express, { Router } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma";
import { validate } from "../../middleware/validate";
import { strictLimiter, honeypot } from "../../middleware/rateLimit";
import { logger } from "../../lib/logger";
import { sendEmail } from "../../lib/email";
import { paypalConfigured, createOrder as ppCreateOrder, captureOrder as ppCapture } from "../../lib/paypal";
import { captureFailure, fulfilPayPalCapture } from "../billing/fulfil";
import * as rzp from "../../lib/razorpay";
import { fulfilRazorpay } from "../billing/razorpayFlow";

// Public, unauthenticated endpoints for the pre-launch landing page:
// waitlist capture and lifetime-deal checkout (Razorpay in India, PayPal elsewhere). No login
// required, so these are deliberately narrow and rate-limited upstream.
export const publicRouter = Router();

const waitlistSchema = z.object({
  email: z.string().email(),
  name: z.string().max(120).optional(),
  source: z.string().max(120).optional(),
  interest: z.string().max(60).optional(),
});

// Join the waitlist (idempotent on email).
publicRouter.post("/waitlist", strictLimiter, honeypot(), validate(waitlistSchema), async (req, res) => {
  const b = req.body as z.infer<typeof waitlistSchema>;
  const row = await prisma.waitlist.upsert({
    where: { email: b.email.toLowerCase() },
    update: { name: b.name, source: b.source, interest: b.interest },
    create: { email: b.email.toLowerCase(), name: b.name, source: b.source, interest: b.interest },
  });
  logger.info({ email: row.email, interest: row.interest }, "waitlist signup");
  res.status(201).json({ ok: true });
});

const preorderSchema = z.object({
  email: z.string().email(),
  tier: z.string(), // LtdTier.key
});

// Lifetime deal through Razorpay (buyers in India, priced in rupees). Creates a
// Razorpay order; the code is minted only once the payment is confirmed (the
// checkout callback below or the webhook). Nothing is created here.
publicRouter.post("/preorder", strictLimiter, honeypot(), validate(preorderSchema), async (req, res) => {
  // Payments kill-switch (same as billing). Off unless PAYMENTS_ENABLED="true".
  if (process.env.PAYMENTS_ENABLED !== "true") {
    // Still capture the lead so the "working on this" visitor isn't lost.
    const parsed = preorderSchema.safeParse(req.body);
    if (parsed.success) {
      await prisma.waitlist.upsert({
        where: { email: parsed.data.email.toLowerCase() },
        update: { interest: parsed.data.tier },
        create: { email: parsed.data.email.toLowerCase(), interest: parsed.data.tier, source: "preorder-disabled" },
      });
    }
    return res.status(503).json({ disabled: true, message: "Pre-orders aren't open yet — we're still building. You're on the list and we'll email you when they open." });
  }
  // Anyone can reach this page signed out, so lifetime deals use Razorpay only with live keys.
  if (!rzp.razorpayLive()) return res.status(503).json({ error: "Paying in rupees isn't available right now. Please pay with PayPal." });
  const b = req.body as z.infer<typeof preorderSchema>;
  const tier = await prisma.ltdTier.findUnique({ where: { key: b.tier } });
  if (!tier || !tier.active) return res.status(404).json({ error: "Unknown tier" });

  // Also drop them on the waitlist so you capture the lead even if they bail at pay.
  await prisma.waitlist.upsert({
    where: { email: b.email.toLowerCase() },
    update: { interest: tier.key },
    create: { email: b.email.toLowerCase(), interest: tier.key, source: "preorder" },
  });

  const notes = { kind: "preorder", tier: tier.key, email: b.email.toLowerCase() };
  const { amount, currency } = rzp.chargeAmount(tier.oneTimePrice);
  try {
    const order = await rzp.createOrder({ amount, currency, receipt: `pre_${tier.key}_${Date.now()}`, notes });
    res.json({ provider: "razorpay", orderId: order.id, keyId: process.env.RAZORPAY_KEY_ID, amount: order.amount, currency: order.currency, name: `${tier.name} (Lifetime)` });
  } catch {
    res.status(502).json({ error: "Could not start checkout" });
  }
});

// After a lifetime buyer pays in the Razorpay window: check the signature, read
// the payment from Razorpay, then mint + email the code (the webhook does the
// same as a backup; both are keyed on the order id). The code is returned so the
// buyer sees it on screen.
const rzpConfirmSchema = z.object({
  orderId: z.string().min(6).max(40),
  paymentId: z.string().min(6).max(40),
  signature: z.string().min(16).max(128),
});
publicRouter.post("/razorpay/confirm", strictLimiter, validate(rzpConfirmSchema), async (req, res) => {
  if (!rzp.razorpayLive()) return res.status(503).json({ error: "Razorpay is not configured" });
  const b = req.body as z.infer<typeof rzpConfirmSchema>;
  if (!rzp.verifyPaymentSignature(b.orderId, b.paymentId, b.signature, process.env.RAZORPAY_KEY_SECRET!)) return res.status(400).json({ error: "We couldn't check that payment." });
  const c = await rzp.confirmOrderPayment(b.orderId, b.paymentId).catch(() => null);
  if (!c) return res.status(202).json({ ok: false, pending: true, error: "Razorpay is still confirming this payment. Your lifetime code is emailed as soon as it does." });
  // Only lifetime deals are fulfilled from this unauthenticated route.
  if (c.notes.kind !== "preorder") return res.json({ ok: true, reference: c.payment.id });
  const out = await fulfilRazorpay(c);
  let redeemCode = out.result?.redeemCode;
  if (out.state === "duplicate") {
    // The webhook got there first: show the code it minted.
    const row = await prisma.appSumoCode.findFirst({ where: { provider: "razorpay", providerRef: c.payment.id }, select: { code: true } });
    redeemCode = row?.code;
  }
  res.json({ ok: true, reference: c.payment.id, redeemCode, delayed: out.state === "failed" });
});

const PP_CURRENCY = process.env.PAYPAL_CURRENCY || "USD";

// Early-bird LTD pre-order via PayPal (global buyers). Creates a PayPal order;
// fulfilment (mint redeem code + email) happens on the signed PayPal webhook,
// keyed by the capture id. No code is created here — payment must clear first.
publicRouter.post("/paypal/preorder", strictLimiter, honeypot(), validate(preorderSchema), async (req, res) => {
  if (process.env.PAYMENTS_ENABLED !== "true") {
    const parsed = preorderSchema.safeParse(req.body);
    if (parsed.success) {
      await prisma.waitlist.upsert({
        where: { email: parsed.data.email.toLowerCase() },
        update: { interest: parsed.data.tier },
        create: { email: parsed.data.email.toLowerCase(), interest: parsed.data.tier, source: "preorder-disabled" },
      });
    }
    return res.status(503).json({ disabled: true, message: "Pre-orders aren't open yet — you're on the list and we'll email you when they open." });
  }
  if (!paypalConfigured()) return res.status(503).json({ error: "PayPal is not configured" });
  const b = req.body as z.infer<typeof preorderSchema>;
  const tier = await prisma.ltdTier.findUnique({ where: { key: b.tier } });
  if (!tier || !tier.active) return res.status(404).json({ error: "Unknown tier" });
  await prisma.waitlist.upsert({
    where: { email: b.email.toLowerCase() },
    update: { interest: tier.key },
    create: { email: b.email.toLowerCase(), interest: tier.key, source: "preorder" },
  });
  try {
    const order = await ppCreateOrder({
      amountMinor: tier.oneTimePrice,
      currency: PP_CURRENCY,
      description: `SocioPost — ${tier.name} (Lifetime)`,
      notes: { kind: "preorder", tier: tier.key, email: b.email.toLowerCase() },
    });
    res.json({ provider: "paypal", orderId: order.id, amount: tier.oneTimePrice, currency: PP_CURRENCY, name: `${tier.name} (Lifetime)` });
  } catch (e: any) {
    res.status(502).json({ error: e?.message || "Could not start PayPal checkout" });
  }
});

// Capture the PayPal pre-order after approval. Server confirms the capture, then
// mints + emails the redeem code right away (the webhook does the same as a
// backup; both are idempotent on the capture id). The code is also returned so
// the buyer sees it on screen.
publicRouter.post("/paypal/capture", strictLimiter, async (req, res) => {
  if (process.env.PAYMENTS_ENABLED !== "true") return res.status(503).json({ error: "Payments disabled" });
  if (!paypalConfigured()) return res.status(503).json({ error: "PayPal is not configured" });
  const orderId = String((req.body as any)?.orderId || "");
  if (!orderId) return res.status(422).json({ error: "orderId required" });
  try {
    const cap = await ppCapture(orderId);
    if (!cap.ok) {
      const f = captureFailure(cap, "PayPal is still clearing this payment. Your lifetime code is emailed as soon as it clears.");
      return res.status(f.code).json(f.body);
    }
    // Only lifetime pre-orders are fulfilled from this unauthenticated route;
    // plan and add-on orders are captured through the signed-in billing route.
    if ((cap.notes as any)?.kind !== "preorder") return res.json({ ok: true, status: cap.status, reference: cap.captureId || orderId });
    res.json(await fulfilPayPalCapture(cap, cap.notes, orderId, PP_CURRENCY));
  } catch (e: any) {
    logger.warn({ err: e?.message }, "paypal preorder capture error");
    res.status(502).json({ error: "Could not capture PayPal payment" });
  }
});

const enquirySchema = z.object({
  email: z.string().email(),
  name: z.string().max(120).optional(),
  company: z.string().max(160).optional(),
  seats: z.string().max(60).optional(),
  message: z.string().max(2000).optional(),
  source: z.string().max(120).optional(),
});

// Business ("Contact us") enquiry — stored and emailed to the admin inbox.
publicRouter.post("/enquiry", strictLimiter, honeypot(), validate(enquirySchema), async (req, res) => {
  const b = req.body as z.infer<typeof enquirySchema>;
  const row = await prisma.businessEnquiry.create({
    data: { email: b.email.toLowerCase(), name: b.name, company: b.company, seats: b.seats, message: b.message, source: b.source || "landing" },
  });
  const admin = process.env.ADMIN_EMAIL || "admin@sociopostai.com";
  try {
    await sendEmail(
      admin,
      `New SocioPost business enquiry — ${b.company || b.email}`,
      `A business enquiry came in:\n\nName: ${b.name || "-"}\nEmail: ${b.email}\nCompany: ${b.company || "-"}\nSeats/size: ${b.seats || "-"}\n\nMessage:\n${b.message || "-"}\n\nEnquiry ID: ${row.id}`,
    );
  } catch (e) {
    logger.warn({ id: row.id }, "enquiry admin email failed (stored anyway)");
  }
  logger.info({ id: row.id, email: row.email }, "business enquiry");
  res.status(201).json({ ok: true });
});

// Public runtime flags for the landing/app UI (e.g. whether to show buy buttons).
publicRouter.get("/config", (_req, res) => {
  res.json({
    paymentsEnabled: process.env.PAYMENTS_ENABLED === "true",
    // Shown only once every Razorpay key is set, so nobody meets a broken button.
    razorpayEnabled: rzp.razorpayLive(),
    razorpayCurrency: rzp.razorpayCurrency(),
    // PAYPAL_CLIENT_ID is the publishable client id — safe to send to the browser.
    paypalClientId: process.env.PAYPAL_CLIENT_ID || null,
    paypalCurrency: PP_CURRENCY,
    paypalEnv: (process.env.PAYPAL_ENV || "live").toLowerCase(),
  });
});

// Public list of LTD tiers for the landing-page pricing section.
publicRouter.get("/ltds", async (_req, res) => {
  const tiers = await prisma.ltdTier.findMany({ where: { active: true }, orderBy: { displayOrder: "asc" } });
  res.json(
    tiers.map((t) => ({
      key: t.key,
      name: t.name,
      price: t.oneTimePrice,
      priceInr: rzp.inrPrice(t.oneTimePrice),
      maxAccounts: t.maxAccounts,
      maxUsers: t.maxUsers,
      adaptivePosts: t.adaptivePosts,
      storedMedia: t.storedMedia,
    })),
  );
});
