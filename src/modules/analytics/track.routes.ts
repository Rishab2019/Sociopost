import { Router } from "express";
import crypto from "crypto";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { prisma } from "../../lib/prisma";
import { env } from "../../config/env";
import { verifyToken } from "../../lib/auth";
import geoip from "fast-geoip";

// Public, unauthenticated analytics collection. Mounted BEFORE the global API
// limiter with its own lenient limiter (pageviews/clicks are higher-volume than
// normal API calls). Never trusts the client for identity: userId comes from the
// bearer token if present, the IP is only ever stored as a salted hash, and the
// email field is ignored unless the event is a signup. Site admins are never
// tracked: their events are dropped and their earlier rows removed.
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

// Whether a user is a site admin, cached for a few minutes (one lookup per user, not per event).
const roleCache = new Map<string, { admin: boolean; at: number }>();
const ROLE_TTL = 5 * 60_000;
async function isAdmin(userId: string): Promise<boolean> {
  const hit = roleCache.get(userId);
  if (hit && Date.now() - hit.at < ROLE_TTL) return hit.admin;
  let admin = false;
  try {
    const u = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
    admin = u?.role === "ADMIN";
  } catch {
    return false;
  }
  if (roleCache.size > 5000) roleCache.clear();
  roleCache.set(userId, { admin, at: Date.now() });
  return admin;
}

// Browser + person pairs already linked in this process (bounded).
const linked = new Set<string>();
function remember(set: Set<string>, key: string) {
  if (set.size > 20000) set.clear();
  set.add(key);
}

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
  const sessionIds = [...new Set(events.map((e) => e.sessionId).filter(Boolean) as string[])];

  // Site admins are never tracked. Drop the event and remove what this browser
  // and this admin sent before (visits made before signing in, older rows).
  if (userId && (await isAdmin(userId))) {
    try {
      // Every browser this admin used, so their signed-out visits from it go too.
      const past = await prisma.analyticsEvent.findMany({ where: { userId, sessionId: { not: null } }, select: { sessionId: true }, distinct: ["sessionId"] });
      const sids = [...new Set([...sessionIds, ...past.map((r) => r.sessionId as string)])];
      await prisma.analyticsEvent.deleteMany({ where: { OR: [{ userId }, ...(sids.length ? [{ sessionId: { in: sids } }] : [])] } });
    } catch {
      /* never surface an error to the visitor */
    }
    return res.status(204).end();
  }

  // A signed-in visitor: link the visits this browser made before signing in to them,
  // so the admin sees one person's whole journey (once per browser and person).
  if (userId) {
    for (const sid of sessionIds) {
      const key = userId + "|" + sid;
      if (linked.has(key)) continue;
      remember(linked, key);
      prisma.analyticsEvent.updateMany({ where: { sessionId: sid, userId: null }, data: { userId } }).catch(() => {});
    }
  }

  const ipRaw = (req.headers["x-forwarded-for"] as string | undefined)?.split(",")[0]?.trim() || req.ip || "";
  const ipHash = ipRaw ? hashIp(ipRaw) : undefined;
  // Country is derived from the IP here and only the 2-letter code is kept; the
  // raw IP is never stored (it's immediately discarded after hashing + lookup).
  const country = ipRaw ? ((await geoip.lookup(ipRaw))?.country || undefined) : undefined;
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
    country,
  }));

  try {
    await prisma.analyticsEvent.createMany({ data: rows });
  } catch {
    /* analytics must never surface an error to the visitor */
  }
  res.status(204).end();
});
