import { prisma } from "../../lib/prisma";
import { decrypt, encrypt } from "../../lib/crypto";
import { logger } from "../../lib/logger";
import { getProviderConfig } from "./providers";

const SKEW_MS = 2 * 60 * 1000; // refresh if the token expires within 2 minutes

type TokenRow = { id: string; accessEnc: string; refreshEnc: string | null; expiresAt: Date | null } | null;

/**
 * Return a usable access token for an account, refreshing it first when it's
 * expired/near-expiry and a refresh token + provider config are available.
 * Refreshed tokens are re-encrypted and persisted. Never returns a stale token
 * silently when a refresh was possible; on refresh failure it returns the current
 * token and lets the caller's API call surface the real error.
 */
export async function freshAccessToken(platformKey: string, token: TokenRow): Promise<string> {
  if (!token?.accessEnc) return "";
  const current = safeDecrypt(token.accessEnc);
  const needs = token.expiresAt ? token.expiresAt.getTime() - Date.now() < SKEW_MS : false;
  if (!needs || !token.refreshEnc) return current;

  const cfg = getProviderConfig(platformKey);
  if (!cfg || !cfg.clientId || !cfg.clientSecret) return current; // can't refresh without app creds

  try {
    const refreshToken = safeDecrypt(token.refreshEnc);
    const body = new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
      client_id: cfg.clientId,
      client_secret: cfg.clientSecret,
    });
    const res = await fetch(cfg.tokenUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
      body,
    });
    if (!res.ok) {
      logger.warn({ platformKey, status: res.status }, "token refresh failed");
      return current;
    }
    const d: any = await res.json();
    const newAccess: string = d.access_token;
    if (!newAccess) return current;
    const expiresAt = d.expires_in ? new Date(Date.now() + Number(d.expires_in) * 1000) : null;
    await prisma.socialToken.update({
      where: { id: token.id },
      data: {
        accessEnc: encrypt(newAccess),
        // Some providers rotate the refresh token; keep the old one if none returned.
        ...(d.refresh_token ? { refreshEnc: encrypt(d.refresh_token) } : {}),
        expiresAt,
      },
    });
    return newAccess;
  } catch (e: any) {
    logger.warn({ platformKey, err: e?.message }, "token refresh error");
    return current;
  }
}

function safeDecrypt(enc: string): string {
  try {
    return decrypt(enc);
  } catch {
    return "";
  }
}
