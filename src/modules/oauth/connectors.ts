// Per-network steps around the standard OAuth2 code exchange:
//   1) exchangeCode  — trade the code for tokens (plus PKCE / device id / long-lived upgrade)
//   2) listTargets   — find what this sign-in can publish to (Pages, boards, blogs, channels…)
// Each target becomes one SocialAccount. When there's more than one, the user picks.
import { META_GRAPH, THREADS_GRAPH, THREADS_GRAPH_HOST } from "../../lib/networkHosts";
import { OAuthProviderConfig, redirectUri, tokenRequest } from "./providers";

export interface TokenSet {
  accessToken: string;
  refreshToken?: string | null;
  expiresIn?: number | null; // seconds
  raw?: any;
}

export interface ConnectTarget {
  id: string; // stored as SocialAccount.externalId (page id, URN, board id, subreddit…)
  name: string; // shown to the user
  handle: string; // stored as SocialAccount.handle
  accessToken: string;
  refreshToken?: string | null;
  expiresAt?: Date | null;
  meta?: Record<string, unknown>;
}

export interface ExchangeContext {
  code: string;
  codeVerifier?: string | null;
  deviceId?: string | null; // VK ID sends this to the callback
  state: string;
}

const GRAPH = META_GRAPH;
const UA = "SocioPost/1.0";

async function getJson(url: string, init: RequestInit = {}): Promise<any> {
  const res = await fetch(url, { ...init, headers: { Accept: "application/json", "User-Agent": UA, ...(init.headers || {}) } });
  const text = await res.text();
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    data = { raw: text.slice(0, 300) };
  }
  if (!res.ok || data?.error) {
    const msg = data?.error?.message || data?.error_description || data?.message || data?.error || res.status;
    throw new Error(`${new URL(url).host} ${res.status}: ${typeof msg === "string" ? msg : JSON.stringify(msg)}`);
  }
  return data;
}

function bearer(token: string) {
  return { Authorization: `Bearer ${token}` };
}

function expiryFrom(seconds?: number | null): Date | null {
  return seconds ? new Date(Date.now() + Number(seconds) * 1000) : null;
}

// ---------------------------------------------------------------- exchange

export async function exchangeCode(platform: string, conf: OAuthProviderConfig, ctx: ExchangeContext): Promise<TokenSet> {
  const fields: Record<string, string> = {
    grant_type: "authorization_code",
    code: ctx.code,
    redirect_uri: redirectUri(platform),
  };
  if (conf.pkce && ctx.codeVerifier) fields.code_verifier = ctx.codeVerifier;
  if (platform === "vk") {
    if (!ctx.deviceId) throw new Error("VK did not send a device id");
    fields.device_id = ctx.deviceId;
    fields.state = ctx.state;
  }
  const d = await tokenRequest(conf, fields);
  let set: TokenSet = {
    accessToken: d.access_token,
    refreshToken: d.refresh_token ?? null,
    expiresIn: d.expires_in ? Number(d.expires_in) : null,
    raw: d,
  };
  if (!set.accessToken) throw new Error("no access token returned");

  // Meta: swap the 1-hour user token for a ~60-day one; Page tokens derived from it don't expire.
  if (platform === "fb" || platform === "ig") {
    const q = new URLSearchParams({
      grant_type: "fb_exchange_token",
      client_id: conf.clientId,
      client_secret: conf.clientSecret,
      fb_exchange_token: set.accessToken,
    });
    const ll = await getJson(`${GRAPH}/oauth/access_token?${q}`);
    if (ll.access_token) set = { accessToken: ll.access_token, refreshToken: null, expiresIn: ll.expires_in ?? null, raw: d };
  }
  // Threads: swap the 1-hour token for a 60-day one (refreshable before it lapses).
  if (platform === "th") {
    const q = new URLSearchParams({ grant_type: "th_exchange_token", client_secret: conf.clientSecret, access_token: set.accessToken });
    const ll = await getJson(`${THREADS_GRAPH_HOST}/access_token?${q}`);
    if (ll.access_token) set = { accessToken: ll.access_token, refreshToken: null, expiresIn: ll.expires_in ?? null, raw: d };
  }
  return set;
}

// ----------------------------------------------------------------- targets

function base(t: TokenSet): Pick<ConnectTarget, "accessToken" | "refreshToken" | "expiresAt"> {
  return { accessToken: t.accessToken, refreshToken: t.refreshToken ?? null, expiresAt: expiryFrom(t.expiresIn) };
}

