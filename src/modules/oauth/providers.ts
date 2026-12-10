// OAuth2 provider configuration. Client id/secret come from env (never hardcoded).
// Each network needs its own developer app; fill the envs you've been approved for.

export interface OAuthProviderConfig {
  authUrl: string;
  tokenUrl: string;
  scopes: string[];
  clientId: string;
  clientSecret: string;
  // Some providers (e.g. X) require PKCE; flagged so the flow adds a code challenge.
  pkce?: boolean;
  // Reddit requires HTTP Basic auth (client id/secret) on the token endpoint.
  basicAuth?: boolean;
  // Extra params appended to the authorize URL (e.g. Reddit's duration=permanent).
  authExtra?: Record<string, string>;
}

function cfg(platform: string): OAuthProviderConfig | null {
  const id = process.env[`OAUTH_${platform.toUpperCase()}_CLIENT_ID`] || "";
  const secret = process.env[`OAUTH_${platform.toUpperCase()}_CLIENT_SECRET`] || "";
  const map: Record<string, Omit<OAuthProviderConfig, "clientId" | "clientSecret">> = {
    li: { authUrl: "https://www.linkedin.com/oauth/v2/authorization", tokenUrl: "https://www.linkedin.com/oauth/v2/accessToken", scopes: ["w_member_social", "openid", "profile"] },
    fb: { authUrl: "https://www.facebook.com/v21.0/dialog/oauth", tokenUrl: "https://graph.facebook.com/v21.0/oauth/access_token", scopes: ["pages_manage_posts", "pages_read_engagement"] },
    ig: { authUrl: "https://www.facebook.com/v21.0/dialog/oauth", tokenUrl: "https://graph.facebook.com/v21.0/oauth/access_token", scopes: ["instagram_content_publish", "pages_show_list"] },
    pi: { authUrl: "https://www.pinterest.com/oauth/", tokenUrl: "https://api.pinterest.com/v5/oauth/token", scopes: ["boards:read", "pins:write"] },
    tw: { authUrl: "https://twitter.com/i/oauth2/authorize", tokenUrl: "https://api.twitter.com/2/oauth2/token", scopes: ["tweet.read", "tweet.write", "media.write", "users.read", "offline.access"], pkce: true },
    tk: { authUrl: "https://www.tiktok.com/v2/auth/authorize/", tokenUrl: "https://open.tiktokapis.com/v2/oauth/token/", scopes: ["video.publish"] },
    rd: { authUrl: "https://www.reddit.com/api/v1/authorize", tokenUrl: "https://www.reddit.com/api/v1/access_token", scopes: ["submit", "identity"], basicAuth: true, authExtra: { duration: "permanent" } },
    ms: { authUrl: "https://mastodon.social/oauth/authorize", tokenUrl: "https://mastodon.social/oauth/token", scopes: ["write:statuses", "read:accounts"] },
    tu: { authUrl: "https://www.tumblr.com/oauth2/authorize", tokenUrl: "https://api.tumblr.com/v2/oauth2/token", scopes: ["write", "offline_access", "basic"] },
    vk: { authUrl: "https://id.vk.com/authorize", tokenUrl: "https://id.vk.com/oauth2/auth", scopes: ["wall", "offline"], pkce: true },
  };
  const base = map[platform];
  if (!base) return null;
  return { ...base, clientId: id, clientSecret: secret };
}

export function getProviderConfig(platform: string): OAuthProviderConfig | null {
  return cfg(platform);
}

export function appUrl(): string {
  return process.env.APP_URL || "http://localhost:4000";
}
