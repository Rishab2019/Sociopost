// OAuth2 provider configuration. Client id/secret come from env (never hardcoded).
// Each network needs its own developer app; fill the envs you've been approved for.
//
// Env names: OAUTH_<KEY>_CLIENT_ID / OAUTH_<KEY>_CLIENT_SECRET, where <KEY> is the
// platform key (LI, TW, TK, PI, RD, TU, VK, TH, ...). A few networks share one
// developer app, so they also read a shared name:
//   Facebook + Instagram -> OAUTH_META_CLIENT_ID / OAUTH_META_CLIENT_SECRET
//   YouTube -> OAUTH_YT_* or OAUTH_GOOGLE_*, else the Sign in with Google client (GOOGLE_SIGNIN_*)
// The platform-specific name wins when both are set.

export interface OAuthProviderConfig {
  authUrl: string;
  tokenUrl: string;
  scopes: string[];
  clientId: string;
  clientSecret: string;
  // Some providers (X, VK) require PKCE; the flow adds an S256 code challenge.
  pkce?: boolean;
  // How client credentials go to the token endpoint: HTTP Basic (Reddit, X,
  // Pinterest) or in the form body (everyone else).
  tokenAuth?: "basic" | "body";
  // X also wants client_id in the body alongside Basic auth.
  bodyClientId?: boolean;
  // TikTok names the client id "client_key".
  clientIdParam?: string;
  // Scope separator in the authorize URL (TikTok, Pinterest, Threads, Meta use commas).
  scopeSep?: string;
  // Extra params appended to the authorize URL (e.g. Reddit's duration=permanent).
  authExtra?: Record<string, string>;
}

type BaseConfig = Omit<OAuthProviderConfig, "clientId" | "clientSecret"> & { envKeys?: string[] };

import { META_DIALOG, META_GRAPH, THREADS_AUTH, THREADS_GRAPH_HOST, VK_ID_HOST } from "../../lib/networkHosts";

const GOOGLE_AUTH = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN = "https://oauth2.googleapis.com/token";
const META_AUTH = META_DIALOG;
const META_TOKEN = `${META_GRAPH}/oauth/access_token`;

