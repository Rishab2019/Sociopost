import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma";
import { randomCode } from "../../lib/crypto";
import { adminGuard, authGuard } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { grant } from "../credits/credits.service";
import { AppError } from "../../middleware/error";
import { findDuplicateEmailGroups } from "./duplicates";
import { hashPassword } from "../../lib/auth";
import { passwordProblem } from "../../lib/passwordPolicy";
import { createAccount } from "../auth/account.service";
import { findUserByEmail } from "../auth/emailLookup";
import { logger } from "../../lib/logger";
import * as rzp from "../../lib/razorpay";
import * as userAnalytics from "./userAnalytics";
import { trafficBuckets, trafficPeriod } from "./userAnalyticsMath";
import { indexNowKey, lastIndexNow } from "../../lib/indexnow";

export const adminRouter = Router();
adminRouter.use(authGuard, adminGuard);

// ---- Business enquiries + waitlist (admin review) ----
adminRouter.get("/enquiries", async (_req, res) => {
  const items = await prisma.businessEnquiry.findMany({ orderBy: { createdAt: "desc" }, take: 500 });
  res.json(items);
});

adminRouter.post("/enquiries/:id/handled", async (req, res) => {
  const row = await prisma.businessEnquiry.update({ where: { id: req.params.id }, data: { handled: true } });
  res.json(row);
});

// ---- Support requests the chat assistant handed to a person ----
adminRouter.get("/support", async (_req, res) => {
  const items = await prisma.supportTicket.findMany({ orderBy: [{ handled: "asc" }, { createdAt: "desc" }], take: 500 });
  res.json(items);
});

adminRouter.post("/support/:id/handled", async (req, res) => {
  const handled = req.body?.handled !== false; // send { handled: false } to reopen
  const row = await prisma.supportTicket.update({ where: { id: req.params.id }, data: { handled } });
  res.json(row);
});

// ---- 7-day refunds customers asked for in the support chat ----
adminRouter.get("/refunds", async (_req, res) => {
  const rows = await prisma.refund.findMany({ orderBy: { createdAt: "desc" }, take: 500, include: { purchase: { select: { amount: true, createdAt: true, interval: true, providerRef: true } }, code: { select: { amount: true, paidAt: true, providerRef: true, code: true } } } });
  const ws = await prisma.workspace.findMany({ where: { id: { in: [...new Set(rows.map((r: any) => r.workspaceId).filter(Boolean))] as string[] } }, select: { id: true, name: true } });
  const wsName = new Map<string, string>(ws.map((w: { id: string; name: string }) => [w.id, w.name]));
  res.json(rows.map((r: any) => ({
    id: r.id,
    email: r.email,
    workspace: (r.workspaceId && wsName.get(r.workspaceId)) || "",
    kind: r.kind,
    planKey: r.planKey,
    interval: r.purchase?.interval || null,
    paid: r.purchase?.amount ?? r.code?.amount ?? null,
    paidAt: r.purchase?.createdAt ?? r.code?.paidAt ?? null,
    amount: r.amount,
    currency: r.currency,
    status: r.status,
    error: r.error,
    movedToFree: r.movedToFree,
    provider: r.provider,
    paypalCapture: r.purchase?.providerRef || r.code?.providerRef || null,
    lifetimeCode: r.code?.code || null,
    paypalRefund: r.providerRefundId,
    createdAt: r.createdAt,
  })));
});

// ---- Payments: plan and add-on payments plus lifetime deals sold on the site ----
// Shows which provider took each one (PayPal worldwide, Razorpay in India) and
// the currency it was charged in.
// ---- Razorpay test checkout (test keys only) ----
// Lets an admin try the real Razorpay window with Razorpay's test card or test
// UPI: a ₹1 order that grants nothing. Refused unless test keys are in, so it
// can never take real money.
adminRouter.post("/razorpay/test-order", async (_req, res) => {
  if (rzp.razorpayMode() !== "test") return res.status(409).json({ error: "This only works while Razorpay test keys are in Render." });
  try {
    const order = await rzp.createOrder({ amount: 100, currency: "INR", receipt: `admintest_${Date.now()}`, notes: { kind: "admin_test" } });
    res.json({ orderId: order.id, keyId: process.env.RAZORPAY_KEY_ID, amount: order.amount, currency: order.currency });
  } catch (e: any) {
    logger.warn({ err: e?.message }, "razorpay admin test order failed");
    res.status(502).json({ error: "Razorpay refused the test order. Check that RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Render are a matching test pair." });
  }
});
const rzpTestConfirm = z.object({ orderId: z.string().min(6).max(40), paymentId: z.string().min(6).max(40), signature: z.string().min(16).max(128) });
adminRouter.post("/razorpay/test-confirm", validate(rzpTestConfirm), async (req, res) => {
  if (rzp.razorpayMode() !== "test") return res.status(409).json({ error: "This only works while Razorpay test keys are in Render." });
  const b = req.body as z.infer<typeof rzpTestConfirm>;
  const signatureOk = rzp.verifyPaymentSignature(b.orderId, b.paymentId, b.signature, process.env.RAZORPAY_KEY_SECRET!);
  if (!signatureOk) return res.status(400).json({ ok: false, signatureOk, error: "The payment signature didn't match. The key secret in Render may not belong to this key id." });
  const c = await rzp.confirmOrderPayment(b.orderId, b.paymentId).catch(() => null);
  if (!c) return res.json({ ok: false, signatureOk, error: "Razorpay hasn't marked this test payment captured yet." });
  if (c.notes.kind !== "admin_test") return res.status(409).json({ error: "That isn't a test order." });
  res.json({ ok: true, signatureOk, paymentId: c.payment.id, amount: c.payment.amount, currency: c.payment.currency, method: (c.payment as any).method || null });
});

