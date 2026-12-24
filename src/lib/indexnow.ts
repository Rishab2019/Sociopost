// IndexNow: tells Bing (and the other engines that share IndexNow, such as Yandex,
// Seznam and Naver) the moment a public page is added, changed or taken down, so
// they don't wait for their next crawl. Google does not use IndexNow; it reads
// /sitemap.xml instead.
//
// Set INDEXNOW_KEY (8 to 128 letters, digits or dashes). The key is public by
// design: it is served at /<key>.txt so the engines can check the site owns it.

import { createHash } from "node:crypto";
import { logger } from "./logger";
import { siteOrigin } from "./seo";

export const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
const MAX_URLS = 10_000; // IndexNow's limit per request

/** The configured key, or "" when it's missing or not a valid IndexNow key. */
export function indexNowKey(raw: string | undefined): string {
  const k = (raw ?? "").trim();
  return /^[A-Za-z0-9-]{8,128}$/.test(k) ? k : "";
}

/** Only real public sites: IndexNow refuses localhost and private addresses. */
export function canSubmitFor(origin: string): boolean {
  try {
    const u = new URL(origin);
    return u.protocol === "https:" && !/^(localhost|127\.|10\.|192\.168\.|0\.0\.0\.0)/.test(u.hostname) && u.hostname.includes(".");
  } catch {
    return false;
  }
}

/** Absolute, de-duplicated URLs on this site's own host (others are dropped). */
export function sameHostUrls(origin: string, urls: string[]): string[] {
  const host = new URL(origin).host;
  const out = new Set<string>();
  for (const raw of urls) {
    try {
      const u = new URL(raw, origin);
      if (u.host === host && (u.protocol === "https:" || u.protocol === "http:")) out.add(u.toString());
    } catch {
      /* skip bad URLs */
    }
  }
  return [...out].slice(0, MAX_URLS);
}

export function indexNowPayload(origin: string, key: string, urls: string[]) {
  return { host: new URL(origin).host, key, keyLocation: `${origin}/${key}.txt`, urlList: sameHostUrls(origin, urls) };
}

/** A short fingerprint of a URL list (with last-changed dates), to skip re-sending an unchanged site. */
export function listFingerprint(entries: string[]): string {
  return createHash("sha256").update([...entries].sort().join("\n")).digest("hex").slice(0, 32);
}

export interface IndexNowResult {
  ok: boolean;
  status: number;
  sent: number;
  at: string;
  error?: string;
}

let last: IndexNowResult | null = null;
/** The latest submission since the server started (for Admin). */
export const lastIndexNow = () => last;

/** IndexNow answers 200 or 202 when it accepted the list. */
export const accepted = (status: number) => status === 200 || status === 202;

export async function submitIndexNow(
  origin: string,
  key: string,
  urls: string[],
  fetchImpl: typeof fetch = fetch,
): Promise<IndexNowResult> {
  const at = new Date().toISOString();
  if (!key) return (last = { ok: false, status: 0, sent: 0, at, error: "INDEXNOW_KEY is not set" });
  if (!canSubmitFor(origin)) return (last = { ok: false, status: 0, sent: 0, at, error: `not a public https site (${origin})` });
  const payload = indexNowPayload(origin, key, urls);
  if (!payload.urlList.length) return (last = { ok: false, status: 0, sent: 0, at, error: "no pages to send" });
  let result: IndexNowResult;
  try {
    const res = await fetchImpl(INDEXNOW_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15_000),
    });
    const ok = accepted(res.status);
    result = { ok, status: res.status, sent: payload.urlList.length, at, error: ok ? undefined : `IndexNow answered ${res.status}` };
  } catch (err) {
    result = { ok: false, status: 0, sent: 0, at, error: String((err as Error)?.message || err) };
  }
  const fields = { sent: result.sent, status: result.status, error: result.error };
  if (result.ok) logger.info(fields, "IndexNow submission");
  else logger.warn(fields, "IndexNow submission");
  last = result;
  return result;
}

/** Fire and forget: never blocks or fails the request that changed the page. */
export function notifyIndexNow(urls: string[]): void {
  const key = indexNowKey(process.env.INDEXNOW_KEY);
  if (!key) return;
  submitIndexNow(siteOrigin(process.env.APP_URL), key, urls).catch(() => undefined);
}
