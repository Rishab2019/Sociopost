import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma";
import { assertPublicHttps, verifyManual } from "../integrations/verify";
import { jwtExpiry } from "../oauth/refresh";
import { upsertAccount } from "./connect.service";
import { authGuard, workspaceGuard } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { AppError } from "../../middleware/error";
import { publicFetch, SafeFetchError } from "../../lib/safeFetch";

export const accountsRouter = Router();

// Public-ish: the integration registry (no secrets) + each network's content spec.
accountsRouter.get("/platforms", async (_req, res) => {
  const { SPECS } = await import("../integrations/specs");
  const { PROVIDERS, isConfigured } = await import("../oauth/providers");
  const platforms = await prisma.socialPlatform.findMany({ where: { enabled: true }, orderBy: { name: "asc" } });
  // connect: how an account is added. ready: whether that works on this server now
  // (sign-in networks need their developer app keys set).
  const how = (key: string) => (key === "bs" || key === "lm" || MANUAL_PLATFORMS.includes(key) ? "manual" : PROVIDERS[key] ? "oauth" : "assisted");
  res.json(
    platforms.map((p) => {
      const connect = how(p.key);
      return { ...p, spec: SPECS[p.key] ?? null, connect, ready: connect === "manual" || (connect === "oauth" && isConfigured(p.key)) };
    }),
  );
});

accountsRouter.use(authGuard, workspaceGuard);

accountsRouter.get("/", async (req, res) => {
  const accounts = await prisma.socialAccount.findMany({
    where: { workspaceId: req.workspaceId },
    include: { platform: { select: { key: true, name: true } } },
  });
  // Never return token material.
  res.json(accounts.map((a) => ({ id: a.id, handle: a.handle, displayName: a.displayName, status: a.status, platform: a.platform })));
});

// Networks connected with the user's own credential (no developer app needed).
// X is here too: each customer brings their own X developer app keys and pays X for
// their own posts. Sign-in networks (Facebook, LinkedIn...) connect through /api/oauth.
export const MANUAL_PLATFORMS = ["ms", "tg", "dc", "wp", "ln", "md", "tw", "px", "ns"];

const connectSchema = z.object({
  platformKey: z.string(),
  handle: z.string().optional().default(""),
  externalId: z.string().optional(),
  accessToken: z.string().min(1),
});

// Connect an account with a pasted credential. It's checked with the network first;
// tokens are encrypted at rest and the plaintext never persists.
accountsRouter.post("/connect", validate(connectSchema), async (req, res) => {
  const b = req.body as z.infer<typeof connectSchema>;
  if (!MANUAL_PLATFORMS.includes(b.platformKey)) throw new AppError(400, "Use the Connect button to sign in to this network");
  const v = await verifyManual(b.platformKey, { accessToken: b.accessToken.trim(), externalId: b.externalId?.trim(), handle: b.handle });
  const externalId = v.externalId ?? b.externalId?.trim() ?? null;
  const handle = (b.handle || v.handle || v.displayName || externalId || b.platformKey).slice(0, 120);
  const account = await upsertAccount(req.workspaceId!, {
    platformKey: b.platformKey,
    handle,
    displayName: v.displayName ?? null,
    // Discord/LINE have no natural id; the webhook/channel token itself identifies them.
    externalId,
    accessToken: b.accessToken.trim(),
  });
  res.status(201).json(account);
});

