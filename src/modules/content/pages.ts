// Server-rendered News and Blog pages: the lists, each article, and the RSS feeds.
// Rendered on the server (not by the app's JavaScript) so search engines and link
// previews see the full text, title, description, canonical URL and structured data.

import { escapeHtml as esc, readingMinutes, renderMarkdown, plainText } from "./markdown";

export type Kind = "news" | "blog";

export interface PublicArticle {
  kind: Kind;
  slug: string;
  title: string;
  description: string;
  body: string;
  publishedAt: Date;
  updatedAt: Date;
}

export interface SiteInfo {
  origin: string; // https://sociopostai.com
  operator: string;
  email: string;
  year?: number;
}

export const SECTION: Record<Kind, { name: string; path: string; heading: string; intro: string; metaTitle: string; metaDescription: string }> = {
  news: {
    name: "News",
    path: "/news",
    heading: "SocioPost News",
    intro: "New features and changes in SocioPost, explained when they go live.",
    metaTitle: "SocioPost News: new features and updates",
    metaDescription: "What's new in SocioPost: every new feature and change, what it does, how to use it and which plans include it.",
  },
  blog: {
    name: "Blog",
    path: "/blog",
    heading: "SocioPost Blog",
    intro: "One SocioPost tool at a time: what it does, how to use it, and how it saves time when you post on social media.",
    metaTitle: "SocioPost Blog: guides to posting on social media",
    metaDescription: "Practical guides to SocioPost's tools: writing one post for every network, scheduling, AI posts and images, automations and more.",
  },
};

export function articlePath(kind: Kind, slug: string): string {
  return `${SECTION[kind].path}/${slug}`;
}

function longDate(d: Date): string {
  return d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
}

// JSON-LD goes inside <script>, so "<" is escaped to keep "</script>" out of it.
function jsonLd(obj: unknown): string {
  return `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, "\\u003c")}</script>`;
}

const CSS = `
:root{--paper:#f7f7f4;--surface:#fff;--surface-2:#f2f2ee;--line:#e5e5df;--line-2:#d4d4cc;--ink:#14151a;--ink-2:#565962;--ink-3:#8a8d96;--accent:#1f45ff;--accent-ink:#1736d6;--accent-wash:#edefff;--r:9px;--r-lg:14px;--sans:'Inter',system-ui,-apple-system,sans-serif;--display:'Space Grotesk','Inter',system-ui,sans-serif}
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
html{font-size:16px;-webkit-font-smoothing:antialiased}
body{font-family:var(--sans);background:var(--paper);color:var(--ink);line-height:1.6}
a{color:inherit}
.nav{max-width:1080px;margin:0 auto;padding:18px 24px;display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
.brand{display:flex;align-items:center;gap:8px;font-family:var(--display);font-weight:700;font-size:19px;text-decoration:none}
.brand img{width:26px;height:26px}
.links{display:flex;align-items:center;gap:18px;flex-wrap:wrap;font-size:14px}
.links a{text-decoration:none;color:var(--ink-2)}
.links a:hover,.links a[aria-current]{color:var(--ink)}
.btn{display:inline-block;background:var(--accent);color:#fff!important;padding:8px 14px;border-radius:7px;font-weight:600;font-size:14px;text-decoration:none}
.btn:hover{background:var(--accent-ink)}
main{max-width:740px;margin:0 auto;padding:12px 24px 40px}
.crumbs{font-size:13px;color:var(--ink-3);margin:12px 0 18px}
.crumbs a{color:var(--ink-3);text-decoration:none}
.crumbs a:hover{text-decoration:underline}
.kicker{display:inline-block;font-size:12px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--accent)}
h1{font-family:var(--display);font-size:clamp(30px,5vw,42px);line-height:1.12;letter-spacing:-.02em;margin:8px 0 12px}
.dek{font-size:19px;color:var(--ink-2);line-height:1.5;margin-bottom:14px}
.meta{font-size:13.5px;color:var(--ink-3);padding-bottom:22px;border-bottom:1px solid var(--line);margin-bottom:26px}
.toc{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:14px 18px;margin:0 0 28px;font-size:14.5px}
.toc b{display:block;margin-bottom:6px;font-size:13px;color:var(--ink-2)}
.toc ol{padding-left:18px}.toc li{margin:3px 0}.toc a{color:var(--ink-2)}
article h2{font-family:var(--display);font-size:25px;letter-spacing:-.015em;line-height:1.25;margin:36px 0 12px}
article h3{font-size:18.5px;line-height:1.35;margin:26px 0 8px}
article p{margin:0 0 16px;font-size:17px;color:#25272d}
article ul,article ol{margin:0 0 18px 22px;font-size:17px;color:#25272d}
article li{margin:6px 0}
article a{color:var(--accent-ink)}
article code{background:var(--surface-2);padding:1px 5px;border-radius:4px;font-size:.92em}
article blockquote{border-left:3px solid var(--line-2);padding-left:14px;color:var(--ink-2);margin:0 0 16px}
.cta{background:var(--surface);border:1px solid var(--line);border-radius:var(--r-lg);padding:22px;margin:34px 0 18px;display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
.cta p{margin:0;font-size:16px;color:var(--ink)}
.note{font-size:13.5px;color:var(--ink-3);margin:18px 0 0}
.more{margin-top:40px}
.more h2{font-family:var(--display);font-size:20px;margin-bottom:12px}
.cards{display:grid;gap:14px}
.card{display:block;background:var(--surface);border:1px solid var(--line);border-radius:var(--r-lg);padding:18px 20px;text-decoration:none;transition:border-color .12s,transform .12s}
.card:hover{border-color:var(--line-2);transform:translateY(-1px)}
.card .d{font-size:12.5px;color:var(--ink-3);margin-bottom:4px}
.card h3{font-family:var(--display);font-size:20px;line-height:1.25;margin-bottom:6px;letter-spacing:-.01em}
.card p{font-size:15px;color:var(--ink-2)}
.empty{background:var(--surface);border:1px dashed var(--line-2);border-radius:var(--r-lg);padding:28px;color:var(--ink-2);text-align:center}
.lead{font-size:18px;color:var(--ink-2);margin-bottom:24px}
.feed{font-size:13.5px;color:var(--ink-3);margin-top:22px}
footer{border-top:1px solid var(--line);margin-top:20px}
footer div{max-width:1080px;margin:0 auto;padding:22px 24px 36px;font-size:13px;color:var(--ink-3);display:flex;gap:16px;flex-wrap:wrap}
footer a{color:var(--ink-3)}
`;

