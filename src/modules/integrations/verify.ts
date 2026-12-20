// Check a pasted credential (bot token, app password, webhook...) works before we
// save it, and fill in the account's real name. A clear "no" from the network
// (401/403/404) blocks the connect; a network hiccup or rate limit doesn't.
import { AppError } from "../../middleware/error";
import { wpAuthHeader } from "./adapters/wordpress";
import { npubOf, parseSecretKey, publicKeyHex } from "../../lib/nostr";
import { oauth1Header, parseXKeys } from "./adapters/xkeys";
import { publicFetch, SafeFetchError } from "../../lib/safeFetch";
import { ghostToken } from "./adapters/ghost";
import { HASHNODE_GQL } from "./adapters/hashnode";

export interface ManualCredential {
  accessToken: string;
  externalId?: string;
  handle?: string;
  /** Server to connect to, for networks where it isn't the externalId (Matrix, Write.as). */
  server?: string;
  /** Username for a sign-in that is used once (Write.as). */
  username?: string;
}

export interface Verified {
  handle?: string;
  displayName?: string;
  externalId?: string;
  /** Non-secret connection details kept on the account (e.g. a Matrix homeserver). */
  meta?: Record<string, unknown>;
  /** A token to store in place of what was typed (e.g. a password used once to sign in). */
  accessToken?: string;
}

const host = (raw: string | undefined, what: string, fallback?: string): string => {
  const h = (raw || fallback || "").trim().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  if (!h) throw new AppError(400, `Enter ${what}`);
  assertPublicHttps(`https://${h}`, what.replace(/^your /, "").replace(/^\w/, (c) => c.toUpperCase()));
  return h;
};

const PRIVATE_HOST = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|0\.|\[?::1\]?$|\[?f[cd][0-9a-f]{2}:)/i;

/** Only public https addresses — we make server-side requests to these. */
export function assertPublicHttps(raw: string, what: string): URL {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    throw new AppError(400, `${what} isn't a valid web address`);
  }
  if (u.protocol !== "https:") throw new AppError(400, `${what} must start with https://`);
  if (PRIVATE_HOST.test(u.hostname) || u.hostname.endsWith(".internal") || u.hostname.endsWith(".local")) {
    throw new AppError(400, `${what} must be a public address`);
  }
  return u;
}

// typed = the host came from the customer (their server, site or webhook), so it
// must be a public address; fixed network APIs (Telegram, X...) use plain fetch.
async function probe(url: string, init: RequestInit = {}, typed = false): Promise<{ status: number; data: any } | null> {
  try {
    // publicFetch refuses private addresses (also after DNS) so a typed server name
    // can't point the server at its own network.
    const opts = { ...init, signal: AbortSignal.timeout(10_000) };
    const res = typed ? await publicFetch(url, opts) : await fetch(url, opts);
    let data: any = {};
    try {
      data = await res.json();
    } catch {
      /* not JSON */
    }
    return { status: res.status, data };
  } catch (e) {
    if (e instanceof SafeFetchError && (e.reason === "blocked_address" || e.reason === "invalid_url")) throw new AppError(400, e.message);
    return null; // unreachable right now — don't block on it
  }
}

const rejected = (r: { status: number } | null) => Boolean(r && [400, 401, 403, 404].includes(r.status));

