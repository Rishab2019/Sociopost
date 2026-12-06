import express from "express";
import cors from "cors";
import helmet from "helmet";
import path from "node:path";
import { env } from "./config/env";
import { logger } from "./lib/logger";
import { apiLimiter } from "./middleware/rateLimit";
import { errorHandler, notFound } from "./middleware/error";
import { authRouter } from "./modules/auth/auth.routes";
import { accountsRouter } from "./modules/accounts/accounts.routes";
import { postsRouter } from "./modules/posts/posts.routes";
import { aiRouter } from "./modules/ai/ai.routes";
import { appsumoRouter } from "./modules/appsumo/appsumo.routes";
import { plansRouter } from "./modules/plans/plans.routes";
import { adminRouter } from "./modules/admin/admin.routes";
import { oauthRouter } from "./modules/oauth/oauth.routes";
import { mediaRouter } from "./modules/media/media.routes";
import { automationsRouter } from "./modules/automations/automations.routes";
import { analyticsRouter } from "./modules/analytics/analytics.routes";
import { billingRouter, razorpayWebhook } from "./modules/billing/billing.routes";

// Make Prisma BigInt fields JSON-serializable (token allowances are BigInt).
(BigInt.prototype as any).toJSON = function () {
  return this.toString();
};

const app = express();
// Allow the Razorpay Checkout script/frame on the served web app; everything else
// stays same-origin. API-only deployments are unaffected.
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        ...helmet.contentSecurityPolicy.getDefaultDirectives(),
        "script-src": ["'self'", "https://checkout.razorpay.com"],
        "frame-src": ["'self'", "https://api.razorpay.com", "https://checkout.razorpay.com"],
        "connect-src": ["'self'", "https://*.razorpay.com", "https://lumberjack.razorpay.com"],
        "img-src": ["'self'", "data:", "blob:", "https:"],
      },
    },
  }),
);
app.use(cors({ origin: env.corsOrigins, credentials: true }));

// Payment webhooks need the RAW body for signature verification — mount before json().
app.post("/api/billing/webhook/razorpay", ...razorpayWebhook);

app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => res.json({ ok: true, service: "sociopost", env: env.nodeEnv }));

app.use("/api", apiLimiter);
app.use("/api/auth", authRouter);
app.use("/api/oauth", oauthRouter);
app.use("/api/accounts", accountsRouter);
app.use("/api/posts", postsRouter);
app.use("/api/ai", aiRouter);
app.use("/api/media", mediaRouter);
app.use("/api/automations", automationsRouter);
app.use("/api/analytics", analyticsRouter);
app.use("/api/appsumo", appsumoRouter);
app.use("/api/plans", plansRouter);
app.use("/api/billing", billingRouter);
app.use("/api/admin", adminRouter);

// Serve the static web client (the prototype UI / landing).
app.use(express.static(path.join(__dirname, "..", "web")));

app.use("/api", notFound);
app.use(errorHandler);

app.listen(env.port, () => logger.info(`SocioPost API listening on :${env.port}`));
