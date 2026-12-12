import { Router } from "express";
import crypto from "crypto";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { prisma } from "../../lib/prisma";
import { env } from "../../config/env";
import { verifyToken } from "../../lib/auth";

// Public, unauthenticated analytics collection. Mounted BEFORE the global API
// limiter with its own lenient limiter (pageviews/clicks are higher-volume than
// normal API calls). Never trusts the client for identity: userId comes from the
// bearer token if present, the IP is only ever stored as a salted hash, and the
// email field is ignored unless the event is a signup.
export const trackRouter = Router();

const trackLimiter = rateLimit({
  windowMs: 60_000,
  max: 600,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many events." },
});
trackRouter.use(trackLimiter);

const eventSchema = z.object({
  type: z.enum(["pageview", "click", "cta", "signup"]),
  area: z.string().max(16).optional(),
  path: z.string().max(300).optional(),
  label: z.string().max(200).optional(),
  ref: z.string().max(200).optional(),
  sessionId: z.string().max(80).optional(),
  email: z.string().max(200).optional(),
});
// Accept a single event or a small batch (sendBeacon flushes).
const bodySchema = z.union([eventSchema, z.object({ events: z.array(eventSchema).max(25) })]);

function hashIp(ip: string): string {
  return crypto.createHash("sha256").update(env.jwtSecret + "|" + ip).digest("hex").slice(0, 32);
}

function refHost(ref?: string): string | undefined {
  if (!ref) return undefined;
  try {
    return new URL(ref).host || undefined;
  } catch {
    return ref.slice(0, 120);
  }
}

trackRouter.post("/", async (req, res) => {
  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) return res.status(204).end(); // never block the client on a bad event
  const events = "events" in parsed.data ? parsed.data.events : [parsed.data];

  // Identify the signed-in user from the bearer token if one is present (optional).
  let userId: string | undefined;
  const auth = req.headers.authorization;
  if (auth?.startsWith("Bearer ")) {
    try {
      userId = verifyToken(auth.slice(7)).sub;
    } catch {
      /* anonymous */
    }
  }

  const ipRaw = (req.headers["x-forwarded-for"] as string | undefined)?.split(",")[0]?.trim() || req.ip || "";
  const ipHash = ipRaw ? hashIp(ipRaw) : undefined;
  const ua = (req.headers["user-agent"] as string | undefined)?.slice(0, 300);

  const rows = events.map((e) => ({
    type: e.type,
    area: e.area,
    path: e.path,
    label: e.label,
    ref: refHost(e.ref),
    sessionId: e.sessionId,
    userId,
    email: e.type === "signup" ? e.email : undefined,
    ua,
    ipHash,
  }));

  try {
    await prisma.analyticsEvent.createMany({ data: rows });
  } catch {
    /* analytics must never surface an error to the visitor */
  }
  res.status(204).end();
});