// Bluesky connect: exchange handle + app password for a session (accessJwt + DID)
// so the user never pastes a raw JWT. The app password is used once and not stored;
// only the encrypted session tokens are kept (and refreshed automatically).
const blueskySchema = z.object({
  identifier: z.string().min(1), // handle or email, e.g. name.bsky.social
  appPassword: z.string().min(1), // created in Bluesky: Settings -> App Passwords
  pds: z.string().optional(), // custom PDS host; defaults to bsky.social
});
accountsRouter.post("/bluesky/connect", validate(blueskySchema), async (req, res) => {
  const b = req.body as z.infer<typeof blueskySchema>;
  const host = (b.pds || "bsky.social").replace(/^https?:\/\//, "").replace(/\/$/, "");
  let session: any;
  try {
    const r = await publicFetch(`https://${host}/xrpc/com.atproto.server.createSession`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier: b.identifier.replace(/^@/, ""), password: b.appPassword }),
    });
    if (!r.ok) throw new AppError(401, "Bluesky rejected those details — use an App Password (Settings → App Passwords), not your main password.");
    session = await r.json();
  } catch (e) {
    if (e instanceof AppError) throw e;
    if (e instanceof SafeFetchError && e.reason === "blocked_address") throw new AppError(400, e.message);
    throw new AppError(502, "Couldn't reach Bluesky — try again.");
  }
  if (!session?.accessJwt || !session?.did) throw new AppError(502, "Bluesky returned no session.");

  const account = await upsertAccount(req.workspaceId!, {
    platformKey: "bs",
    handle: `@${session.handle || b.identifier}`.replace(/^@@/, "@"),
    externalId: session.did,
    accessToken: session.accessJwt,
    refreshToken: session.refreshJwt ?? null,
    expiresAt: jwtExpiry(session.accessJwt),
    meta: { pds: host },
  });
  res.status(201).json(account);
});

// Lemmy connect: log in once with the customer's username and password to get a
// session token, then look up the community to post to. The password is not stored.
const lemmySchema = z.object({
  instance: z.string().min(1), // e.g. lemmy.world
  username: z.string().min(1),
  password: z.string().min(1),
  totp: z.string().optional(), // only if the account has two-factor sign-in
  community: z.string().min(1), // e.g. technology or technology@lemmy.world
});
accountsRouter.post("/lemmy/connect", validate(lemmySchema), async (req, res) => {
  const b = req.body as z.infer<typeof lemmySchema>;
  const instance = b.instance.trim().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  assertPublicHttps(`https://${instance}`, "Server");
  const community = b.community.trim().replace(/^!/, "").replace(/^https?:\/\/[^/]+\/c\//, "");
  let jwt: string | undefined;
  try {
    const r = await publicFetch(`https://${instance}/api/v3/user/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username_or_email: b.username.trim(), password: b.password, ...(b.totp ? { totp_2fa_token: b.totp.trim() } : {}) }),
      signal: AbortSignal.timeout(15_000),
    });
    const d: any = await r.json().catch(() => ({}));
    if (d?.error === "missing_totp_token") throw new AppError(400, "This Lemmy account uses two-factor sign-in. Enter the 6-digit code too.");
    if (!r.ok || !d?.jwt) throw new AppError(400, "Lemmy didn't accept that username and password.");
    jwt = d.jwt;
  } catch (e) {
    if (e instanceof AppError) throw e;
    if (e instanceof SafeFetchError && e.reason === "blocked_address") throw new AppError(400, e.message);
    throw new AppError(502, `Couldn't reach ${instance}. Check the server name.`);
  }
  const auth = { Authorization: `Bearer ${jwt}` };
  const cr = await publicFetch(`https://${instance}/api/v3/community?name=${encodeURIComponent(community)}`, { headers: auth }).catch(() => null);
  const cd: any = cr ? await cr.json().catch(() => ({})) : {};
  const c = cd?.community_view?.community;
  if (!c?.id) throw new AppError(400, `Couldn't find the community "${community}" on ${instance}. Use its name, e.g. technology or technology@lemmy.world.`);
  let host = instance;
  try {
    host = new URL(c.actor_id).host;
  } catch {
    /* keep instance */
  }
  const account = await upsertAccount(req.workspaceId!, {
    platformKey: "lm",
    handle: `!${c.name}@${host}`,
    displayName: c.title || c.name,
    externalId: String(c.id),
    accessToken: jwt!,
    expiresAt: jwtExpiry(jwt!),
    meta: { instance, community: c.name, user: b.username.trim() },
  });
  res.status(201).json(account);
});

accountsRouter.delete("/:id", async (req, res) => {
  const acct = await prisma.socialAccount.findFirst({ where: { id: req.params.id, workspaceId: req.workspaceId } });
  if (!acct) throw new AppError(404, "Account not found");
  await prisma.socialAccount.delete({ where: { id: acct.id } });
  res.json({ ok: true });
});