export async function listTargets(platform: string, t: TokenSet, extra: { deviceId?: string | null } = {}): Promise<ConnectTarget[]> {
  switch (platform) {
    case "fb": {
      const d = await getJson(`${GRAPH}/me/accounts?fields=id,name,username,access_token&limit=100&access_token=${encodeURIComponent(t.accessToken)}`);
      return (d.data || [])
        .filter((p: any) => p.access_token)
        .map((p: any) => ({
          id: String(p.id),
          name: p.name,
          handle: p.username ? `@${p.username}` : p.name,
          accessToken: p.access_token, // Page token: doesn't expire when made from a long-lived user token
          refreshToken: null,
          expiresAt: null,
          meta: { kind: "page" },
        }));
    }
    case "ig": {
      const d = await getJson(
        `${GRAPH}/me/accounts?fields=id,name,access_token,instagram_business_account{id,username,name}&limit=100&access_token=${encodeURIComponent(t.accessToken)}`,
      );
      return (d.data || [])
        .filter((p: any) => p.instagram_business_account?.id && p.access_token)
        .map((p: any) => {
          const ig = p.instagram_business_account;
          return {
            id: String(ig.id),
            name: ig.name || ig.username || p.name,
            handle: ig.username ? `@${ig.username}` : p.name,
            accessToken: p.access_token,
            refreshToken: null,
            expiresAt: null,
            meta: { pageId: String(p.id) },
          };
        });
    }
    case "th": {
      const d = await getJson(`${THREADS_GRAPH}/me?fields=id,username,name&access_token=${encodeURIComponent(t.accessToken)}`);
      return [{ id: String(d.id), name: d.name || d.username, handle: `@${d.username}`, ...base(t) }];
    }
    case "li": {
      const d = await getJson("https://api.linkedin.com/v2/userinfo", { headers: bearer(t.accessToken) });
      return [{ id: `urn:li:person:${d.sub}`, name: d.name || "LinkedIn profile", handle: d.name || "LinkedIn", ...base(t) }];
    }
    case "tw": {
      const d = await getJson("https://api.x.com/2/users/me", { headers: bearer(t.accessToken) });
      return [{ id: String(d.data.id), name: d.data.name, handle: `@${d.data.username}`, ...base(t) }];
    }
    case "tk": {
      const d = await getJson("https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name,username", { headers: bearer(t.accessToken) });
      const u = d.data?.user || {};
      const openId = u.open_id || t.raw?.open_id;
      return [{ id: String(openId), name: u.display_name || u.username || "TikTok", handle: u.username ? `@${u.username}` : u.display_name || "TikTok", ...base(t) }];
    }
    case "yt": {
      const d = await getJson("https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true", { headers: bearer(t.accessToken) });
      return (d.items || []).map((c: any) => ({
        id: String(c.id),
        name: c.snippet?.title || "YouTube channel",
        handle: c.snippet?.customUrl || c.snippet?.title || "YouTube",
        ...base(t),
      }));
    }
    case "pi": {
      const me = await getJson("https://api.pinterest.com/v5/user_account", { headers: bearer(t.accessToken) });
      const boards = await getJson("https://api.pinterest.com/v5/boards?page_size=100", { headers: bearer(t.accessToken) });
      return (boards.items || []).map((b: any) => ({
        id: String(b.id),
        name: `${b.name}${me.username ? ` (@${me.username})` : ""}`,
        handle: me.username ? `@${me.username} · ${b.name}` : b.name,
        ...base(t),
      }));
    }
    case "rd": {
      const h = { ...bearer(t.accessToken) };
      const me = await getJson("https://oauth.reddit.com/api/v1/me", { headers: h });
      const out: ConnectTarget[] = [
        { id: `u_${me.name}`, name: `Your profile (u/${me.name})`, handle: `u/${me.name}`, ...base(t), meta: { user: me.name } },
      ];
      try {
        const subs = await getJson("https://oauth.reddit.com/subreddits/mine/subscriber?limit=100", { headers: h });
        for (const c of subs.data?.children || []) {
          const n = c.data?.display_name;
          if (n && !n.startsWith("u_")) out.push({ id: n, name: `r/${n}`, handle: `u/${me.name} → r/${n}`, ...base(t), meta: { user: me.name } });
        }
      } catch {
        /* profile alone is still connectable */
      }
      return out;
    }
    case "tu": {
      const d = await getJson("https://api.tumblr.com/v2/user/info", { headers: bearer(t.accessToken) });
      return (d.response?.user?.blogs || []).map((b: any) => ({
        id: String(b.name),
        name: b.title || b.name,
        handle: `${b.name}.tumblr.com`,
        ...base(t),
      }));
    }
    case "vk": {
      const userId = t.raw?.user_id ? String(t.raw.user_id) : "";
      let name = "VK profile";
      try {
        const q = new URLSearchParams({ access_token: t.accessToken, v: "5.199" });
        const d = await getJson(`https://api.vk.com/method/users.get?${q}`);
        const u = d.response?.[0];
        if (u) name = `${u.first_name ?? ""} ${u.last_name ?? ""}`.trim() || name;
      } catch {
        /* name is cosmetic */
      }
      return [{ id: userId, name, handle: name, ...base(t), meta: { deviceId: extra.deviceId ?? null } }];
    }
    case "sn": {
      const d = await getJson("https://businessapi.snapchat.com/v1/public_profiles/my_profile", { headers: bearer(t.accessToken) });
      const p = d.public_profile || d.public_profiles?.[0]?.public_profile;
      if (!p?.id) return [];
      return [{ id: String(p.id), name: p.display_name || p.snap_user_name || "Snapchat", handle: p.snap_user_name ? `@${p.snap_user_name}` : p.display_name || "Snapchat", ...base(t) }];
    }
    case "bg": {
      const d = await getJson("https://www.googleapis.com/blogger/v3/users/self/blogs", { headers: bearer(t.accessToken) });
      return (d.items || []).map((b: any) => {
        let host = b.name || "Blogger";
        try {
          host = new URL(b.url).host;
        } catch {
          /* keep name */
        }
        return { id: String(b.id), name: b.name || host, handle: host, ...base(t) };
      });
    }
    default:
      return [];
  }
}

/** What the user is told when a sign-in worked but there's nothing to publish to. */
export function noTargetsReason(platform: string): string {
  switch (platform) {
    case "fb":
      return "No Facebook Pages were shared. Pick at least one Page when Facebook asks.";
    case "ig":
      return "No Instagram professional account was found. Switch Instagram to a Business or Creator account and link it to a Facebook Page.";
    case "yt":
      return "This Google account has no YouTube channel yet.";
    case "pi":
      return "Create a Pinterest board first, then connect again.";
    case "tu":
      return "No Tumblr blogs were found on this account.";
    case "sn":
      return "This Snapchat account has no Public Profile. Turn on a Public Profile in Snapchat, then connect again.";
    case "bg":
      return "This Google account has no Blogger blog yet. Create one at blogger.com, then connect again.";
    default:
      return "Nothing to publish to was found on this account.";
  }
}
