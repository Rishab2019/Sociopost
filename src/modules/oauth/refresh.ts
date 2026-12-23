import { publicFetch } from "../../lib/safeFetch";
import { prisma } from "../../lib/prisma";
import { decrypt, encrypt } from "../../lib/crypto";
import { logger } from "../../lib/logger";
import { getProviderConfig, tokenRequest } from "./providers";
import { THREADS_GRAPH_HOST } from "../../lib/networkHosts";

const SKEW_MS = 2 * 60 * 1000; // refresh if the token expires within 2 minutes
// Threads long-lived tokens are refreshed with themselves; do it well before they lapse.
const THREADS_SKEW_MS = 7 * 24 * 60 * 60 * 1000;

type TokenRow = { id: string; accessEnc: string; refreshEnc: string | null; expiresAt: Date | null } | null;

/** Optional account context so a refresh can reach sibling accounts that share one grant. */
export interface AccountRef {
  id: string;
  workspaceId: string;
  meta?: unknown;
}

interface Refreshed {
  accessToken: string;
  refreshToken?: string | null;
  expiresAt: Date | null;
}

/** Read the "exp" claim of a JWT (Bluesky sessions) without verifying it. */
export function jwtExpiry(jwt: string): Date | null {
  try {
    const payload = JSON.parse(Buffer.from(jwt.split(".")[1], "base64url").toString("utf8"));
    return payload.exp ? new Date(payload.exp * 1000) : null;
  } catch {
    return null;
  }
}

function metaOf(acct?: AccountRef): Record<string, any> {
  return acct?.meta && typeof acct.meta === "object" ? (acct.meta as Record<string, any>) : {};
}

async function refreshFor(platformKey: string, current: string, refreshToken: string | null, acct?: AccountRef): Promise<Refreshed | null> {
  const meta = metaOf(acct);

  if (platformKey === "bs") {
    // Bluesky: the refresh JWT is the bearer for refreshSession; both tokens rotate.
    if (!refreshToken) return null;
    const host = (meta.pds as string) || "bsky.social";
    const res = await publicFetch(`https://${host}/xrpc/com.atproto.server.refreshSession`, {
      method: "POST",
      headers: { Authorization: `Bearer ${refreshToken}` },
    });
    if (!res.ok) throw new Error(`bluesky refresh ${res.status}`);
    const d: any = await res.json();
    return { accessToken: d.accessJwt, refreshToken: d.refreshJwt, expiresAt: jwtExpiry(d.accessJwt) };
  }

  if (platformKey === "th") {
    const q = new URLSearchParams({ grant_type: "th_refresh_token", access_token: current });
    const res = await fetch(`${THREADS_GRAPH_HOST}/refresh_access_token?${q}`);
    if (!res.ok) throw new Error(`threads refresh ${res.status}`);
    const d: any = await res.json();
    return { accessToken: d.access_token, expiresAt: d.expires_in ? new Date(Date.now() + d.expires_in * 1000) : null };
  }

  if (!refreshToken) return null;
  const cfg = getProviderConfig(platformKey);
  if (!cfg || !cfg.clientId) return null; // can't refresh without app creds
  const fields: Record<string, string> = { grant_type: "refresh_token", refresh_token: refreshToken };
  if (platformKey === "vk") {
    if (!meta.deviceId) return null;
    fields.device_id = String(meta.deviceId);
    fields.state = Math.random().toString(36).slice(2);
  }
  const d = await tokenRequest(cfg, fields);
  if (!d.access_token) return null;
  return {
    accessToken: d.access_token,
    refreshToken: d.refresh_token ?? null,
    expiresAt: d.expires_in ? new Date(Date.now() + Number(d.expires_in) * 1000) : null,
  };
}

/**
 * Return a usable access token for an account, refreshing it first when it's
 * expired/near-expiry and the network supports it. Refreshed tokens are
 * re-encrypted and persisted. When several accounts came from one sign-in
 * (meta.tokenGroup — e.g. two Tumblr blogs) they're all updated together, because
 * some networks rotate the refresh token and the old one stops working.
 * On refresh failure it returns the current token and lets the API call surface
 * the real error.
 */
export async function freshAccessToken(platformKey: string, token: TokenRow, acct?: AccountRef): Promise<string> {
  if (!token?.accessEnc) return "";
  const current = safeDecrypt(token.accessEnc);
  const skew = platformKey === "th" ? THREADS_SKEW_MS : SKEW_MS;
  // Bluesky accounts connected before expiry was stored: read it from the JWT itself.
  const expiresAt = token.expiresAt ?? (platformKey === "bs" ? jwtExpiry(current) : null);
  const needs = expiresAt ? expiresAt.getTime() - Date.now() < skew : false;
  if (!needs) return current;

  try {
    const refreshed = await refreshFor(platformKey, current, token.refreshEnc ? safeDecrypt(token.refreshEnc) : null, acct);
    if (!refreshed?.accessToken) return current;
    const data = {
      accessEnc: encrypt(refreshed.accessToken),
      // Some providers rotate the refresh token; keep the old one if none returned.
      ...(refreshed.refreshToken ? { refreshEnc: encrypt(refreshed.refreshToken) } : {}),
      expiresAt: refreshed.expiresAt,
    };
    await prisma.socialToken.update({ where: { id: token.id }, data });

    const group = metaOf(acct).tokenGroup;
    if (group && acct) {
      const siblings = await prisma.socialAccount.findMany({
        where: { workspaceId: acct.workspaceId, id: { not: acct.id }, meta: { path: ["tokenGroup"], equals: group } },
        select: { id: true },
      });
      if (siblings.length) {
        await prisma.socialToken.updateMany({ where: { socialAccountId: { in: siblings.map((s) => s.id) } }, data });
      }
    }
    return refreshed.accessToken;
  } catch (e: any) {
    logger.warn({ platformKey, err: e?.message }, "token refresh failed");
    return current;
  }
}

/** True when the stored token has passed its expiry (after any refresh attempt). */
export async function tokenExpired(tokenId: string): Promise<boolean> {
  const t = await prisma.socialToken.findUnique({ where: { id: tokenId } });
  return Boolean(t?.expiresAt && t.expiresAt.getTime() < Date.now());
}

function safeDecrypt(enc: string): string {
  try {
    return decrypt(enc);
  } catch {
    return "";
  }
}