adminRouter.get("/payments", async (_req, res) => {
  const [purchases, codes, plans] = await Promise.all([
    prisma.purchase.findMany({ where: { provider: { in: ["paypal", "razorpay"] } }, orderBy: { createdAt: "desc" }, take: 300, include: { workspace: { select: { name: true } }, bundle: { select: { name: true } }, refund: { select: { status: true } } } }),
    prisma.appSumoCode.findMany({ where: { providerRef: { not: null } }, orderBy: { paidAt: "desc" }, take: 200, include: { ltdTier: { select: { name: true } }, refund: { select: { status: true } } } }),
    prisma.plan.findMany({ select: { key: true, name: true } }),
  ]);
  const planName = new Map<string, string>(plans.map((p: { key: string; name: string }) => [p.key, p.name]));
  const rows = [
    ...purchases.map((p: any) => ({
      id: p.id,
      when: p.createdAt,
      who: p.workspace?.name || "",
      item: p.kind === "subscription" ? `${planName.get(p.planKey || "") || p.planKey || "Plan"} (${p.interval === "annual" ? "yearly" : "monthly"})` : `${p.bundle?.name || "Add-on"} (add-on)`,
      provider: p.provider,
      amount: p.amount,
      currency: p.currency || "USD",
      reference: p.providerRef,
      status: p.refund && p.refund.status !== "failed" ? "refunded" : p.status,
    })),
    ...codes.map((c: any) => ({
      id: c.id,
      when: c.paidAt || c.createdAt,
      who: c.buyerEmail || "",
      item: `${c.ltdTier?.name || "Lifetime"} (lifetime)`,
      provider: c.provider || "",
      amount: c.amount || 0,
      currency: c.currency || "USD",
      reference: c.providerRef,
      status: c.refund && c.refund.status !== "failed" ? "refunded" : c.status,
    })),
  ].sort((a, b) => new Date(b.when).getTime() - new Date(a.when).getTime());
  res.json(rows.slice(0, 300));
});

adminRouter.get("/waitlist", async (_req, res) => {
  const items = await prisma.waitlist.findMany({ orderBy: { createdAt: "desc" }, take: 2000 });
  res.json(items);
});

// ---- AppSumo code generation ----
const genSchema = z.object({ tierKey: z.string(), count: z.number().int().min(1).max(1000).default(1) });

adminRouter.post("/codes/generate", validate(genSchema), async (req, res) => {
  const { tierKey, count } = req.body as z.infer<typeof genSchema>;
  const tier = await prisma.ltdTier.findUnique({ where: { key: tierKey } });
  if (!tier) throw new AppError(404, "Unknown LTD tier");
  const codes = Array.from({ length: count }, () => ({ code: randomCode(), ltdTierId: tier.id }));
  await prisma.appSumoCode.createMany({ data: codes, skipDuplicates: true });
  res.status(201).json({ created: codes.length, sample: codes.slice(0, 5).map((c) => c.code) });
});

