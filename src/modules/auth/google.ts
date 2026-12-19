// "Sign in with Google" helpers. Pure functions only, so they can be tested
// without a database or network. The routes live in google.routes.ts.
//
// Credentials come from env (never hardcoded):
//   GOOGLE_SIGNIN_CLIENT_ID / GOOGLE_SIGNIN_CLIENT_SECRET
// If those aren't set, the YouTube / Google Business client is reused:
//   OAUTH_GOOGLE_CLIENT_ID / OAUTH_GOOGLE_CLIENT_SECRET
// Either way, the Google Cloud OAuth client must list
//   <APP_URL>/api/auth/google/callback
// as an authorized redirect URI.

import crypto from "node:crypto";

export const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
export const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
export const GOOGLE_ISSUERS = ["https://accounts.google.com", "accounts.google.com"];
export const STATE_COOKIE = "sp_gsignin";
export const STATE_TTL_MS = 10 * 60_000;
export const LOGIN_CODE_TTL_MS = 2 * 60_000;

export interface GoogleSignInConfig {
  clientId: string;
  clientSecret: string;
}

type Env = Record<string, string | undefined>;

/** The client id/secret pair to use, or null when Google sign-in isn't set up. */
export function googleSignInConfig(env: Env = process.env): GoogleSignInConfig | null {
  // Take a whole pair from one place; never mix an id from one client with another's secret.
  for (const stem of ["GOOGLE_SIGNIN", "OAUTH_GOOGLE"]) {
    const clientId = (env[`${stem}_CLIENT_ID`] || "").trim();
    const clientSecret = (env[`${stem}_CLIENT_SECRET`] || "").trim();
    if (clientId && clientSecret) return { clientId, clientSecret };
    if (clientId || clientSecret) return null; // half-configured: treat as off rather than guess
  }
  return null;
}

export function googleRedirectUri(appUrl: string): string {
  return `${appUrl.replace(/\/$/, "")}/api/auth/google/callback`;
}

export function pkceChallenge(verifier: string): string {
  return crypto.createHash("sha256").update(verifier).digest("base64url");
}

export function buildGoogleAuthUrl(clientId: string, redirectUri: string, state: string, codeChallenge: string): string {
  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: "openid email profile",
    state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
    access_type: "online",
    prompt: "select_account",
  });
  return `${GOOGLE_AUTH_URL}?${params.toString()}`;
}

/** Read one cookie from a Cookie header (no cookie-parser dependency). */
export function readCookie(header: string | undefined, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i < 0) continue;
    if (part.slice(0, i).trim() === name) {
      try {
        return decodeURIComponent(part.slice(i + 1).trim());
      } catch {
        return null;
      }
    }
  }
  return null;
}

/** Set-Cookie value binding the sign-in to this browser. Lax so Google's redirect back carries it. */
export function stateCookie(value: string, secure: boolean, maxAgeMs = STATE_TTL_MS): string {
  const attrs = [
    `${STATE_COOKIE}=${encodeURIComponent(value)}`,
    "Path=/api/auth/google",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${Math.floor(maxAgeMs / 1000)}`,
  ];
  if (secure) attrs.push("Secure");
  return attrs.join("; ");
}

export function clearStateCookie(secure: boolean): string {
  return stateCookie("", secure, 0);
}

/** Constant-time string compare. */
export function sameValue(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}

export interface GoogleIdentity {
  sub: string;
  email: string;
  emailVerified: boolean;
  name?: string;
}

/**
 * Check the ID token that Google's token endpoint returned to us directly over
 * HTTPS. Google's docs say a token received this way needn't have its signature
 * checked, but the issuer, audience and expiry must still match.
 */
export function readIdToken(idToken: string, clientId: string, nowMs = Date.now()): GoogleIdentity {
  const parts = idToken.split(".");
  if (parts.length !== 3) throw new Error("malformed id_token");
  let claims: any;
  try {
    claims = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
  } catch {
    throw new Error("malformed id_token");
  }
  if (!GOOGLE_ISSUERS.includes(claims.iss)) throw new Error("id_token issuer mismatch");
  const aud = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!aud.includes(clientId)) throw new Error("id_token audience mismatch");
  if (typeof claims.exp !== "number" || claims.exp * 1000 < nowMs - 60_000) throw new Error("id_token expired");
  if (typeof claims.sub !== "string" || !claims.sub) throw new Error("id_token has no subject");
  if (typeof claims.email !== "string" || !claims.email.includes("@")) throw new Error("id_token has no email");
  const emailVerified = claims.email_verified === true || claims.email_verified === "true";
  const name = typeof claims.name === "string" && claims.name.trim() ? claims.name.trim().slice(0, 120) : undefined;
  return { sub: claims.sub, email: claims.email.trim().toLowerCase(), emailVerified, name };
}