export const PROVIDERS: Record<string, BaseConfig> = {
  li: {
    authUrl: "https://www.linkedin.com/oauth/v2/authorization",
    tokenUrl: "https://www.linkedin.com/oauth/v2/accessToken",
    scopes: ["openid", "profile", "w_member_social"],
  },
  fb: {
    authUrl: META_AUTH,
    tokenUrl: META_TOKEN,
    scopes: ["pages_show_list", "pages_manage_posts", "pages_read_engagement"],
    scopeSep: ",",
    envKeys: ["FB", "META"],
  },
  ig: {
    authUrl: META_AUTH,
    tokenUrl: META_TOKEN,
    scopes: ["instagram_basic", "instagram_content_publish", "pages_show_list", "pages_read_engagement", "business_management"],
    scopeSep: ",",
    envKeys: ["IG", "META"],
  },
  th: {
    authUrl: THREADS_AUTH,
    tokenUrl: `${THREADS_GRAPH_HOST}/oauth/access_token`,
    scopes: ["threads_basic", "threads_content_publish"],
    scopeSep: ",",
  },
  pi: {
    authUrl: "https://www.pinterest.com/oauth/",
    tokenUrl: "https://api.pinterest.com/v5/oauth/token",
    scopes: ["user_accounts:read", "boards:read", "pins:read", "pins:write"],
    scopeSep: ",",
    tokenAuth: "basic",
  },
  tw: {
    authUrl: "https://x.com/i/oauth2/authorize",
    tokenUrl: "https://api.x.com/2/oauth2/token",
    scopes: ["tweet.read", "tweet.write", "media.write", "users.read", "offline.access"],
    pkce: true,
    tokenAuth: "basic",
    bodyClientId: true,
  },
  tk: {
    authUrl: "https://www.tiktok.com/v2/auth/authorize/",
    tokenUrl: "https://open.tiktokapis.com/v2/oauth/token/",
    scopes: ["user.info.basic", "video.publish"],
    scopeSep: ",",
    clientIdParam: "client_key",
  },
  yt: {
    authUrl: GOOGLE_AUTH,
    tokenUrl: GOOGLE_TOKEN,
    scopes: ["https://www.googleapis.com/auth/youtube.upload", "https://www.googleapis.com/auth/youtube.readonly"],
    authExtra: { access_type: "offline", prompt: "consent", include_granted_scopes: "true" },
    envKeys: ["YT", "GOOGLE"],
  },
  rd: {
    authUrl: "https://www.reddit.com/api/v1/authorize",
    tokenUrl: "https://www.reddit.com/api/v1/access_token",
    scopes: ["identity", "submit", "mysubreddits"],
    tokenAuth: "basic",
    authExtra: { duration: "permanent" },
  },
  tu: {
    authUrl: "https://www.tumblr.com/oauth2/authorize",
    tokenUrl: "https://api.tumblr.com/v2/oauth2/token",
    scopes: ["basic", "write", "offline_access"],
  },
  // Snapchat: Public Profile API. Snap allow-lists the app (send them the client id).
  sn: {
    authUrl: "https://accounts.snapchat.com/login/oauth2/authorize",
    tokenUrl: "https://accounts.snapchat.com/login/oauth2/access_token",
    scopes: ["snapchat-profile-api"],
  },
  // Blogger: a Google sign-in with the Blogger scope. Its own app (OAUTH_BG_*) or the
  // shared Google one (OAUTH_GOOGLE_*), with the Blogger API switched on.
  bg: {
    authUrl: GOOGLE_AUTH,
    tokenUrl: GOOGLE_TOKEN,
    scopes: ["https://www.googleapis.com/auth/blogger"],
    authExtra: { access_type: "offline", prompt: "consent", include_granted_scopes: "true" },
    envKeys: ["BG", "GOOGLE"],
  },
  vk: {
    authUrl: `${VK_ID_HOST}/authorize`,
    tokenUrl: `${VK_ID_HOST}/oauth2/auth`,
    scopes: ["wall", "photos", "video"],
    pkce: true,
  },
};

/**
 * True for a value that was left as a placeholder in the host's settings
 * ("paste-value-here", "changeme", "<your id>", "TODO"...). Such a value counts as
 * not set, so the network shows as coming soon instead of failing at sign-in.
 */
export function isPlaceholder(v: string | undefined | null): boolean {
  const s = (v ?? "").trim().toLowerCase();
  if (!s) return true;
  if (/^<.*>$/.test(s) || /^\$\{.*\}$/.test(s)) return true;
  if (/^(x+|\.+|-+|\*+|0+)$/.test(s)) return true;
  if (["todo", "tbd", "none", "null", "undefined", "changeme", "change-me", "placeholder", "your-key", "your-secret", "your-client-id", "your-client-secret"].includes(s)) return true;
  return /paste[-_ ]?(your[-_ ]?)?(value|key|id|secret|token|here)|^your[-_ ]|replace[-_ ]?me|fill[-_ ]?me/.test(s);
}

function envValue(keys: string[], suffix: "CLIENT_ID" | "CLIENT_SECRET"): string {
  for (const k of keys) {
    const v = process.env[`OAUTH_${k}_${suffix}`];
    if (v && !isPlaceholder(v)) return v.trim();
  }
  return "";
}

// ---- Meta's networks (Facebook, Instagram, Threads) ----
// All three run on one Meta developer app, and Meta must verify the business
// before SocioPost can post for customers. Until then they show as "Coming soon"
// and can't be connected. Set META_ENABLED=true on the host to switch them back on.
export const META_PLATFORMS = ["fb", "ig", "th"];

export function metaEnabled(): boolean {
  return (process.env.META_ENABLED || "").trim().toLowerCase() === "true";
}

/** Why a sign-in network is held back even if its keys are set, or null. */
export function pausedReason(platform: string): "meta_review" | null {
  return META_PLATFORMS.includes(platform) && !metaEnabled() ? "meta_review" : null;
}