function nav(active?: Kind): string {
  const cur = (k: Kind) => (active === k ? ' aria-current="page"' : "");
  return `<header class="nav"><a class="brand" href="/"><img src="/favicon.svg" alt="" width="26" height="26">SocioPost</a>
<nav class="links" aria-label="Main"><a href="/#features">Features</a><a href="/#pricing">Pricing</a><a href="/news"${cur("news")}>News</a><a href="/blog"${cur("blog")}>Blog</a><a href="/app">Sign in</a><a class="btn" href="/app">Start free</a></nav></header>`;
}

function footer(site: SiteInfo): string {
  return `<footer><div><a href="/">Home</a><a href="/news">News</a><a href="/blog">Blog</a><a href="/about">About</a><a href="/contact">Contact</a><a href="/#pricing">Pricing</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/refund">Refunds</a><span>© ${site.year ?? new Date().getFullYear()} ${esc(site.operator)}</span></div></footer>`;
}

function head(o: { title: string; description: string; canonical: string; type: "website" | "article"; extra?: string }): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.description)}">
<link rel="canonical" href="${esc(o.canonical)}">
<meta property="og:site_name" content="SocioPost">
<meta property="og:type" content="${o.type}">
<meta property="og:title" content="${esc(o.title)}">
<meta property="og:description" content="${esc(o.description)}">
<meta property="og:url" content="${esc(o.canonical)}">
<meta name="twitter:card" content="summary">
<link rel="alternate" type="application/rss+xml" title="SocioPost News" href="/news/feed.xml">
<link rel="alternate" type="application/rss+xml" title="SocioPost Blog" href="/blog/feed.xml">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=Inter:wght@400;600&display=swap" rel="stylesheet">
<style>${CSS}</style>
${o.extra || ""}
</head>`;
}

function card(a: Pick<PublicArticle, "kind" | "slug" | "title" | "description" | "publishedAt" | "body">, level: "h2" | "h3" = "h3"): string {
  return `<a class="card" href="${articlePath(a.kind, a.slug)}"><div class="d">${longDate(a.publishedAt)} · ${readingMinutes(a.body)} min read</div><${level}>${esc(a.title)}</${level}><p>${esc(a.description)}</p></a>`;
}

export function renderIndexPage(kind: Kind, articles: PublicArticle[], site: SiteInfo): string {
  const s = SECTION[kind];
  const canonical = site.origin + s.path;
  const ld = jsonLd({
    "@context": "https://schema.org",
    "@type": kind === "blog" ? "Blog" : "CollectionPage",
    name: s.heading,
    description: s.metaDescription,
    url: canonical,
    publisher: { "@type": "Organization", name: "SocioPost", url: site.origin + "/" },
    ...(kind === "blog"
      ? { blogPost: articles.slice(0, 20).map((a) => ({ "@type": "BlogPosting", headline: a.title, url: site.origin + articlePath(a.kind, a.slug), datePublished: a.publishedAt.toISOString() })) }
      : {}),
  });
  const list = articles.length
    ? `<div class="cards">${articles.map((a) => card(a, "h2")).join("")}</div>`
    : `<div class="empty">The first ${kind === "news" ? "news post" : "article"} is on its way.</div>`;
  return `${head({ title: s.metaTitle, description: s.metaDescription, canonical, type: "website", extra: ld })}