adminRouter.get("/codes", async (req, res) => {
  const status = req.query.status as string | undefined;
  const codes = await prisma.appSumoCode.findMany({
    where: status ? { status } : {},
    include: { ltdTier: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
    take: 500,
  });
  res.json(codes);
});

adminRouter.post("/codes/:id/revoke", async (req, res) => {
  const updated = await prisma.appSumoCode.updateMany({ where: { id: req.params.id, status: "available" }, data: { status: "revoked" } });
  res.json({ revoked: updated.count });
});

// ---- Users ----
adminRouter.get("/users", async (_req, res) => {
  const users = await prisma.user.findMany({
    select: { id: true, email: true, name: true, role: true, emailVerified: true, googleId: true, createdAt: true, memberships: { select: { workspaceId: true, memberRole: true } } },
    orderBy: { createdAt: "desc" },
    take: 500,
  });
  res.json(users);
});

// ---- Test logins for reviewers (payment providers, app stores) ----
// A normal user account on the Free plan whose email counts as confirmed, so it
// signs in straight away with no emailed code. The admin types the password;
// it is stored only as a hash. Never an admin account.
const testLoginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.string().email("Enter a valid email address.").max(254)),
  name: z.string().trim().min(1).max(120).default("Reviewer"),
  password: z.string().max(500),
});
adminRouter.post("/test-logins", async (req, res) => {
  const parsed = testLoginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: parsed.error.issues[0]?.message || "Check the form and try again." });
  const { email, name, password } = parsed.data;
  const problem = passwordProblem(password, email);
  if (problem) return res.status(422).json({ error: problem, field: "password" });
  const admins = (process.env.ADMIN_EMAILS || process.env.ADMIN_EMAIL || "").toLowerCase().split(",").map((e) => e.trim()).filter(Boolean);
  if (admins.includes(email)) return res.status(422).json({ error: "That address is an admin address. Use another one for a test login.", field: "email" });
  const existing = await findUserByEmail(email);
  if (existing) {
    // Typing the password again fixes a test login whose password doesn't work,
    // or one first made through the normal sign-up (still waiting on its code).
    // Only for non-admin accounts on SocioPost's own domain or never confirmed,
    // so this can't take over a customer's account.
    const ownDomain = email.endsWith("@sociopostai.com");
    if (existing.role === "ADMIN" || !(ownDomain || !existing.emailVerified)) {
      return res.status(409).json({ error: "A customer account already uses this email. Pick another address for the test login.", field: "email" });
    }
    await prisma.user.update({ where: { id: existing.id }, data: { passwordHash: await hashPassword(password), emailVerified: true, sessionVersion: { increment: 1 } } });
    logger.info({ admin: req.userId, testUser: existing.id }, "admin reset a test login");
    return res.json({ ok: true, updated: true, email: existing.email, name: existing.name });
  }
  try {
    const user = await createAccount({ email, passwordHash: await hashPassword(password), name, workspaceName: `${name} test workspace`, emailVerified: true });
    logger.info({ admin: req.userId, testUser: user.id }, "admin made a test login");
    res.status(201).json({ ok: true, email: user.email, name: user.name });
  } catch (e: any) {
    if (e?.code === "P2002") return res.status(409).json({ error: "An account with this email already exists. Pick another address.", field: "email" });
    throw e;
  }
});

// Accounts whose emails differ only in capitals (made before sign-up matched emails
// ignoring case). Read-only: shows what each one holds so an admin can decide.
adminRouter.get("/duplicate-emails", async (_req, res) => {
  res.json(await findDuplicateEmailGroups());
});

// ---- Credit adjustments (append to the ledger) ----
const adjustSchema = z.object({
  workspaceId: z.string(),
  textIn: z.number().optional(),
  textOut: z.number().optional(),
  economyImages: z.number().optional(),
  advancedImages: z.number().optional(),
  units: z.number().optional(),
  reason: z.string().optional(),
});

adminRouter.post("/credits/adjust", validate(adjustSchema), async (req, res) => {
  const b = req.body as z.infer<typeof adjustSchema>;
  const updated = await grant(
    b.workspaceId,
    { textIn: b.textIn ? BigInt(b.textIn) : undefined, textOut: b.textOut ? BigInt(b.textOut) : undefined, economyImages: b.economyImages, advancedImages: b.advancedImages, units: b.units },
    "grant",
    `admin:${req.userId}`,
  );
  res.json({ ok: true, wallet: { textInRemaining: updated.textInRemaining.toString(), textOutRemaining: updated.textOutRemaining.toString(), economyImages: updated.economyImages, advancedImages: updated.advancedImages, unitsRemaining: updated.unitsRemaining } });
});

// ---- AI cost / usage overview ----
adminRouter.get("/usage", async (_req, res) => {
  const agg = await prisma.aIUsageLog.groupBy({ by: ["modelKey", "kind"], _sum: { inTokens: true, outTokens: true, images: true, providerCostUsd: true }, _count: true });
  res.json(agg);
});

