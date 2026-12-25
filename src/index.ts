import express from "express";
import "express-async-errors"; // make Express 4 forward async route errors to errorHandler instead of crashing the process
import cors from "cors";
import helmet from "helmet";
import path from "node:path";
import { readFile } from "node:fs/promises";
import { env, checkProductionSecrets } from "./config/env";
import { duplicateEmailKeys } from "./modules/admin/duplicates";
import { logger } from "./lib/logger";
import { indexNowKey } from "./lib/indexnow";
import { sendAllPagesOnStartup } from "./modules/content/indexnowSync";
import { siteOrigin, robotsTxt, sitemapXml, normalizeVerificationCode, injectVerificationTag, PUBLIC_PAGES } from "./lib/seo";
import { getPublished, isKind, listPublished, runContentSchedule, seedArticles, siteInfo, sitemapArticles } from "./modules/content/content.service";
import { renderArticlePage, renderFeed, renderIndexPage, renderNotFound } from "./modules/content/pages";
import { LEGAL_PAGES, legalDetails, renderLegal } from "./lib/legal";
import { apiLimiter } from "./middleware/rateLimit";
import { errorHandler, notFound } from "./middleware/error";
import { authRouter } from "./modules/auth/auth.routes";
import { googleAuthRouter } from "./modules/auth/google.routes";
import { accountsRouter } from "./modules/accounts/accounts.routes";
import { postsRouter } from "./modules/posts/posts.routes";
import { aiRouter } from "./modules/ai/ai.routes";
import { appsumoRouter } from "./modules/appsumo/appsumo.routes";
import { plansRouter } from "./modules/plans/plans.routes";
import { adminRouter } from "./modules/admin/admin.routes";
import { oauthRouter } from "./modules/oauth/oauth.routes";
import { mediaRouter } from "./modules/media/media.routes";
import { publicRouter } from "./modules/public/public.routes";
import { supportRouter } from "./modules/support/support.routes";
import { automationsRouter } from "./modules/automations/automations.routes";
import { analyticsRouter } from "./modules/analytics/analytics.routes";
import { trackRouter } from "./modules/analytics/track.routes";
import { brandRouter } from "./modules/brand/brand.routes";
import { billingRouter, razorpayWebhook, paypalWebhook } from "./modules/billing/billing.routes";

// Make Prisma BigInt fields JSON-serializable (token allowances are BigInt).
(BigInt.prototype as any).toJSON = function () {
  return this.toString();
};

// Never run in production on the public development secrets.
checkProductionSecrets({ error: (m) => logger.error(m) });

const app = express();
// Render (and most hosts) sit behind a reverse proxy that sets X-Forwarded-For.
// Trust it so express-rate-limit can read the real client IP instead of throwing.
app.set("trust proxy", 1);
// Allow the Razorpay Checkout script/frame on the served web app; everything else
// stays same-origin. API-only deployments are unaffected.
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        ...helmet.contentSecurityPolicy.getDefaultDirectives(),
        // 'unsafe-inline' is needed for the served pages' inline event handlers
        // and the landing page's inline script/styles; plus Razorpay + Google Fonts.
        "script-src": ["'self'", "'unsafe-inline'", "https://checkout.razorpay.com", "https://*.paypal.com", "https://*.paypalobjects.com", "https://*.venmo.com", "https://pay.google.com"],
        // Allow inline event handlers (onclick=...) used throughout the SPA.
        // Without this, helmet's default script-src-attr 'none' blocks every button.
        "script-src-attr": ["'unsafe-inline'"],
        "style-src": ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://*.paypal.com", "https://*.paypalobjects.com"],
        "font-src": ["'self'", "https://fonts.gstatic.com"],
        // PayPal's recommended list (developer.paypal.com/sdk/js/csp) plus Razorpay and Google Pay.
        "frame-src": ["'self'", "https://api.razorpay.com", "https://checkout.razorpay.com", "https://*.paypal.com", "https://*.paypalobjects.com", "https://*.venmo.com", "https://pay.google.com"],
        "connect-src": ["'self'", "https://*.razorpay.com", "https://lumberjack.razorpay.com", "https://*.paypal.com", "https://*.paypalobjects.com", "https://*.venmo.com", "https://api-m.paypal.com", "https://api-m.sandbox.paypal.com", "https://pay.google.com", "https://google.com"],
        "img-src": ["'self'", "data:", "blob:", "https:"],
      },
    },
    // Helmet's default (same-origin) cuts the link between our page and the
    // PayPal / Google Pay popup, which can stop an approved payment from reaching
    // the page. PayPal recommends same-origin-allow-popups.
    crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
  }),
);
app.use(cors({ origin: env.corsOrigins, credentials: true }));

