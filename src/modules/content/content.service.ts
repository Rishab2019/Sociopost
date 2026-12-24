// News and Blog: reading articles for the public pages, writing new ones with AI
// on a weekly schedule, and the admin's edits.

import { prisma } from "../../lib/prisma";
import { logger } from "../../lib/logger";
import { env } from "../../config/env";
import { sendEmail } from "../../lib/email";
import { legalDetails } from "../../lib/legal";
import { siteOrigin } from "../../lib/seo";
import { notifyIndexNow } from "../../lib/indexnow";
import { buildFacts } from "../support/knowledge";
import { alertRecipients, loadKnowledgeParts } from "../support/support.service";
import { articlePath, type Kind, type PublicArticle } from "./pages";
import { slugify } from "./markdown";
import { BLOG_ANGLES, BLOG_TOPICS, NEWS_FEATURES, blogTopic, newsFeature, networkNewsKey, nextBlogTopic, type NewsFeature, type Topic } from "./topics";
import { writeArticle } from "./writer";
import { SEED_ARTICLES } from "./seedArticles";

const DAY = 864e5;
export const KINDS: Kind[] = ["news", "blog"];
export const isKind = (k: unknown): k is Kind => k === "news" || k === "blog";

type Row = {
  id: string;
  kind: string;
  slug: string;
  title: string;
  description: string;
  body: string;
  topicKey: string | null;
  angle: string | null;
  status: string;
  source: string;
  model: string | null;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

function toPublic(r: Row): PublicArticle {
  return { kind: r.kind as Kind, slug: r.slug, title: r.title, description: r.description, body: r.body, publishedAt: r.publishedAt || r.createdAt, updatedAt: r.updatedAt };
}

// ---- Public reads (cached for a minute: these pages are hit by crawlers) ----
const cache = new Map<string, { at: number; value: unknown }>();
async function cached<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 60_000) return hit.value as T;
  const value = await fn();
  cache.set(key, { at: Date.now(), value });
  return value;
}
export function clearContentCache() {
  cache.clear();
}

export async function listPublished(kind: Kind, limit = 100): Promise<PublicArticle[]> {
  return cached(`list:${kind}:${limit}`, async () => {
    const rows: Row[] = await prisma.article.findMany({
      where: { kind, status: "published", publishedAt: { lte: new Date() } },
      orderBy: { publishedAt: "desc" },
      take: limit,
    });
    return rows.map(toPublic);
  });
}

export async function getPublished(kind: Kind, slug: string): Promise<{ article: PublicArticle; related: PublicArticle[] } | null> {
  if (!/^[a-z0-9-]{1,90}$/.test(slug)) return null;
  return cached(`one:${kind}:${slug}`, async () => {
    const row: Row | null = await prisma.article.findFirst({ where: { kind, slug, status: "published", publishedAt: { lte: new Date() } } });
    if (!row) return null;
    // Related: newest posts of the same kind, then the other kind, not this one.
    const others: Row[] = await prisma.article.findMany({
      where: { status: "published", publishedAt: { lte: new Date() }, NOT: { id: row.id } },
      orderBy: { publishedAt: "desc" },
      take: 12,
    });
    const same = others.filter((o) => o.kind === kind);
    const rest = others.filter((o) => o.kind !== kind);
    return { article: toPublic(row), related: [...same, ...rest].slice(0, 3).map(toPublic) };
  });
}

/** Every published article, for sitemap.xml. */
export async function sitemapArticles(): Promise<{ path: string; lastmod: Date }[]> {
  return cached("sitemap", async () => {
    const rows: Row[] = await prisma.article.findMany({ where: { status: "published", publishedAt: { lte: new Date() } }, orderBy: { publishedAt: "desc" }, take: 5000 });
    return rows.map((r) => ({ path: articlePath(r.kind as Kind, r.slug), lastmod: r.updatedAt > (r.publishedAt || r.createdAt) ? r.updatedAt : r.publishedAt || r.createdAt }));
  });
}

// ---- Writing ----

