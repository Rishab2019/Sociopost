import crypto from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma";
import { decrypt, encrypt, randomToken } from "../../lib/crypto";
import { logger } from "../../lib/logger";
import { authGuard, workspaceGuard } from "../../middleware/auth";
import { AppError } from "../../middleware/error";
import { validate } from "../../middleware/validate";
import { remainingSlots, upsertAccount } from "../accounts/connect.service";
import { ConnectTarget, exchangeCode, listTargets, noTargetsReason } from "./connectors";
import { PROVIDERS, appUrl, buildAuthorizeUrl, getProviderConfig, isConfigured } from "./providers";
import { comingSoonMessage } from "../accounts/platformStatus";

export const oauthRouter = Router();

const PENDING_TTL_MS = 15 * 60_000;

function pkceChallenge(verifier: string): string {
  return crypto.createHash("sha256").update(verifier).digest("base64url");
}

function backToApp(params: Record<string, string>): string {
  return `${appUrl()}/app?${new URLSearchParams(params).toString()}`;
}

// Which sign-in networks have their developer app configured (no secrets returned).
oauthRouter.get("/status", (_req, res) => {
  const configured: Record<string, boolean> = {};
  for (const key of Object.keys(PROVIDERS)) configured[key] = isConfigured(key);
  res.json({ configured });
});

// Start: returns the provider authorization URL. Client opens it; the user approves there.
oauthRouter.get("/:platform/start", authGuard, workspaceGuard, async (req, res) => {
  const platform = req.params.platform;
  const conf = getProviderConfig(platform);
  if (!conf) throw new AppError(400, `OAuth not configured for ${platform}`);
  if (!isConfigured(platform)) {
    const name = (await prisma.socialPlatform.findUnique({ where: { key: platform }, select: { name: true } }))?.name;
    throw new AppError(400, comingSoonMessage(platform, name));
  }

  const state = randomToken();
  const codeVerifier = conf.pkce ? randomToken() : null;
  await prisma.oAuthState.create({
    data: {
      state,
      platformKey: platform,
      workspaceId: req.workspaceId!,
      userId: req.userId!,
      codeVerifier,
      expiresAt: new Date(Date.now() + 10 * 60_000),
    },
  });
  res.json({ authorizeUrl: buildAuthorizeUrl(platform, conf, state, codeVerifier ? pkceChallenge(codeVerifier) : undefined) });
});

// Callback: provider redirects here with ?code&state. We exchange, find what the
// sign-in can publish to, then connect it (one target) or let the user pick (several).
oauthRouter.get("/:platform/callback", async (req, res) => {
  const platform = req.params.platform;
  const q = req.query as Record<string, string | undefined>;
  const fail = (reason: string) => res.redirect(backToApp({ oauth_error: platform, reason }));

  if (q.error || q.error_code) return fail(q.error_description || q.error || "You didn't approve access.");
  if (!q.code || !q.state) return res.status(400).send("Missing code/state");

  const row = await prisma.oAuthState.findUnique({ where: { state: q.state } });
  if (!row || row.platformKey !== platform || row.expiresAt < new Date()) return fail("That sign-in link expired. Try connecting again.");
  await prisma.oAuthState.delete({ where: { id: row.id } });

  const conf = getProviderConfig(platform);
  if (!conf || !isConfigured(platform)) return fail(comingSoonMessage(platform));

  let targets: ConnectTarget[];
  try {
    const tokens = await exchangeCode(platform, conf, { code: q.code, codeVerifier: row.codeVerifier, deviceId: q.device_id, state: q.state });
    targets = await listTargets(platform, tokens, { deviceId: q.device_id });
  } catch (e: any) {
    logger.warn({ platform, err: e?.message }, "oauth connect failed");
    return fail("The network refused the connection. Try again, or check the app's settings.");
  }
  if (!targets.length) return fail(noTargetsReason(platform));

  // One sign-in can back several accounts (two blogs, five Pages). Tag them so a
  // token refresh on one updates the others.
  const tokenGroup = targets.length > 1 ? randomToken().slice(0, 16) : null;
  if (tokenGroup) targets = targets.map((t) => ({ ...t, meta: { ...(t.meta || {}), tokenGroup } }));

  if (targets.length === 1) {
    const t = targets[0];
    try {
      await upsertAccount(row.workspaceId, {
        platformKey: platform,
        handle: t.handle,
        displayName: t.name,
        externalId: t.id,
        accessToken: t.accessToken,
        refreshToken: t.refreshToken,
        expiresAt: t.expiresAt,
        meta: t.meta ?? null,
      });
    } catch (e: any) {
      if (e instanceof AppError && e.status === 402) return fail("limit");
      throw e;
    }
    return res.redirect(backToApp({ connected: platform }));
  }

  const pending = await prisma.pendingConnection.create({
    data: {
      workspaceId: row.workspaceId,
      userId: row.userId,
      platformKey: platform,
      payloadEnc: encrypt(JSON.stringify(targets)),
      expiresAt: new Date(Date.now() + PENDING_TTL_MS),
    },
  });
  res.redirect(backToApp({ pick: pending.id }));
});