/** The env-name stems a platform reads, most specific first (e.g. ["FB","META"]). */
export function envNamesFor(platform: string): string[] {
  const base = PROVIDERS[platform];
  if (!base) return [];
  return base.envKeys ?? [platform.toUpperCase()];
}

export function getProviderConfig(platform: string): OAuthProviderConfig | null {
  const base = PROVIDERS[platform];
  if (!base) return null;
  const keys = envNamesFor(platform);
  const { envKeys: _ignored, ...rest } = base;
  let clientId = envValue(keys, "CLIENT_ID");
  let clientSecret = envValue(keys, "CLIENT_SECRET");
  // YouTube can reuse the "Sign in with Google" client (same Google project, with
  // the YouTube Data API on and /api/oauth/yt/callback as a redirect URI).
  if (platform === "yt" && !clientId) {
    const id = process.env.GOOGLE_SIGNIN_CLIENT_ID;
    const secret = process.env.GOOGLE_SIGNIN_CLIENT_SECRET;
    clientId = isPlaceholder(id) ? "" : (id as string).trim();
    clientSecret = isPlaceholder(secret) ? "" : (secret as string).trim();
  }
  return { ...rest, clientId, clientSecret };
}

/** True when the developer-app credentials are set. VK ID needs only the app id. */
export function hasKeys(platform: string): boolean {
  const c = getProviderConfig(platform);
  if (!c || !c.clientId) return false;
  return platform === "vk" ? true : Boolean(c.clientSecret);
}

/** True when customers can connect this sign-in network now: keys set and not held back. */
export function isConfigured(platform: string): boolean {
  return !pausedReason(platform) && hasKeys(platform);
}

export function appUrl(): string {
  return (process.env.APP_URL || "http://localhost:4000").replace(/\/$/, "");
}

export function redirectUri(platform: string): string {
  return `${appUrl()}/api/oauth/${platform}/callback`;
}

/** Build the provider's authorize URL. */
export function buildAuthorizeUrl(platform: string, conf: OAuthProviderConfig, state: string, codeChallenge?: string): string {
  const params = new URLSearchParams({
    response_type: "code",
    [conf.clientIdParam ?? "client_id"]: conf.clientId,
    redirect_uri: redirectUri(platform),
    scope: conf.scopes.join(conf.scopeSep ?? " "),
    state,
    ...(conf.authExtra || {}),
  });
  if (conf.pkce && codeChallenge) {
    params.set("code_challenge", codeChallenge);
    params.set("code_challenge_method", "S256");
  }
  return `${conf.authUrl}?${params.toString()}`;
}

/**
 * POST a form to a provider's token endpoint with the client credentials placed
 * where that provider expects them. Returns parsed JSON or throws with the reason.
 */
export async function tokenRequest(conf: OAuthProviderConfig, fields: Record<string, string>): Promise<any> {
  const body = new URLSearchParams(fields);
  const headers: Record<string, string> = {
    "Content-Type": "application/x-www-form-urlencoded",
    Accept: "application/json",
    "User-Agent": "SocioPost/1.0",
  };
  if (conf.tokenAuth === "basic") {
    headers.Authorization = `Basic ${Buffer.from(`${conf.clientId}:${conf.clientSecret}`).toString("base64")}`;
    if (conf.bodyClientId && !body.has("client_id")) body.set("client_id", conf.clientId);
  } else {
    body.set(conf.clientIdParam ?? "client_id", conf.clientId);
    if (conf.clientSecret) body.set("client_secret", conf.clientSecret);
  }
  const res = await fetch(conf.tokenUrl, { method: "POST", headers, body });
  const text = await res.text();
  let data: any = {};
  try {
    data = JSON.parse(text);
  } catch {
    data = { raw: text.slice(0, 300) };
  }
  // TikTok and VK can answer 200 with an error field.
  if (!res.ok || data.error) {
    const msg = data.error_description || data.error?.message || data.error || data.message || res.status;
    throw new Error(`token endpoint ${res.status}: ${typeof msg === "string" ? msg : JSON.stringify(msg)}`);
  }
  return data;
}
