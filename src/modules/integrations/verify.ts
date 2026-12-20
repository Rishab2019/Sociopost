// Check a pasted credential (bot token, app password, webhook...) works before we
// save it, and fill in the account's real name. A clear "no" from the network
// (401/403/404) blocks the connect; a network hiccup or rate limit doesn't.
import { AppError } from "../../middleware/error";
import { wpAuthHeader } from "./adapters/wordpress";
import { npubOf, parseSecretKey, publicKeyHex } from "../../lib/nostr";
import { oauth1Header, parseXKeys } from "./adapters/xkeys";
import { publicFetch, SafeFetchError } from "../../lib/safeFetch";

export interface ManualCredential {
  accessToken: string;
  externalId?: string;
  handle?: string;
}

export interface Verified {
  handle?: string;
  displayName?: string;
  externalId?: string;
}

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
    default:
      return {};
  }
}
