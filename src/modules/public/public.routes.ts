import express, { Router } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma";
import { validate } from "../../middleware/validate";
import { strictLimiter, honeypot } from "../../middleware/rateLimit";
import { logger } from "../../lib/logger";
import { sendEmail } from "../../lib/email";
import { paypalConfigured, createOrder as ppCreateOrder, captureOrder as ppCapture } from "../../lib/paypal";
import { captureFailure, fulfilPayPalCapture } from "../billing/fulfil";

// Public, unauthenticated endpoints for the pre-launch landing page:
// waitlist capture and an early-bird LTD pre-order via Razorpay. No login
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

const RZP_CURRENCY = process.env.RAZORPAY_CURRENCY || "USD";

const preorderSchema = z.object({
  email: z.string().email(),
  tier: z.string(), // LtdTier.key
});

// Early-bird LTD pre-order. Creates a Razorpay Order; the webhook fulfils it by
// minting a redeem code and emailing it (see billing.routes preorder branch).
// No entitlement/code is created here — payment must be confirmed first.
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
  const b = req.body as z.infer<typeof preorderSchema>;
  const tier = await prisma.ltdTier.findUnique({ where: { key: b.tier } });
  if (!tier || !tier.active) return res.status(404).json({ error: "Unknown tier" });

  // Also drop them on the waitlist so you capture the lead even if they bail at pay.
  await prisma.waitlist.upsert({
    where: { email: b.email.toLowerCase() },
    update: { interest: tier.key },
    create: { email: b.email.toLowerCase(), interest: tier.key, source: "preorder" },
  });

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const notes = { kind: "preorder", tier: tier.key, email: b.email.toLowerCase() };

  if (!keyId || !keySecret) {
    return res.json({ simulated: true, amount: tier.oneTimePrice, currency: RZP_CURRENCY, name: `${tier.name} (Lifetime)`, note: "Razorpay keys not set — fulfilment happens via webhook in production." });
  }

  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const resp = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
    body: JSON.stringify({ amount: tier.oneTimePrice, currency: RZP_CURRENCY, receipt: `pre_${tier.key}_${Date.now()}`, notes }),
  });
  if (!resp.ok) {
    logger.warn({ status: resp.status, text: await resp.text() }, "preorder order create failed");
    return res.status(502).json({ error: "Could not start checkout" });
  }
  const order = (await resp.json()) as { id: string; amount: number; currency: string };
  res.json({ provider: "razorpay", orderId: order.id, keyId, amount: order.amount, currency: order.currency, name: `${tier.name} (Lifetime)` });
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
    razorpayEnabled: !!process.env.RAZORPAY_KEY_ID,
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
      maxAccounts: t.maxAccounts,
      maxUsers: t.maxUsers,
      adaptivePosts: t.adaptivePosts,
      storedMedia: t.storedMedia,
    })),
  );
});