<body>
${nav(kind)}
<main>
<div class="crumbs"><a href="/">Home</a> › ${s.name}</div>
<h1>${s.heading}</h1>
<p class="lead">${s.intro}</p>
${list}
<p class="feed">Follow along with the <a href="${s.path}/feed.xml">RSS feed</a>.</p>
</main>
${footer(site)}
</body>
</html>`;
}

export function renderArticlePage(a: PublicArticle, related: PublicArticle[], site: SiteInfo): string {
  const s = SECTION[a.kind];
  const path = articlePath(a.kind, a.slug);
  const canonical = site.origin + path;
  const { html, headings } = renderMarkdown(a.body);
  const h2s = headings.filter((h) => h.level === 2);
  const toc = h2s.length >= 3 ? `<nav class="toc" aria-label="On this page"><b>On this page</b><ol>${h2s.map((h) => `<li><a href="#${h.id}">${esc(h.text)}</a></li>`).join("")}</ol></nav>` : "";
  const published = a.publishedAt.toISOString();
  const modified = (a.updatedAt > a.publishedAt ? a.updatedAt : a.publishedAt).toISOString();
  const org = { "@type": "Organization", name: "SocioPost", url: site.origin + "/about" };
  const ld = jsonLd([
    {
      "@context": "https://schema.org",
      "@type": a.kind === "news" ? "NewsArticle" : "BlogPosting",
      headline: a.title,
      description: a.description,
      datePublished: published,
      dateModified: modified,
      author: org,
      publisher: { "@type": "Organization", name: "SocioPost", url: site.origin + "/" },
      mainEntityOfPage: { "@type": "WebPage", "@id": canonical },
      url: canonical,
      wordCount: plainText(a.body).split(/\s+/).length,
      inLanguage: "en",
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: site.origin + "/" },
        { "@type": "ListItem", position: 2, name: s.name, item: site.origin + s.path },
        { "@type": "ListItem", position: 3, name: a.title, item: canonical },
      ],
    },
  ]);
  const extra = `<meta property="article:published_time" content="${published}">\n<meta property="article:modified_time" content="${modified}">\n${ld}`;
  const updatedLine = a.updatedAt.getTime() - a.publishedAt.getTime() > 864e5 ? ` · Updated ${longDate(a.updatedAt)}` : "";
  const more = related.length ? `<section class="more"><h2>More from the ${s.name === "News" ? "News" : "Blog"}</h2><div class="cards">${related.map((r) => card(r)).join("")}</div></section>` : "";
  return `${head({ title: `${a.title} | SocioPost ${s.name}`, description: a.description, canonical, type: "article", extra })}
<body>
${nav(a.kind)}
<main>
<div class="crumbs"><a href="/">Home</a> › <a href="${s.path}">${s.name}</a></div>
<span class="kicker">${a.kind === "news" ? "News" : "Blog"}</span>
<h1>${esc(a.title)}</h1>
<p class="dek">${esc(a.description)}</p>
<div class="meta">By the <a href="/about">SocioPost team</a> · <time datetime="${published}">${longDate(a.publishedAt)}</time>${updatedLine} · ${readingMinutes(a.body)} min read</div>
${toc}
<article>
${html}
</article>
<div class="cta"><p>Write one post and SocioPost adapts it for every network. Free to start.</p><a class="btn" href="/app">Try SocioPost</a></div>
<p class="note">How this was written: drafted with AI from SocioPost's own product information (plans, features and the networks you can connect today), and checked automatically against those facts before it was published. Spotted something out of date? Email <a href="mailto:${esc(site.email)}">${esc(site.email)}</a>.</p>
${more}
</main>
${footer(site)}
</body>
</html>`;
}

function xmlEsc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

/** RSS 2.0 feed of a section's newest articles. */
export function renderFeed(kind: Kind, articles: PublicArticle[], site: SiteInfo): string {
  const s = SECTION[kind];
  const items = articles
    .slice(0, 30)
    .map((a) => {
      const url = site.origin + articlePath(a.kind, a.slug);
      return `  <item>\n    <title>${xmlEsc(a.title)}</title>\n    <link>${xmlEsc(url)}</link>\n    <guid isPermaLink="true">${xmlEsc(url)}</guid>\n    <pubDate>${a.publishedAt.toUTCString()}</pubDate>\n    <description>${xmlEsc(a.description)}</description>\n  </item>`;
    })
    .join("\n");
  const built = articles[0]?.publishedAt ?? new Date(0);
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>${xmlEsc(s.heading)}</title>
  <link>${xmlEsc(site.origin + s.path)}</link>
  <atom:link href="${xmlEsc(site.origin + s.path + "/feed.xml")}" rel="self" type="application/rss+xml"/>
  <description>${xmlEsc(s.intro)}</description>
  <language>en</language>
  <lastBuildDate>${built.toUTCString()}</lastBuildDate>
${items}
</channel>
</rss>
`;
}

/** A plain 404 page in the same style, for a missing or unpublished article. */
export function renderNotFound(kind: Kind, site: SiteInfo): string {
  const s = SECTION[kind];
  return `${head({ title: "Page not found | SocioPost", description: "This page isn't available.", canonical: site.origin + s.path, type: "website", extra: '<meta name="robots" content="noindex">' })}
<body>
${nav(kind)}
<main>
<h1>This page isn't available</h1>
<p class="lead">It may have moved or been taken down. See everything in the <a href="${s.path}">SocioPost ${s.name}</a>.</p>
</main>
${footer(site)}
</body>
</html>`;
}
