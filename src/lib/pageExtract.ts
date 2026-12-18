/**
 * Turns a fetched HTML page into the few things a social post needs: title,
 * description, site name, lead image and the main readable text. Plain string
 * work, no DOM library, so it runs anywhere and never executes page code.
 */

export interface PageInfo {
  url: string;
  title: string;
  description: string;
  siteName: string;
  image: string; // absolute http(s) URL or ""
  text: string; // main readable text, trimmed to maxChars
  truncated: boolean; // text was cut to fit maxChars
}

const NAMED: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", hellip: "…",
  lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", copy: "©", reg: "®", trade: "™", bull: "•", middot: "·",
  laquo: "«", raquo: "»", euro: "€", pound: "£", yen: "¥", cent: "¢", deg: "°", times: "×", rarr: "→", larr: "←",
};

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      if (!Number.isFinite(n) || n <= 0 || n > 0x10ffff || (n >= 0xd800 && n <= 0xdfff)) return "";
      return String.fromCodePoint(n);
    }
    return NAMED[e.toLowerCase()] ?? m;
  });
}

/** Decodes a body using the HTTP charset, then a <meta charset>, then UTF-8. */
export function decodeHtml(body: Buffer, headerCharset?: string): string {
  const head = body.subarray(0, 2048).toString("latin1");
  const metaCharset =
    head.match(/<meta[^>]+charset\s*=\s*["']?([\w-]+)/i)?.[1];
  for (const label of [headerCharset, metaCharset, "utf-8"]) {
    if (!label) continue;
    try {
      return new TextDecoder(label.toLowerCase()).decode(body);
    } catch {
      /* unknown label: try the next one */
    }
  }
  return body.toString("utf8");
}

function attrs(tag: string): Record<string, string> {
  const out: Record<string, string> = {};
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'>]+))/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(tag))) out[m[1].toLowerCase()] = decodeEntities(m[3] ?? m[4] ?? m[5] ?? "");
  return out;
}

function clean(s: string, max = 300): string {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length > max ? t.slice(0, max).replace(/\s+\S*$/, "") + "…" : t;
}

function absHttpUrl(raw: string, base: string): string {
  if (!raw) return "";
  try {
    const u = new URL(raw.trim(), base);
    return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : "";
  } catch {
    return "";
  }
}

const DROP = new Set(["script", "style", "noscript", "template", "svg", "math", "iframe", "object", "canvas", "select", "button", "form", "nav", "header", "footer", "aside", "dialog", "figure"]);
const BLOCK = new Set(["p", "div", "br", "ul", "ol", "tr", "td", "th", "section", "article", "main", "blockquote", "pre", "dd", "dt", "hr", "table", "h1", "h2", "h3", "h4", "h5", "h6", "li"]);
// Menus, cookie banners and site chrome that are marked with a role.
const DROP_ROLE = /\brole\s*=\s*["']?(navigation|banner|contentinfo|dialog|alertdialog|search)\b/i;

/**
 * One pass over the tags (linear time even on huge or broken pages): drops
 * scripts, styles, menus and other chrome, keeps paragraph breaks.
 */
function stripToText(html: string): string {
  const parts: string[] = [];
  const re = /<!--[\s\S]*?(?:-->|$)|<(\/?)([a-zA-Z][a-zA-Z0-9-]*)\b([^>]*)>/g;
  let last = 0;
  let skipTag: string | null = null;
  let skipDepth = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    if (!skipTag && m.index > last) parts.push(html.slice(last, m.index));
    last = re.lastIndex;
    if (!m[2]) continue; // comment
    const closing = m[1] === "/";
    const name = m[2].toLowerCase();
    const rest = m[3] || "";
    const selfClosing = rest.trimEnd().endsWith("/");
    if (skipTag) {
      if (name === skipTag && !selfClosing) skipDepth += closing ? -1 : 1;
      if (skipDepth <= 0) skipTag = null;
      continue;
    }
    if (!closing && !selfClosing && (DROP.has(name) || DROP_ROLE.test(rest))) {
      skipTag = name;
      skipDepth = 1;
      continue;
    }
    if (/^h[1-6]$/.test(name)) parts.push("\n\n");
    else if (name === "li" && !closing) parts.push("\n• ");
    else if (BLOCK.has(name)) parts.push("\n");
    else parts.push(" ");
  }
  if (!skipTag && last < html.length) parts.push(html.slice(last));
  const s = decodeEntities(parts.join(""));
  const seen = new Set<string>();
  const lines: string[] = [];
  for (const raw of s.split("\n")) {
    const line = raw.replace(/[ \t\u00a0\r]+/g, " ").trim();
    if (!line || line === "•") continue;
    const key = line.toLowerCase();
    if (seen.has(key)) continue; // repeated menus, "Share", "Read more"
    seen.add(key);
    lines.push(line);
  }
  return lines.join("\n");
}

function innerOf(html: string, tag: string): string | null {
  const m = html.match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*)<\\/${tag}\\s*>`, "i"));
  return m ? m[1] : null;
}

export function extractPage(fullHtml: string, pageUrl: string, maxChars = 6000): PageInfo {
  // Enough for any article; keeps work bounded on giant pages.
  const html = fullHtml.length > 1_500_000 ? fullHtml.slice(0, 1_500_000) : fullHtml;
  const headHtml = innerOf(html, "head") ?? html.slice(0, 50_000);
  const meta: Record<string, string> = {};
  for (const m of headHtml.match(/<meta\b[^>]*>/gi) || []) {
    const a = attrs(m);
    const key = (a.property || a.name || a.itemprop || "").toLowerCase();
    if (key && a.content && !(key in meta)) meta[key] = a.content;
  }
  const titleTag = decodeEntities(headHtml.match(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i)?.[1] || "");
  const title = clean(meta["og:title"] || meta["twitter:title"] || titleTag, 200);
  const description = clean(meta["og:description"] || meta["twitter:description"] || meta["description"] || "", 400);
  const siteName = clean(meta["og:site_name"] || meta["application-name"] || "", 80);
  const image = absHttpUrl(meta["og:image:secure_url"] || meta["og:image"] || meta["og:image:url"] || meta["twitter:image"] || meta["twitter:image:src"] || "", pageUrl);

  // Prefer the article/main body when it holds real text; else the whole body.
  const body = innerOf(html, "body") ?? html;
  let text = "";
  for (const tag of ["article", "main"]) {
    const inner = innerOf(body, tag);
    if (inner) {
      const t = stripToText(inner);
      if (t.length >= 400) {
        text = t;
        break;
      }
    }
  }
  if (!text) text = stripToText(body);

  let truncated = false;
  if (text.length > maxChars) {
    text = text.slice(0, maxChars).replace(/\s+\S*$/, "");
    truncated = true;
  }
  return { url: pageUrl, title, description, siteName, image, text, truncated };
}
