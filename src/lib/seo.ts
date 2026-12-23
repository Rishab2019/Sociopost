// Search-engine plumbing for the public site: robots.txt, sitemap.xml and the
// Google Search Console ownership tag. Pure helpers so they can be unit-tested.

/** Public pages that search engines should index. Paths are relative to the site root. */
export const PUBLIC_PAGES: { path: string; changefreq: string; priority: string; lastmod?: Date }[] = [
  { path: "/", changefreq: "weekly", priority: "1.0" },
  { path: "/news", changefreq: "weekly", priority: "0.7" },
  { path: "/blog", changefreq: "weekly", priority: "0.7" },
  { path: "/privacy", changefreq: "yearly", priority: "0.3" },
  { path: "/terms", changefreq: "yearly", priority: "0.3" },
  { path: "/data-deletion", changefreq: "yearly", priority: "0.3" },
  { path: "/about", changefreq: "monthly", priority: "0.5" },
  { path: "/contact", changefreq: "yearly", priority: "0.4" },
  { path: "/refund", changefreq: "yearly", priority: "0.3" },
];

/** Canonical site origin, e.g. "https://sociopostai.com" (no trailing slash). */
export function siteOrigin(appUrl: string | undefined): string {
  const raw = (appUrl ?? "").trim() || "https://sociopostai.com";
  return raw.replace(/\/+$/, "");
}

export function robotsTxt(origin: string): string {
  return [
    "User-agent: *",
    "Allow: /",
    // The signed-in app (/app and /app?...) and the API are not useful in search
    // results. Written so /app.js and other assets stay crawlable for rendering.
    "Disallow: /app$",
    "Disallow: /app?",
    "Disallow: /api/",
    "",
    `Sitemap: ${origin}/sitemap.xml`,
    "",
  ].join("\n");
}

function xmlEscape(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function sitemapXml(origin: string, pages = PUBLIC_PAGES): string {
  const urls = pages
    .map(
      (p) =>
        `  <url>\n    <loc>${xmlEscape(origin + p.path)}</loc>\n${p.lastmod ? `    <lastmod>${p.lastmod.toISOString()}</lastmod>\n` : ""}    <changefreq>${p.changefreq}</changefreq>\n    <priority>${p.priority}</priority>\n  </url>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

/**
 * Accepts either the bare code Search Console shows or the whole
 * <meta name="google-site-verification" content="..."> tag, and returns just the code.
 * Returns "" when nothing usable is given. Only token characters are kept, so the
 * value can never break out of the attribute it is placed in.
 */
export function normalizeVerificationCode(input: string | undefined): string {
  const raw = (input ?? "").trim();
  if (!raw) return "";
  const fromTag = raw.match(/content\s*=\s*["']([^"']+)["']/i);
  const code = (fromTag ? fromTag[1] : raw).trim();
  return /^[A-Za-z0-9_-]+$/.test(code) ? code : "";
}

/** Inserts the Google verification meta tag just before </head>. Unchanged when no code. */
export function injectVerificationTag(html: string, code: string): string {
  if (!code) return html;
  const tag = `<meta name="google-site-verification" content="${code}" />`;
  if (html.includes(tag)) return html;
  const i = html.search(/<\/head>/i);
  if (i === -1) return html;
  return html.slice(0, i) + tag + "\n" + html.slice(i);
}