/** A slug not used yet by another article of the same kind. */
async function freeSlug(kind: Kind, wanted: string, exceptId?: string): Promise<string> {
  const base = slugify(wanted, 60);
  for (let i = 1; i < 50; i++) {
    const slug = i === 1 ? base : `${base}-${i}`;
    const clash = await prisma.article.findFirst({ where: { kind, slug, ...(exceptId ? { NOT: { id: exceptId } } : {}) }, select: { id: true } });
    if (!clash) return slug;
  }
  return `${base}-${Date.now().toString(36)}`;
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export interface GenerateInput {
  kind: Kind;
  topicKey?: string;
  adminNotes?: string;
  /** "published" (default for the schedule) or "draft" (admin asked for a draft). */
  status?: "published" | "draft";
  source?: "auto" | "admin";
}

/** Picks the topic, writes the article with AI, checks it, and saves it. */
export async function generateArticle(input: GenerateInput): Promise<Row> {
  const { kind } = input;
  const done: Row[] = await prisma.article.findMany({ where: { kind }, orderBy: { createdAt: "asc" } });
  let topic: Topic | NewsFeature | undefined;
  let angle: (typeof BLOG_ANGLES)[number] | undefined;
  const parts = await loadKnowledgeParts();
  if (kind === "blog") {
    if (input.topicKey) {
      topic = blogTopic(input.topicKey);
      if (!topic) throw new Error("Unknown blog topic.");
      const used = new Set(done.filter((d) => d.topicKey === topic!.key).map((d) => d.angle));
      angle = BLOG_ANGLES.find((a) => !used.has(a.key)) || BLOG_ANGLES[0];
    } else {
      const next = nextBlogTopic(done.map((d) => ({ topicKey: d.topicKey, angle: d.angle })));
      topic = next.topic;
      angle = next.angle;
    }
  } else {
    topic = input.topicKey ? newsFeature(input.topicKey) || networkTopic(input.topicKey, parts.networks) : pendingNews(done, parts.networks)[0];
    if (!topic) throw new Error(input.topicKey ? "Unknown news topic." : "There is no new feature to announce.");
  }

  const published: Row[] = await prisma.article.findMany({ where: { status: "published" }, orderBy: { publishedAt: "desc" }, take: 40 });
  const result = await writeArticle(
    {
      kind,
      topic,
      angle,
      facts: buildFacts(parts),
      existingTitles: done.map((d) => d.title),
      related: published.slice(0, 12).map((p) => ({ title: p.title, path: articlePath(p.kind as Kind, p.slug) })),
      adminNotes: input.adminNotes?.slice(0, 1500),
      today: today(),
    },
    env.ai.anthropicKey,
  );
  const status = input.status || "published";
  const row: Row = await prisma.article.create({
    data: {
      kind,
      slug: await freeSlug(kind, result.draft.slug),
      title: result.draft.title.slice(0, 160),
      description: result.draft.description.slice(0, 300),
      body: result.draft.body,
      topicKey: topic.key,
      angle: angle?.key || null,
      status,
      source: input.source || "auto",
      model: result.model,
      publishedAt: status === "published" ? new Date() : null,
    },
  });
  clearContentCache();
  logger.info({ kind, slug: row.slug, topic: topic.key, model: result.model, in: result.inTokens, out: result.outTokens }, "article written");
  if (row.status === "published") announce([row]);
  return row;
}

function networkTopic(key: string, networks: { key: string; name: string; connect: string; ready: boolean }[]): NewsFeature | undefined {
  const n = networks.find((x) => networkNewsKey(x.key) === key && x.connect === "oauth" && x.ready);
  if (!n) return undefined;
  return {
    key,
    name: `${n.name} on SocioPost`,
    launched: today(),
    focus: `${n.name} can now be connected in Accounts by signing in with ${n.name}, and posted to from the composer like every other network. Use the facts for what ${n.name} needs (for example an image or a video) and which plans include it.`,
    audience: `people who post on ${n.name}`,
    where: "Accounts, then Compose",
  };
}

/** Features in NEWS_FEATURES and newly switched-on sign-in networks that have no News post yet. */
function pendingNews(done: Row[], networks: { key: string; name: string; connect: string; ready: boolean }[]): NewsFeature[] {
  const covered = new Set(done.map((d) => d.topicKey));
  const features = NEWS_FEATURES.filter((f) => !covered.has(f.key));
  const launches = networks
    .filter((n) => n.connect === "oauth" && n.ready && !covered.has(networkNewsKey(n.key)))
    .map((n) => networkTopic(networkNewsKey(n.key), networks))
    .filter((t): t is NewsFeature => !!t);
  return [...features, ...launches];
}

/** Lists what the schedule would write next (for Admin). */
export async function upcoming(): Promise<{ news: { key: string; name: string }[]; blog: { key: string; name: string; angle: string } }> {
  const [news, blog]: [Row[], Row[]] = await Promise.all([prisma.article.findMany({ where: { kind: "news" } }), prisma.article.findMany({ where: { kind: "blog" }, orderBy: { createdAt: "asc" } })]);
  const parts = await loadKnowledgeParts();
  const next = nextBlogTopic(blog.map((d) => ({ topicKey: d.topicKey, angle: d.angle })));
  return {
    news: pendingNews(news, parts.networks).map((t) => ({ key: t.key, name: t.name })),
    blog: { key: next.topic.key, name: next.topic.name, angle: next.angle.key },
  };
}

export function topicsCatalog() {
  return {
    blog: BLOG_TOPICS.map((t) => ({ key: t.key, name: t.name })),
    news: NEWS_FEATURES.map((t) => ({ key: t.key, name: t.name, launched: t.launched })),
  };
}

// ---- The schedule ----

/** The weekly job only runs on the live site, unless CONTENT_AUTOWRITE says otherwise. */
export function autowriteEnabled(e: NodeJS.ProcessEnv = process.env): boolean {
  const flag = (e.CONTENT_AUTOWRITE || "").trim().toLowerCase();
  if (flag === "false" || flag === "off" || flag === "0") return false;
  if (flag === "true" || flag === "on" || flag === "1") return true;
  return siteOrigin(e.APP_URL) === "https://sociopostai.com";
}

let running = false;

/**
 * Runs hourly. Writes a Blog post when the newest one is 7 days old, and a News
 * post (at most one a day) when a feature or newly switched-on network has none.
 */
export async function runContentSchedule(): Promise<void> {
  if (running || !autowriteEnabled()) return;
  if (!env.ai.anthropicKey) return;
  running = true;
  try {
    const now = Date.now();
    const lastBlog = await prisma.article.findFirst({ where: { kind: "blog", source: { in: ["auto", "seed"] } }, orderBy: { createdAt: "desc" }, select: { createdAt: true } });
    if (!lastBlog || now - lastBlog.createdAt.getTime() >= 7 * DAY) {
      await writeAndTell("blog");
    }
    const lastNews = await prisma.article.findFirst({ where: { kind: "news", source: { in: ["auto", "seed"] } }, orderBy: { createdAt: "desc" }, select: { createdAt: true } });
    if (!lastNews || now - lastNews.createdAt.getTime() >= DAY) {
      const done: Row[] = await prisma.article.findMany({ where: { kind: "news" } });
      const parts = await loadKnowledgeParts();
      if (pendingNews(done, parts.networks).length) await writeAndTell("news");
    }
  } finally {
    running = false;
  }
}

// A failed attempt waits a few hours before the next try, so a bad key or a
// failing check doesn't call the AI every hour.
const lastFailure: Record<Kind, number> = { news: 0, blog: 0 };

async function writeAndTell(kind: Kind) {
  if (Date.now() - lastFailure[kind] < 6 * 3600_000) return;
  try {
    const row = await generateArticle({ kind, source: "auto", status: "published" });
    await tellAdmins(row).catch((e) => logger.warn({ err: String(e) }, "article email failed"));
  } catch (e) {
    lastFailure[kind] = Date.now();
    logger.error({ err: String(e), kind }, "automatic article failed");
  }
}

/** Emails the admins that a post went up, so a person reads every one. */
async function tellAdmins(row: Row) {
  const origin = siteOrigin(process.env.APP_URL);
  const url = origin + articlePath(row.kind as Kind, row.slug);
  const to = await alertRecipients();
  const text = `SocioPost published a new ${row.kind === "news" ? "News" : "Blog"} post automatically:\n\n${row.title}\n${url}\n\nIt was written from SocioPost's own product facts and passed the automatic checks. Please read it. To change or take it down: ${origin}/app > Admin > News & Blog.`;
  for (const email of to) await sendEmail(email, `New ${row.kind === "news" ? "News" : "Blog"} post: ${row.title}`, text);
}

/** Adds the hand-written first posts once (matched by kind and slug). */
export async function seedArticles(): Promise<number> {
  let added = 0;
  const base = Date.now();
  for (let i = 0; i < SEED_ARTICLES.length; i++) {
    const a = SEED_ARTICLES[i];
    const exists = await prisma.article.findFirst({ where: { kind: a.kind, OR: [{ slug: a.slug }, ...(a.topicKey ? [{ topicKey: a.topicKey, angle: a.angle ?? null }] : [])] }, select: { id: true } });
    if (exists) continue;
    // Spaced a minute apart, in list order, so the lists show them in that order.
    await prisma.article.create({
      data: { ...a, status: "published", source: "seed", model: null, publishedAt: new Date(base - (SEED_ARTICLES.length - i) * 60_000) },
    });
    added++;
  }
  if (added) clearContentCache();
  return added;
}

// ---- Admin ----

export async function adminList(): Promise<Row[]> {
  return prisma.article.findMany({ orderBy: [{ createdAt: "desc" }], take: 300 });
}

export interface ArticleEdit {
  title?: string;
  description?: string;
  body?: string;
  slug?: string;
  status?: "published" | "draft" | "unpublished";
}

export async function adminUpdate(id: string, edit: ArticleEdit): Promise<Row> {
  const row: Row | null = await prisma.article.findUnique({ where: { id } });
  if (!row) throw new Error("Article not found.");
  const data: any = {};
  if (edit.title !== undefined) data.title = edit.title.trim().slice(0, 160);
  if (edit.description !== undefined) data.description = edit.description.trim().slice(0, 300);
  if (edit.body !== undefined) data.body = edit.body.replace(/\r\n?/g, "\n").trim();
  if (edit.slug !== undefined && slugify(edit.slug, 60) !== row.slug) data.slug = await freeSlug(row.kind as Kind, edit.slug, row.id);
  if (edit.status !== undefined) {
    data.status = edit.status;
    if (edit.status === "published" && !row.publishedAt) data.publishedAt = new Date();
  }
  const updated: Row = await prisma.article.update({ where: { id }, data });
  clearContentCache();
  // A live post that changed, or one that just went up or came down (its old
  // address too, when the address changed).
  if (row.status === "published" || updated.status === "published") announce(row.slug !== updated.slug ? [row, updated] : [updated]);
  return updated;
}

export async function adminCreate(input: { kind: Kind; title: string; description: string; body: string; slug?: string; status?: "published" | "draft" }): Promise<Row> {
  const status = input.status || "draft";
  const row: Row = await prisma.article.create({
    data: {
      kind: input.kind,
      slug: await freeSlug(input.kind, input.slug || input.title),
      title: input.title.trim().slice(0, 160),
      description: input.description.trim().slice(0, 300),
      body: input.body.replace(/\r\n?/g, "\n").trim(),
      status,
      source: "admin",
      publishedAt: status === "published" ? new Date() : null,
    },
  });
  clearContentCache();
  if (row.status === "published") announce([row]);
  return row;
}

export function sitePath(row: { kind: string; slug: string }): string {
  return articlePath(row.kind as Kind, row.slug);
}

/** Tell Bing and the other IndexNow engines that a post and its section list changed. */
function announce(rows: { kind: string; slug: string }[]): void {
  const paths = new Set<string>();
  for (const r of rows) {
    paths.add(sitePath(r));
    paths.add(`/${r.kind}`);
  }
  notifyIndexNow([...paths]);
}

export const siteInfo = () => {
  const l = legalDetails();
  return { origin: siteOrigin(process.env.APP_URL), operator: l.operator, email: l.email };
};
