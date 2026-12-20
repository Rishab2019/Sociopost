// "Sign in with Google": sign in to an existing SocioPost account, or create one.
//
//   GET  /api/auth/google/status    -> { enabled }
//   GET  /api/auth/google/start     -> 302 to Google (browser navigation, not fetch)
//   GET  /api/auth/google/callback  -> 302 to /app?google_login=<one-time code> or ?google_error=<reason>
//   POST /api/auth/google/exchange  -> { token, user, workspaces } for that one-time code
//
// The session token never goes in a URL: the callback hands the app a one-time
// code that lives for two minutes, and the app swaps it for the token.

import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma";
import { hashPassword, signToken } from "../../lib/auth";
import { randomToken } from "../../lib/crypto";
import { logger } from "../../lib/logger";
import { sendWelcome } from "../../lib/email";
import { authLimiter } from "../../middleware/rateLimit";
import { validate } from "../../middleware/validate";
import { AppError } from "../../middleware/error";
import { appUrl, tokenRequest } from "../oauth/providers";
import { createAccount, sessionBody } from "./account.service";
import {
  GOOGLE_TOKEN_URL,
  GoogleIdentity,
  LOGIN_CODE_TTL_MS,
  STATE_COOKIE,
  STATE_TTL_MS,
  buildGoogleAuthUrl,
  clearStateCookie,
  googleRedirectUri,
  googleSignInConfig,
  pkceChallenge,
  readCookie,
  readIdToken,
  sameValue,
  stateCookie,
} from "./google";

export const googleAuthRouter = Router();

// OAuthState rows for sign-in have no workspace or user yet.
const STATE_KIND = "google-signin";
const LOGIN_CODE_KIND = "google_login";

const include = { memberships: { include: { workspace: true } } } as const;

function secureCookies(): boolean {
  return appUrl().startsWith("https://");
}

// Error codes only; the app maps them to its own words (nothing from the URL is shown as-is).
function backToApp(params: Record<string, string>): string {
  return `${appUrl()}/app?${new URLSearchParams(params).toString()}`;
}

googleAuthRouter.get("/status", (_req, res) => {
  res.json({ enabled: Boolean(googleSignInConfig()) });
});

googleAuthRouter.get("/start", authLimiter, async (_req, res) => {
  const conf = googleSignInConfig();
  if (!conf) return res.redirect(backToApp({ google_error: "off" }));

  const state = randomToken();
  const verifier = randomToken();
  await prisma.oAuthState.create({
    data: {
      state,
      platformKey: STATE_KIND,
      workspaceId: "",
      userId: "",
      codeVerifier: verifier,
      expiresAt: new Date(Date.now() + STATE_TTL_MS),
    },
  });
  res.setHeader("Set-Cookie", stateCookie(state, secureCookies()));
  res.redirect(buildGoogleAuthUrl(conf.clientId, googleRedirectUri(appUrl()), state, pkceChallenge(verifier)));
});

