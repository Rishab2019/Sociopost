// Pure decisions for automations, kept apart from the database so they can be tested.

export const EVERGREEN_DAYS_DEFAULT = 7;
export const EVERGREEN_DAYS_MIN = 1;
export const EVERGREEN_DAYS_MAX = 60;
export const FEED_ITEMS_PER_RUN = 3;

export interface FeedItem { link?: string; title?: string }

/**
 * Which feed items to post. The first time a feed is read, every item already in
 * it is only remembered, so connecting a blog doesn't post its old articles; after
 * that, up to three new items per run, oldest first.
 */
export function newFeedItems(items: FeedItem[], seen: string[] | undefined): { post: FeedItem[]; seen: string[] } {
  const withLinks = items.filter((i) => typeof i.link === "string" && i.link);
  if (!seen) return { post: [], seen: withLinks.map((i) => i.link!).slice(0, 200) };
  const known = new Set(seen);
  const fresh = withLinks.filter((i) => !known.has(i.link!)).slice(0, FEED_ITEMS_PER_RUN).reverse();
  const next = [...seen, ...fresh.map((i) => i.link!)].slice(-200);
  return { post: fresh, seen: next };
}

/** The text posted for a feed item: its title and link. */
export function feedPostText(item: FeedItem): string {
  return [String(item.title || "").trim(), item.link].filter(Boolean).join("\n\n");
}

/** Days between evergreen re-shares, kept within sensible bounds. */
export function evergreenDays(v: unknown): number {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return EVERGREEN_DAYS_DEFAULT;
  return Math.min(EVERGREEN_DAYS_MAX, Math.max(EVERGREEN_DAYS_MIN, n));
}

/** Whether an evergreen re-share is due. */
export function evergreenDue(lastPostedAt: string | undefined, days: number, now = Date.now()): boolean {
  if (!lastPostedAt) return true;
  const t = Date.parse(lastPostedAt);
  return !Number.isFinite(t) || now - t >= days * 864e5;
}

/**
 * The next published post to re-share: the oldest one not re-shared in this
 * rotation. When all have been, the rotation starts again.
 */
export function nextEvergreen(postIds: string[], reshared: string[] | undefined): { id: string | null; reshared: string[] } {
  if (!postIds.length) return { id: null, reshared: reshared ?? [] };
  const done = new Set(reshared ?? []);
  let id = postIds.find((p) => !done.has(p));
  let next = [...done];
  if (!id) { id = postIds[0]; next = []; }
  next.push(id);
  return { id, reshared: next.slice(-500) };
}