// ---- Product analytics: visitors, clicks, signups (for the admin dashboard) ----
adminRouter.get("/analytics", async (req, res) => {
  // ?days=14, ?hours=24 (last 24 hours) or ?from=&to= (one day in the admin's time zone).
  const period = trafficPeriod(req.query);
  const { from: since, to: until, days } = period;
  const bucketSec = period.bucketMs / 1000;
  // Site admins are never tracked: leave out any rows from before that rule.
  const ex = await userAnalytics.adminExclusions();
  const notAdmin = userAnalytics.notAdminEvent(ex);
  const adminIds = ex.adminIds;
  const adminSessions = ex.adminSessions;
  const inPeriod = { gte: since, lt: until };

  const [
    pageviews,
    clicks,
    visitorsRow,
    signupsCount,
    recentSignups,
    totalUsers,
    topPages,
    topClicks,
    referrers,
    countries,
    bucketTraffic,
    bucketSignups,
  ] = await Promise.all([
    prisma.analyticsEvent.count({ where: { type: "pageview", createdAt: inPeriod, ...notAdmin } }),
    prisma.analyticsEvent.count({ where: { type: "click", createdAt: inPeriod, ...notAdmin } }),
    prisma.$queryRaw<{ n: number }[]>`SELECT COUNT(DISTINCT "sessionId")::int AS n FROM "AnalyticsEvent" WHERE "createdAt" >= ${since} AND "createdAt" < ${until} AND "sessionId" IS NOT NULL AND NOT ("sessionId" = ANY(${adminSessions}::text[])) AND ("userId" IS NULL OR NOT ("userId" = ANY(${adminIds}::text[])))`,
    prisma.user.count({ where: { createdAt: inPeriod, role: { not: "ADMIN" } } }),
    prisma.user.findMany({
      where: { createdAt: inPeriod, role: { not: "ADMIN" } },
      select: { id: true, email: true, name: true, role: true, createdAt: true },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.user.count({ where: { role: { not: "ADMIN" } } }),
    prisma.analyticsEvent.groupBy({ by: ["path"], where: { type: "pageview", createdAt: inPeriod, path: { not: null }, ...notAdmin }, _count: { _all: true }, orderBy: { _count: { path: "desc" } }, take: 10 }),
    prisma.analyticsEvent.groupBy({ by: ["label"], where: { type: "click", createdAt: inPeriod, label: { not: null }, ...notAdmin }, _count: { _all: true }, orderBy: { _count: { label: "desc" } }, take: 10 }),
    prisma.analyticsEvent.groupBy({ by: ["ref"], where: { type: "pageview", createdAt: inPeriod, ref: { not: null }, ...notAdmin }, _count: { _all: true }, orderBy: { _count: { ref: "desc" } }, take: 8 }),
    prisma.analyticsEvent.groupBy({ by: ["country"], where: { type: "pageview", createdAt: inPeriod, country: { not: null }, ...notAdmin }, _count: { _all: true }, orderBy: { _count: { country: "desc" } }, take: 10 }),
    // Chart buckets (hours or days) counted from the start of the period, so a day
    // in the admin's own time zone lines up with its hours.
    prisma.$queryRaw<{ b: number; pv: number; vis: number }[]>`SELECT FLOOR(EXTRACT(EPOCH FROM ("createdAt" - ${since}::timestamp)) / ${bucketSec})::int AS b, COUNT(*) FILTER (WHERE type = 'pageview')::int AS pv, COUNT(DISTINCT "sessionId")::int AS vis FROM "AnalyticsEvent" WHERE "createdAt" >= ${since} AND "createdAt" < ${until} AND ("sessionId" IS NULL OR NOT ("sessionId" = ANY(${adminSessions}::text[]))) AND ("userId" IS NULL OR NOT ("userId" = ANY(${adminIds}::text[]))) GROUP BY b ORDER BY b`,
    prisma.$queryRaw<{ b: number; n: number }[]>`SELECT FLOOR(EXTRACT(EPOCH FROM ("createdAt" - ${since}::timestamp)) / ${bucketSec})::int AS b, COUNT(*)::int AS n FROM "User" WHERE "createdAt" >= ${since} AND "createdAt" < ${until} AND role <> 'ADMIN' GROUP BY b ORDER BY b`,
  ]);

  const series = trafficBuckets(period);
  for (const r of bucketTraffic) {
    const row = series[Number(r.b)];
    if (row) { row.pageviews = Number(r.pv); row.visitors = Number(r.vis); }
  }
  for (const r of bucketSignups) {
    const row = series[Number(r.b)];
    if (row) row.signups = Number(r.n);
  }

  res.json({
    days,
    from: since,
    to: until,
    hourly: period.hourly,
    totals: {
      visitors: visitorsRow[0]?.n ?? 0,
      pageviews,
      clicks,
      signups: signupsCount,
      totalUsers,
    },
    series,
    topPages: topPages.map((p) => ({ path: p.path, count: p._count._all })),
    topClicks: topClicks.map((c) => ({ label: c.label, count: c._count._all })),
    referrers: referrers.map((r) => ({ ref: r.ref, count: r._count._all })),
    countries: countries.map((c) => ({ country: c.country, count: c._count._all })),
    recentSignups,
  });
});

// ---- News and Blog (sociopostai.com/news and /blog) ----
// The schedule writes and publishes posts by itself; here admins read them, edit
// them, take them down, or ask for a new one now.
adminRouter.get("/articles", async (_req, res) => {
  const content = await import("../content/content.service");
  const [rows, next] = await Promise.all([content.adminList(), content.upcoming().catch(() => null)]);
  res.json({
    articles: rows.map((r: any) => ({ ...r, path: content.sitePath(r) })),
    next,
    topics: content.topicsCatalog(),
    autowrite: content.autowriteEnabled(),
    aiReady: !!process.env.ANTHROPIC_API_KEY,
    indexNow: { ready: !!indexNowKey(process.env.INDEXNOW_KEY), last: lastIndexNow() },
  });
});

// Send every public page to Bing and the other IndexNow engines now.
adminRouter.post("/indexnow/send-all", async (_req, res) => {
  if (!indexNowKey(process.env.INDEXNOW_KEY)) return res.status(400).json({ error: "Add INDEXNOW_KEY in Render first." });
  const { sendAllPages } = await import("../content/indexnowSync");
  const r = await sendAllPages({ onlyIfChanged: false });
  if (!r.ok) return res.status(502).json({ error: r.error || "IndexNow didn't accept the pages.", ...r });
  res.json(r);
});

const articleEdit = z.object({
  title: z.string().trim().min(5).max(160).optional(),
  description: z.string().trim().min(20).max(300).optional(),
  body: z.string().trim().min(50).max(40000).optional(),
  slug: z.string().trim().min(3).max(90).optional(),
  status: z.enum(["published", "draft", "unpublished"]).optional(),
});
adminRouter.patch("/articles/:id", validate(articleEdit), async (req, res) => {
  const content = await import("../content/content.service");
  try {
    const row = await content.adminUpdate(req.params.id, req.body);
    res.json({ ...row, path: content.sitePath(row) });
  } catch (e: any) {
    throw new AppError(404, e?.message || "Article not found.");
  }
});

const articleCreate = z.object({
  kind: z.enum(["news", "blog"]),
  title: z.string().trim().min(5).max(160),
  description: z.string().trim().min(20).max(300),
  body: z.string().trim().min(50).max(40000),
  slug: z.string().trim().min(3).max(90).optional(),
  status: z.enum(["published", "draft"]).optional(),
});
adminRouter.post("/articles", validate(articleCreate), async (req, res) => {
  const content = await import("../content/content.service");
  const row = await content.adminCreate(req.body);
  res.json({ ...row, path: content.sitePath(row) });
});

// Write one now with AI. Saved as a draft unless publish is true.
const articleGenerate = z.object({
  kind: z.enum(["news", "blog"]),
  topicKey: z.string().trim().max(80).optional(),
  notes: z.string().trim().max(1500).optional(),
  publish: z.boolean().optional(),
});
adminRouter.post("/articles/generate", validate(articleGenerate), async (req, res) => {
  const content = await import("../content/content.service");
  try {
    const row = await content.generateArticle({ kind: req.body.kind, topicKey: req.body.topicKey || undefined, adminNotes: req.body.notes || undefined, status: req.body.publish ? "published" : "draft", source: "admin" });
    res.json({ ...row, path: content.sitePath(row) });
  } catch (e: any) {
    logger.warn({ err: String(e) }, "admin article generation failed");
    throw new AppError(422, e?.message || "Couldn't write the article.");
  }
});

// ---- What each signed-in person does (admins are never counted) ----
adminRouter.get("/analytics/funnel", async (req, res) => {
  const days = Math.min(365, Math.max(1, Number(req.query.days) || 30));
  res.json(await userAnalytics.funnel(days));
});

adminRouter.get("/analytics/engagement", async (_req, res) => {
  res.json(await userAnalytics.engagement());
});

adminRouter.get("/analytics/people", async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 120) : "";
  res.json(await userAnalytics.people(q || undefined));
});

adminRouter.get("/analytics/people/:id", async (req, res) => {
  const p = await userAnalytics.person(req.params.id);
  if (!p) return res.status(404).json({ error: "No such user (admins aren't tracked)." });
  res.json(p);
});
