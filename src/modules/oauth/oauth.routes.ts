import { Router } from "express";
import { prisma } from "../../lib/prisma";
import { encrypt, randomToken } from "../../lib/crypto";
import { authGuard, workspaceGuard } from "../../middleware/auth";
import { AppError } from "../../middleware/error";
import { appUrl, getProviderConfig } from "./providers";

export const oauthRouter = Router();

function redirectUri(platform: string) {
  return `${appUrl()}/api/oauth/${platform}/callback`;
}

// Start: returns the provider authorization URL. Client opens it; the user approves there.
oauthRouter.get("/:platform/start", authGuard, workspaceGuard, async (req, res) => {
  const platform = req.params.platform;
  const conf = getProviderConfig(platform);
  if (!conf) throw new AppError(400, `OAuth not configured for ${platform}`);
  if (!conf.clientId) throw new AppError(400, `Missing OAuth client id for ${platform} (set env)`);

  const state = randomToken();
  await prisma.oAuthState.create({
    data: { state, platformKey: platform, workspaceId: req.workspaceId!, userId: req.userId!, expiresAt: new Date(Date.now() + 10 * 60_000) },
  });

  const params = new URLSearchParams({
    response_type: "code",
    client_id: conf.clientId,
    redirect_uri: redirectUri(platform),
    scope: conf.scopes.join(" "),
    state,
    ...(conf.authExtra || {}),
  });
  res.json({ authorizeUrl: `${conf.authUrl}?${params.toString()}` });
});

// Callback: provider redirects here with ?code&state. We exchange and store the token.
oauthRouter.get("/:platform/callback", async (req, res) => {
  const platform = req.params.platform;
  const { code, state } = req.query as { code?: string; state?: string };
  if (!code || !state) return res.status(400).send("Missing code/state");

  const row = await prisma.oAuthState.findUnique({ where: { state } });
  if (!row || row.platformKey !== platform || row.expiresAt < new Date()) return res.status(400).send("Invalid or expired state");
  await prisma.oAuthState.delete({ where: { id: row.id } });

  const conf = getProviderConfig(platform);
  if (!conf) return res.status(400).send("Provider not configured");

  // Exchange the authorization code for tokens (standard OAuth2).
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri(platform),
  });
  const headers: Record<string, string> = { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json", "User-Agent": "SocioPost/1.0" };
  if (conf.basicAuth) {
    // Reddit (and similar) require client credentials via HTTP Basic auth, not in the body.
    headers.Authorization = `Basic ${Buffer.from(`${conf.clientId}:${conf.clientSecret}`).toString("base64")}`;
  } else {
    body.set("client_id", conf.clientId);
    body.set("client_secret", conf.clientSecret);
  }
  const tokenRes = await fetch(conf.tokenUrl, { method: "POST", headers, body });
  if (!tokenRes.ok) return res.status(502).send(`Token exchange failed: ${tokenRes.status}`);
  const token: any = await tokenRes.json();

  const platformRow = await prisma.socialPlatform.findUnique({ where: { key: platform } });
  if (!platformRow) return res.status(400).send("Unknown platform");

  await prisma.socialAccount.create({
    data: {
      workspaceId: row.workspaceId,
      platformId: platformRow.id,
      handle: token.username || `@${platform}`,
      token: {
        create: {
          accessEnc: encrypt(token.access_token),
          refreshEnc: token.refresh_token ? encrypt(token.refresh_token) : null,
          expiresAt: token.expires_in ? new Date(Date.now() + token.expires_in * 1000) : null,
        },
      },
    },
  });

  // Bounce back to the app; the SPA shows the newly connected account.
  res.redirect(`${appUrl()}/?connected=${platform}`);
});