export async function verifyManual(platformKey: string, c: ManualCredential): Promise<Verified> {
  switch (platformKey) {
    case "tg": {
      if (!c.externalId) throw new AppError(400, "Enter the channel or chat, e.g. @mychannel");
      const me = await probe(`https://api.telegram.org/bot${encodeURIComponent(c.accessToken)}/getMe`);
      if (rejected(me) || (me && me.data?.ok === false)) throw new AppError(400, "Telegram didn't accept that bot token. Copy it again from @BotFather.");
      const chat = await probe(`https://api.telegram.org/bot${encodeURIComponent(c.accessToken)}/getChat?chat_id=${encodeURIComponent(c.externalId)}`);
      if (chat && chat.data?.ok === false) throw new AppError(400, "The bot can't see that channel. Add the bot to the channel as an admin, then try again.");
      const title = chat?.data?.result?.title;
      return { displayName: title, handle: c.externalId };
    }
    case "ms": {
      const instance = (c.externalId || "").replace(/^https?:\/\//, "").replace(/\/$/, "");
      if (!instance) throw new AppError(400, "Enter your Mastodon instance, e.g. mastodon.social");
      assertPublicHttps(`https://${instance}`, "Instance");
      const r = await probe(`https://${instance}/api/v1/accounts/verify_credentials`, { headers: { Authorization: `Bearer ${c.accessToken}` } }, true);
      if (rejected(r)) throw new AppError(400, "Mastodon didn't accept that access token. Check it has the write scope.");
      const acct = r?.data?.acct;
      return { externalId: instance, handle: acct ? `@${acct}@${instance}` : c.handle, displayName: r?.data?.display_name };
    }
    case "px": {
      const instance = (c.externalId || "").replace(/^https?:\/\//, "").replace(/\/$/, "");
      if (!instance) throw new AppError(400, "Enter your Pixelfed server, e.g. pixelfed.social");
      assertPublicHttps(`https://${instance}`, "Server");
      const r = await probe(`https://${instance}/api/v1/accounts/verify_credentials`, { headers: { Authorization: `Bearer ${c.accessToken}`, Accept: "application/json" } }, true);
      if (rejected(r)) throw new AppError(400, "Pixelfed didn't accept that access token. Create a new one with write access and paste it again.");
      const acct = r?.data?.acct || r?.data?.username;
      return { externalId: instance, handle: acct ? `@${acct}@${instance}` : c.handle, displayName: r?.data?.display_name };
    }
    case "ns": {
      const secret = parseSecretKey(c.accessToken);
      if (!secret) throw new AppError(400, "That isn't a Nostr secret key. Paste the key that starts with nsec1.");
      const pub = publicKeyHex(secret);
      const npub = npubOf(pub);
      return { externalId: pub, handle: c.handle || `${npub.slice(0, 12)}…${npub.slice(-6)}`, displayName: npub };
    }
    case "wp": {
      if (!c.externalId) throw new AppError(400, "Enter your WordPress site address");
      const site = assertPublicHttps(c.externalId, "Site address").toString().replace(/\/$/, "");
      const r = await probe(`${site}/wp-json/wp/v2/users/me?context=edit`, { headers: { Authorization: wpAuthHeader(c.accessToken) } }, true);
      if (rejected(r)) throw new AppError(400, "WordPress didn't accept those details. Use an Application Password, and check the site address.");
      return { externalId: site, displayName: r?.data?.name };
    }
    case "dc": {
      const u = assertPublicHttps(c.accessToken, "Webhook URL");
      if (!/(^|\.)discord(app)?\.com$/i.test(u.hostname) || !u.pathname.startsWith("/api/webhooks/")) {
        throw new AppError(400, "That isn't a Discord webhook URL. Copy it from Channel settings → Integrations → Webhooks.");
      }
      const r = await probe(u.toString(), {}, true);
      if (rejected(r)) throw new AppError(400, "Discord says that webhook doesn't exist. Create a new one and paste its URL.");
      return { displayName: r?.data?.name };
    }
    case "ln": {
      const r = await probe("https://api.line.me/v2/bot/info", { headers: { Authorization: `Bearer ${c.accessToken}` } });
      if (rejected(r)) throw new AppError(400, "LINE didn't accept that channel access token.");
      return { displayName: r?.data?.displayName, handle: r?.data?.basicId };
    }
    case "md": {
      const r = await probe("https://api.medium.com/v1/me", { headers: { Authorization: `Bearer ${c.accessToken}`, Accept: "application/json" } });
      if (rejected(r) || !r?.data?.data?.id) throw new AppError(400, "Medium didn't accept that integration token.");
      return { externalId: r.data.data.id, handle: `@${r.data.data.username}`, displayName: r.data.data.name };
    }
    case "tw": {
      const keys = parseXKeys(c.accessToken);
      if (!keys) throw new AppError(400, "Enter all four X keys: API Key, API Key Secret, Access Token and Access Token Secret.");
      const url = "https://api.x.com/2/users/me";
      const r = await probe(url, { headers: { Authorization: oauth1Header("GET", url, keys) } });
      if (r && r.status === 401) {
        throw new AppError(400, "X didn't accept those keys. Copy all four again from your app's Keys and tokens page, and create the Access Token after setting the app to Read and write.");
      }
      if (r && r.status === 403) {
        throw new AppError(400, "X refused the request. Check that the app is inside a Project and that your X developer account has API credit.");
      }
      const u = r?.data?.data;
      if (!u?.id) throw new AppError(502, "Couldn't reach X to check those keys. Try again in a minute.");
      return { externalId: String(u.id), handle: `@${u.username}`, displayName: u.name };
    }
    case "mk": {
      const server = host(c.externalId, "your Misskey server, e.g. misskey.io");
      const r = await probe(`https://${server}/api/i`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ i: c.accessToken }) }, true);
      if (rejected(r)) throw new AppError(400, "Misskey didn't accept that access token. Create one under Settings → API with permission to compose notes and upload to Drive.");
      const u = r?.data?.username;
      return { externalId: server, handle: u ? `@${u}@${server}` : c.handle, displayName: r?.data?.name || u };
    }
    case "sl": {
      const u = assertPublicHttps(c.accessToken, "Webhook URL");
      if (u.hostname !== "hooks.slack.com" || !u.pathname.startsWith("/services/")) {
        throw new AppError(400, "That isn't a Slack incoming webhook URL. It starts with https://hooks.slack.com/services/.");
      }
      // An empty message is refused with "no_text" by a real webhook and "no_service"
      // or "invalid_token" by one that doesn't exist, so nothing is posted.
      let body = "";
      try {
        const res = await publicFetch(u.toString(), { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}", signal: AbortSignal.timeout(10_000) });
        body = (await res.text()).trim();
      } catch {
        /* unreachable right now: don't block */
      }
      if (/no_service|invalid_token|channel_not_found|channel_is_archived|team_disabled/.test(body)) {
        throw new AppError(400, "Slack says that webhook doesn't work any more. Create a new incoming webhook and paste its URL.");
      }
      return { displayName: c.handle || "Slack channel", handle: c.handle || "Slack channel" };
    }
    case "mx": {
      const hs = host(c.server, "your Matrix server, e.g. matrix.org", "matrix.org");
      const auth = { Authorization: `Bearer ${c.accessToken}` };
      const who = await probe(`https://${hs}/_matrix/client/v3/account/whoami`, { headers: auth }, true);
      if (rejected(who)) throw new AppError(400, "Matrix didn't accept that access token. Copy it again from Settings → Help & About → Access token.");
      let room = (c.externalId || "").trim();
      if (!room) throw new AppError(400, "Enter the room, e.g. #news:matrix.org");
      if (room.startsWith("#")) {
        const d = await probe(`https://${hs}/_matrix/client/v3/directory/room/${encodeURIComponent(room)}`, { headers: auth }, true);
        if (!d?.data?.room_id) throw new AppError(400, `Couldn't find the room ${room}. Use its address, e.g. #news:matrix.org, or its id.`);
        room = String(d.data.room_id);
      }
      if (!room.startsWith("!")) throw new AppError(400, "Enter the room address (#name:server) or id (!id:server).");
      const joined = await probe(`https://${hs}/_matrix/client/v3/joined_rooms`, { headers: auth }, true);
      const rooms: string[] = joined?.data?.joined_rooms || [];
      if (joined && joined.status === 200 && !rooms.includes(room)) throw new AppError(400, "This account isn't in that room. Join it in your Matrix app first.");
      const user = who?.data?.user_id;
      return { externalId: room, handle: (c.externalId || room).trim(), displayName: user, meta: { homeserver: hs } };
    }
    case "mm": {
      const u = assertPublicHttps(c.accessToken, "Webhook URL");
      if (!/\/hooks\/[a-z0-9]{20,}$/i.test(u.pathname)) throw new AppError(400, "That isn't a Mattermost incoming webhook URL. It looks like https://your-server/hooks/xxxxxxxx.");
      return { displayName: `Mattermost · ${u.hostname}`, handle: u.hostname };
    }
    case "mt": {
      const u = assertPublicHttps(c.accessToken, "Workflow URL");
      if (!/(\.logic\.azure\.com|\.powerplatform\.com|\.powerautomate\.com)$/i.test(u.hostname)) {
        throw new AppError(400, "That isn't a Teams workflow URL. In Teams, add the workflow \"Post to a channel when a webhook request is received\" and copy its URL.");
      }
      return { displayName: c.handle || "Teams channel", handle: c.handle || "Teams channel" };
    }
    case "gh": {
      if (!c.externalId) throw new AppError(400, "Enter your Ghost site address");
      const site = assertPublicHttps(c.externalId, "Site address").origin;
      const token = ghostToken(c.accessToken);
      if (!token) throw new AppError(400, "That isn't a Ghost Admin API key. Copy the Admin API key (it has a colon in the middle) from Settings → Integrations.");
      const r = await probe(`${site}/ghost/api/admin/site/`, { headers: { Authorization: `Ghost ${token}`, "Accept-Version": "v5.0" } }, true);
      if (rejected(r)) throw new AppError(400, "Ghost didn't accept that Admin API key. Check the key and the site address.");
      return { externalId: site, displayName: r?.data?.site?.title, handle: new URL(site).host };
    }
    case "dv": {
      const r = await probe("https://dev.to/api/users/me", { headers: { "api-key": c.accessToken, Accept: "application/vnd.forem.api-v1+json", "User-Agent": "SocioPost/1.0" } });
      if (rejected(r)) throw new AppError(400, "DEV didn't accept that API key. Generate one under Settings → Extensions → DEV Community API Keys.");
      const u = r?.data?.username;
      return { externalId: u ? String(r?.data?.id ?? u) : undefined, handle: u ? `@${u}` : c.handle, displayName: r?.data?.name };
    }
    case "hn": {
      const q = "query { me { username name publications(first: 20) { edges { node { id title url } } } } }";
      const r = await probe(HASHNODE_GQL, { method: "POST", headers: { Authorization: c.accessToken, "Content-Type": "application/json" }, body: JSON.stringify({ query: q }) });
      const me = r?.data?.data?.me;
      if (rejected(r) || (r && !me)) throw new AppError(400, "Hashnode didn't accept that token. Generate a personal access token under Account settings → Developer.");
      if (!me) throw new AppError(502, "Couldn't reach Hashnode to check that token. Try again in a minute.");
      const pubs: any[] = (me.publications?.edges || []).map((e: any) => e.node);
      if (!pubs.length) throw new AppError(400, "This Hashnode account has no blog yet. Create one, then connect again.");
      const want = (c.externalId || "").trim().replace(/^https?:\/\//, "").replace(/\/$/, "").toLowerCase();
      const pub = want ? pubs.find((p) => String(p.url || "").toLowerCase().includes(want) || p.id === want) : pubs[0];
      if (!pub) throw new AppError(400, `Couldn't find the blog ${want} on this account. Leave it empty to use your first blog.`);
      return { externalId: String(pub.id), handle: String(pub.url || "").replace(/^https?:\/\//, "") || `@${me.username}`, displayName: pub.title || me.name };
    }
    case "wf": {
      const server = host(c.server, "your WriteFreely server", "write.as");
      const api = server === "write.as" ? "https://write.as/api" : `https://${server}/api`;
      const user = (c.username || "").trim();
      if (!user) throw new AppError(400, "Enter your username");
      const r = await probe(`${api}/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ alias: user, pass: c.accessToken }) }, true);
      const token = r?.data?.data?.access_token;
      if (rejected(r) || (r && !token)) throw new AppError(400, "Write.as didn't accept that username and password.");
      if (!token) throw new AppError(502, `Couldn't reach ${server}. Check the server name.`);
      const alias = r?.data?.data?.user?.username || user;
      return { externalId: server, handle: server === "write.as" ? `write.as/${alias}` : `${server}/${alias}`, displayName: alias, accessToken: String(token), meta: { collection: alias } };
    }
    default:
      return {};
  }
}
