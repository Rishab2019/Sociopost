// Sends every public page (the same list as /sitemap.xml) to IndexNow, so Bing
// and the other IndexNow engines learn about the whole site at once. Runs after
// each start-up, but only when the page list or a page's last change differs from
// what was last sent; Admin > News & Blog can send it again by hand.

import { PUBLIC_PAGES, siteOrigin } from "../../lib/seo";
import { indexNowKey, listFingerprint, submitIndexNow, type IndexNowResult } from "../../lib/indexnow";
import { logger } from "../../lib/logger";
import { sitemapArticles } from "./content.service";

const FINGERPRINT_KEY = "indexnow:sitemap-fingerprint";

async function withTimeout<T>(p: Promise<T>, ms = 3000): Promise<T | undefined> {
  return Promise.race([p, new Promise<undefined>((r) => setTimeout(() => r(undefined), ms))]).catch(() => undefined);
}

/** Absolute URLs of every page in the sitemap, plus a fingerprint of the list and its dates. */
export async function sitemapUrls(origin = siteOrigin(process.env.APP_URL)): Promise<{ urls: string[]; fingerprint: string }> {
  const articles = await sitemapArticles().catch(() => []);
  const entries = [
    ...PUBLIC_PAGES.map((p) => ({ path: p.path, lastmod: "" })),
    ...articles.map((a) => ({ path: a.path, lastmod: a.lastmod.toISOString() })),
  ];
  return {
    urls: entries.map((e) => origin + e.path),
    fingerprint: listFingerprint(entries.map((e) => `${e.path} ${e.lastmod}`)),
  };
}

export async function sendAllPages(opts: { onlyIfChanged: boolean }): Promise<IndexNowResult & { skipped?: boolean }> {
  const origin = siteOrigin(process.env.APP_URL);
  const key = indexNowKey(process.env.INDEXNOW_KEY);
  const { urls, fingerprint } = await sitemapUrls(origin);
  const { redis } = await import("../../lib/redis");
  if (opts.onlyIfChanged) {
    const prev = await withTimeout(redis.get(FINGERPRINT_KEY));
    if (prev === fingerprint) return { ok: true, status: 0, sent: 0, at: new Date().toISOString(), skipped: true };
  }
  const result = await submitIndexNow(origin, key, urls);
  if (result.ok) await withTimeout(redis.set(FINGERPRINT_KEY, fingerprint));
  return result;
}

/** On start-up: send the site once if it changed since the last send. Never throws. */
export function sendAllPagesOnStartup(): void {
  if (!indexNowKey(process.env.INDEXNOW_KEY)) return;
  setTimeout(() => {
    sendAllPages({ onlyIfChanged: true })
      .then((r) => { if (r.skipped) logger.info("IndexNow: site unchanged since the last send"); })
      .catch((err) => logger.warn({ err: String(err) }, "IndexNow start-up send failed"));
  }, 60_000);
}