// Payment webhooks need the RAW body for signature verification — mount before json().
app.post("/api/billing/webhook/razorpay", ...razorpayWebhook);
app.post("/api/billing/webhook/paypal", ...paypalWebhook);

app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => res.json({ ok: true, service: "sociopost", env: env.nodeEnv }));

// Public analytics collection — own lenient limiter, mounted before the global one.
app.use("/api/track", trackRouter);

app.use("/api", apiLimiter);
app.use("/api/auth/google", googleAuthRouter);
app.use("/api/auth", authRouter);
app.use("/api/oauth", oauthRouter);
app.use("/api/accounts", accountsRouter);
app.use("/api/posts", postsRouter);
app.use("/api/ai", aiRouter);
app.use("/api/brand", brandRouter);
app.use("/api/media", mediaRouter);
app.use("/api/automations", automationsRouter);
app.use("/api/analytics", analyticsRouter);
app.use("/api/appsumo", appsumoRouter);
app.use("/api/plans", plansRouter);
app.use("/api/billing", billingRouter);
app.use("/api/public", publicRouter);
app.use("/api/support", supportRouter);
app.use("/api/admin", adminRouter);

// Serve the static web client (the prototype UI / landing).
// Marketing landing page at "/", the signed-in app at "/app". Shared static
// assets (css/js) are served from the same web/ folder.
const webDir = path.join(__dirname, "..", "web");
// Always revalidate the HTML shell so a new deploy is picked up immediately
// (no stale cached page serving an old app.js).
const HTML_NO_CACHE = "no-cache, no-store, must-revalidate";
// Search engines: robots.txt, sitemap.xml, and the Google Search Console
// ownership tag (set GOOGLE_SITE_VERIFICATION to the code Search Console gives).
const origin = siteOrigin(process.env.APP_URL);
const googleVerification = normalizeVerificationCode(process.env.GOOGLE_SITE_VERIFICATION);
if (process.env.GOOGLE_SITE_VERIFICATION && !googleVerification) {
  logger.warn("GOOGLE_SITE_VERIFICATION is set but not a valid code; the verification tag is not added");
}
app.get("/robots.txt", (_req, res) => { res.type("text/plain").send(robotsTxt(origin)); });
// IndexNow (Bing and others): the key file proves the site owns INDEXNOW_KEY.
const indexNow = indexNowKey(process.env.INDEXNOW_KEY);
if (process.env.INDEXNOW_KEY && !indexNow) logger.warn("INDEXNOW_KEY is set but not a valid key (8-128 letters, digits or dashes); IndexNow is off");
if (indexNow) app.get(`/${indexNow}.txt`, (_req, res) => { res.type("text/plain").send(indexNow); });
app.get("/sitemap.xml", async (_req, res) => {
  // The fixed pages plus every published News and Blog post, newest first.
  let articles: { path: string; lastmod: Date }[] = [];
  try { articles = await sitemapArticles(); } catch (err) { logger.warn({ err: String(err) }, "sitemap articles failed"); }
  const newest = (prefix: string) => articles.find((a) => a.path.startsWith(prefix + "/"))?.lastmod;
  const pages = [
    ...PUBLIC_PAGES.map((p) => (p.path === "/news" || p.path === "/blog" ? { ...p, lastmod: newest(p.path) } : p)),
    ...articles.map((a) => ({ path: a.path, changefreq: "monthly", priority: "0.6", lastmod: a.lastmod })),
  ];
  res.type("application/xml").send(sitemapXml(origin, pages));
});