googleAuthRouter.get("/callback", authLimiter, async (req, res) => {
  res.setHeader("Set-Cookie", clearStateCookie(secureCookies()));
  const fail = (code: string) => res.redirect(backToApp({ google_error: code }));
  const q = req.query as Record<string, string | undefined>;

  if (q.error) return fail("cancelled");
  if (typeof q.code !== "string" || typeof q.state !== "string" || !q.code || !q.state) return fail("expired");

  // The state must match both our stored row and the cookie this browser got at /start,
  // so nobody can finish a sign-in that another browser started.
  const cookie = readCookie(req.headers.cookie, STATE_COOKIE);
  if (!cookie || !sameValue(cookie, q.state)) return fail("expired");
  const row = await prisma.oAuthState.findUnique({ where: { state: q.state } });
  if (!row || row.platformKey !== STATE_KIND || row.expiresAt < new Date() || !row.codeVerifier) return fail("expired");
  await prisma.oAuthState.delete({ where: { id: row.id } }).catch(() => undefined);

  const conf = googleSignInConfig();
  if (!conf) return fail("off");

  let identity: GoogleIdentity;
  try {
    const tokens = await tokenRequest(
      { authUrl: "", tokenUrl: GOOGLE_TOKEN_URL, scopes: [], clientId: conf.clientId, clientSecret: conf.clientSecret },
      { grant_type: "authorization_code", code: q.code, redirect_uri: googleRedirectUri(appUrl()), code_verifier: row.codeVerifier },
    );
    if (!tokens.id_token) throw new Error("no id_token in response");
    identity = readIdToken(tokens.id_token, conf.clientId);
  } catch (e: any) {
    logger.warn({ err: e?.message }, "google sign-in failed");
    return fail("failed");
  }
  if (!identity.emailVerified) return fail("unverified");

  let user = await prisma.user.findFirst({ where: { googleId: identity.sub }, include });
  // Whether this Google sign-in found an account that already existed, so the app
  // can tell someone who pressed "Sign up with Google" that they already had one.
  let existed = !!user;
  if (!user) {
    const byEmail =
      (await prisma.user.findUnique({ where: { email: identity.email }, include })) ??
      (await prisma.user.findFirst({ where: { email: { equals: identity.email, mode: "insensitive" } }, include }));

    if (byEmail) {
      if (byEmail.googleId && byEmail.googleId !== identity.sub) return fail("other_google");
      // Google has proven this address belongs to the person signing in. If the account
      // was never verified, whoever created it may not own the address, so their
      // password stops working; the owner can set a new one with "Forgot password".
      const data: { googleId: string; emailVerified: boolean; passwordHash?: string; sessionVersion?: { increment: number } } = { googleId: identity.sub, emailVerified: true };
      if (!byEmail.emailVerified) {
        data.passwordHash = await hashPassword(randomToken());
        // Whoever made the unverified account may still be signed in; end those sessions too.
        data.sessionVersion = { increment: 1 };
      }
      user = await prisma.user.update({ where: { id: byEmail.id }, data, include });
      existed = true;
    } else {
      try {
        user = await createAccount({
          email: identity.email,
          // No password: this account signs in with Google until the owner sets one via "Forgot password".
          passwordHash: await hashPassword(randomToken()),
          name: identity.name,
          workspaceName: "My workspace",
          emailVerified: true,
          googleId: identity.sub,
        });
      } catch (e: any) {
        // Two sign-ins racing to create the same account.
        if (e?.code === "P2002") return fail("failed");
        throw e;
      }
      sendWelcome(user.email, user.name ?? undefined, appUrl()).catch(() => {});
    }
  }

  const loginCode = randomToken();
  await prisma.verificationToken.create({
    data: { userId: user.id, token: loginCode, kind: LOGIN_CODE_KIND, expiresAt: new Date(Date.now() + LOGIN_CODE_TTL_MS) },
  });
  res.redirect(backToApp(existed ? { google_login: loginCode, existing: "1" } : { google_login: loginCode }));
});

const exchangeSchema = z.object({ code: z.string().min(16).max(128) });

googleAuthRouter.post("/exchange", authLimiter, validate(exchangeSchema), async (req, res) => {
  const { code } = req.body as z.infer<typeof exchangeSchema>;
  const row = await prisma.verificationToken.findUnique({ where: { token: code } });
  if (!row || row.kind !== LOGIN_CODE_KIND || row.usedAt || row.expiresAt < new Date()) {
    throw new AppError(400, "That Google sign-in expired. Try again.");
  }
  // Single use, even if two requests race: only the one that flips usedAt wins.
  const used = await prisma.verificationToken.updateMany({ where: { id: row.id, usedAt: null }, data: { usedAt: new Date() } });
  if (used.count !== 1) throw new AppError(400, "That Google sign-in expired. Try again.");

  const user = await prisma.user.findUnique({ where: { id: row.userId }, include });
  if (!user) throw new AppError(400, "That Google sign-in expired. Try again.");
  res.json(sessionBody(signToken({ sub: user.id, role: user.role, sv: user.sessionVersion }), user));
});