async function loadPending(id: string, workspaceId: string, userId: string) {
  const p = await prisma.pendingConnection.findUnique({ where: { id } });
  if (!p || p.workspaceId !== workspaceId || p.userId !== userId) throw new AppError(404, "That choice has expired. Connect again.");
  if (p.expiresAt < new Date()) {
    await prisma.pendingConnection.delete({ where: { id } }).catch(() => undefined);
    throw new AppError(410, "That choice has expired. Connect again.");
  }
  const targets = JSON.parse(decrypt(p.payloadEnc)) as ConnectTarget[];
  return { p, targets };
}

// List the destinations a sign-in found (names only, never tokens).
oauthRouter.get("/pending/:id", authGuard, workspaceGuard, async (req, res) => {
  const { p, targets } = await loadPending(req.params.id, req.workspaceId!, req.userId!);
  const existing = await prisma.socialAccount.findMany({
    where: { workspaceId: req.workspaceId, platform: { key: p.platformKey }, externalId: { in: targets.map((t) => t.id) } },
    select: { externalId: true },
  });
  const have = new Set(existing.map((e) => e.externalId));
  const slots = await remainingSlots(req.workspaceId!);
  res.json({
    platformKey: p.platformKey,
    options: targets.map((t) => ({ id: t.id, name: t.name, handle: t.handle, connected: have.has(t.id) })),
    remaining: Number.isFinite(slots) ? slots : null,
  });
});

const chooseSchema = z.object({ ids: z.array(z.string()).min(1).max(50) });

// Connect the destinations the user picked.
oauthRouter.post("/pending/:id/choose", authGuard, workspaceGuard, validate(chooseSchema), async (req, res) => {
  const { p, targets } = await loadPending(req.params.id, req.workspaceId!, req.userId!);
  const wanted = new Set((req.body as z.infer<typeof chooseSchema>).ids);
  const picked = targets.filter((t) => wanted.has(t.id));
  if (!picked.length) throw new AppError(400, "Pick at least one");

  const connected: string[] = [];
  let limitHit = false;
  for (const t of picked) {
    try {
      const r = await upsertAccount(req.workspaceId!, {
        platformKey: p.platformKey,
        handle: t.handle,
        displayName: t.name,
        externalId: t.id,
        accessToken: t.accessToken,
        refreshToken: t.refreshToken,
        expiresAt: t.expiresAt ? new Date(t.expiresAt) : null,
        meta: t.meta ?? null,
      });
      connected.push(r.handle);
    } catch (e: any) {
      if (e instanceof AppError && e.status === 402) {
        limitHit = true;
        break;
      }
      throw e;
    }
  }
  await prisma.pendingConnection.delete({ where: { id: p.id } }).catch(() => undefined);
  if (!connected.length && limitHit) throw new AppError(402, "Account limit reached — upgrade to connect more");
  res.json({ connected, limitHit });
});