// News and Blog: rendered on the server so search engines and link previews see
// the whole article. Short public caching; edits in Admin show within minutes.
const PAGE_CACHE = "public, max-age=300";
for (const kind of ["news", "blog"] as const) {
  app.get(`/${kind}`, async (_req, res) => {
    const list = await listPublished(kind);
    res.setHeader("Cache-Control", PAGE_CACHE);
    res.type("html").send(renderIndexPage(kind, list, siteInfo()));
  });
  app.get(`/${kind}/feed.xml`, async (_req, res) => {
    const list = await listPublished(kind, 30);
    res.setHeader("Cache-Control", PAGE_CACHE);
    res.type("application/rss+xml").send(renderFeed(kind, list, siteInfo()));
  });
  app.get(`/${kind}/:slug`, async (req, res) => {
    const slug = String(req.params.slug || "").toLowerCase();
    const found = isKind(kind) ? await getPublished(kind, slug) : null;
    if (!found) {
      res.status(404).setHeader("Cache-Control", "no-cache");
      return res.type("html").send(renderNotFound(kind, siteInfo()));
    }
    // Old or mixed-case addresses point to the one canonical address.
    if (req.params.slug !== found.article.slug) return res.redirect(301, `/${kind}/${found.article.slug}`);
    res.setHeader("Cache-Control", PAGE_CACHE);
    res.type("html").send(renderArticlePage(found.article, found.related, siteInfo()));
  });
}
app.get("/", async (_req, res) => {
  res.setHeader("Cache-Control", HTML_NO_CACHE);
  if (!googleVerification) return res.sendFile(path.join(webDir, "landing.html"));
  const html = await readFile(path.join(webDir, "landing.html"), "utf8");
  res.type("html").send(injectVerificationTag(html, googleVerification));
});
// Privacy Policy, Terms of Service and Data deletion (needed by every network's app review).
const legalDir = path.join(__dirname, "..", "legal");
for (const page of LEGAL_PAGES) {
  app.get(`/${page}`, async (_req, res) => {
    const tpl = await readFile(path.join(legalDir, `${page}.html`), "utf8");
    res.setHeader("Cache-Control", HTML_NO_CACHE);
    res.type("html").send(renderLegal(tpl, legalDetails()));
  });
}
// A plain address for the pricing section (payment providers ask for a pricing page).
app.get("/pricing", (_req, res) => res.redirect(302, "/#pricing"));
app.get("/app", (_req, res) => { res.setHeader("Cache-Control", HTML_NO_CACHE); res.sendFile(path.join(webDir, "index.html")); });
// Shareable 60-second product demo (used in outreach replies). Video served from web/demo.mp4.
app.get("/demo", (_req, res) => { res.setHeader("Cache-Control", HTML_NO_CACHE); res.sendFile(path.join(webDir, "demo.html")); });
// Password-reset emails sent before the reset screen moved into the app linked to
// /reset?token=...; send those to the app's reset screen.
app.get("/reset", (req, res) => {
  const t = typeof req.query.token === "string" ? req.query.token.slice(0, 200) : "";
  res.redirect(302, t ? `/app?reset=${encodeURIComponent(t)}` : "/app?mode=forgot");
});
// Static JS/CSS: force the browser to revalidate (fast 304 when unchanged, fresh
// bytes the moment a deploy changes them) instead of silently serving a stale copy.
app.use(express.static(webDir, {
  etag: true,
  lastModified: true,
  setHeaders: (res, filePath) => {
    if (/\.(js|css|html)$/.test(filePath)) res.setHeader("Cache-Control", "no-cache, must-revalidate");
  },
}));

app.use("/api", notFound);
app.use(errorHandler);

app.listen(env.port, () => {
  logger.info(`SocioPost API listening on :${env.port}`);
  // Tell Bing and the other IndexNow engines about every page, when the site changed since the last send.
  sendAllPagesOnStartup();
  // News and Blog: add the first posts once, then write new ones on a weekly
  // schedule (checked hourly; only on the live site unless CONTENT_AUTOWRITE says otherwise).
  seedArticles()
    .then((n) => { if (n) logger.info(`News and Blog: added ${n} first post${n === 1 ? "" : "s"}`); })
    .catch((err) => logger.warn({ err: String(err) }, "news and blog seed failed"))
    .finally(() => {
      const run = () => runContentSchedule().catch((err) => logger.error({ err: String(err) }, "news and blog schedule failed"));
      setTimeout(run, 2 * 60_000);
      setInterval(run, 60 * 60_000);
    });
  // Count (never list) accounts whose emails differ only in capitals, so a deploy
  // log shows whether any need attention. Admin > Users lists them.
  duplicateEmailKeys()
    .then((keys) => logger.info(`Accounts sharing an email in different capitals: ${keys.length} email${keys.length === 1 ? "" : "s"}${keys.length ? " (see Admin > Users)" : ""}`))
    .catch((err) => logger.warn({ err: String(err) }, "duplicate email check failed"));
  // Auto-renewing plans need PayPal's subscription events on the webhook.
  import("./lib/paypal")
    .then((pp) => pp.ensureWebhookEvents())
    .then((r) => { if (r.ok) logger.info(`PayPal webhook events: ${r.added.length ? "added " + r.added.join(", ") : "all present"}`); })
    .catch((err) => logger.warn({ err: String(err) }, "paypal webhook event check failed"));
});

// Single-instance mode: run the background workers inside the web process so one
// service can run everything (cheaper first deploy). Dynamically imported so the
// BullMQ worker is only constructed when this flag is on.
if (process.env.RUN_WORKERS_INLINE === "true") {
  import("./workers/start")
    .then((m) => {
      m.startWorkers();
      logger.info("workers running inline in the web process");
    })
    .catch((e) => logger.error(e, "failed to start inline workers"));
}
