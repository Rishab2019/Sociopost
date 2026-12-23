// A small, safe Markdown renderer for News and Blog articles. Everything is
// HTML-escaped first, so an article (written by AI or typed in Admin) can never
// add scripts, styles or raw HTML to the public page. Supported:
//   ## and ### headings, paragraphs, "- " and "1. " lists, > quotes,
//   **bold**, *italic*, `code`, and [links](/path) to SocioPost's own pages.
// Links to other sites are shown as plain text: articles only link inside the site.

export function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/** Only links inside the site: "/path", "/path#part" or https://sociopostai.com/... */
export function safeHref(raw: string): string | null {
  const href = raw.trim();
  if (/^\/(?!\/)[A-Za-z0-9\-._~/?#=&%]*$/.test(href)) return href;
  const m = href.match(/^https:\/\/(?:www\.)?sociopostai\.com(\/[A-Za-z0-9\-._~/?#=&%]*)?$/i);
  if (m) return m[1] || "/";
  return null;
}

function inline(text: string): string {
  // Links first, on the raw text, so their parts can be escaped separately.
  const parts: string[] = [];
  let last = 0;
  const re = /\[([^\]\n]{1,200})\]\(([^)\s]{1,300})\)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    parts.push(emphasis(escapeHtml(text.slice(last, m.index))));
    const href = safeHref(m[2]);
    const label = emphasis(escapeHtml(m[1]));
    parts.push(href ? `<a href="${escapeHtml(href)}">${label}</a>` : label);
    last = m.index + m[0].length;
  }
  parts.push(emphasis(escapeHtml(text.slice(last))));
  return parts.join("");
}

function emphasis(escaped: string): string {
  return escaped
    .replace(/`([^`\n]{1,200})`/g, "<code>$1</code>")
    .replace(/\*\*([^*\n]{1,300})\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*\w])\*([^*\n]{1,300})\*(?!\w)/g, "$1<em>$2</em>");
}

export interface Heading {
  level: 2 | 3;
  text: string;
  id: string;
}

export function slugify(s: string, max = 70): string {
  const base = s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (base.length <= max) return base || "post";
  const cut = base.slice(0, max);
  return (cut.includes("-") ? cut.slice(0, cut.lastIndexOf("-")) : cut) || "post";
}

/** Renders the article body. Returns the HTML and the headings (for a contents list). */
export function renderMarkdown(md: string): { html: string; headings: Heading[] } {
  const lines = md.replace(/\r\n?/g, "\n").split("\n");
  const out: string[] = [];
  const headings: Heading[] = [];
  const usedIds = new Set<string>();
  let para: string[] = [];
  let list: { type: "ul" | "ol"; items: string[] } | null = null;
  let quote: string[] = [];

  const flushPara = () => {
    if (para.length) out.push(`<p>${inline(para.join(" "))}</p>`);
    para = [];
  };
  const flushList = () => {
    if (list) out.push(`<${list.type}>${list.items.map((i) => `<li>${inline(i)}</li>`).join("")}</${list.type}>`);
    list = null;
  };
  const flushQuote = () => {
    if (quote.length) out.push(`<blockquote><p>${inline(quote.join(" "))}</p></blockquote>`);
    quote = [];
  };
  const flushAll = () => {
    flushPara();
    flushList();
    flushQuote();
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    const t = line.trim();
    if (!t) {
      flushAll();
      continue;
    }
    const h = t.match(/^(#{1,4})\s+(.+)$/);
    if (h) {
      flushAll();
      // A single # is the page title, which the page already shows: treat it as ##.
      const level: 2 | 3 = h[1].length >= 3 ? 3 : 2;
      const text = h[2].replace(/#+\s*$/, "").trim();
      let id = slugify(text, 60);
      while (usedIds.has(id)) id += "-2";
      usedIds.add(id);
      headings.push({ level, text, id });
      out.push(`<h${level} id="${id}">${inline(text)}</h${level}>`);
      continue;
    }
    const ul = t.match(/^[-*•]\s+(.+)$/);
    const ol = t.match(/^\d{1,2}[.)]\s+(.+)$/);
    if (ul || ol) {
      flushPara();
      flushQuote();
      const type = ul ? "ul" : "ol";
      if (!list || list.type !== type) {
        flushList();
        list = { type, items: [] };
      }
      list.items.push((ul || ol)![1]);
      continue;
    }
    const q = t.match(/^>\s?(.*)$/);
    if (q) {
      flushPara();
      flushList();
      quote.push(q[1]);
      continue;
    }
    if (list && /^\s{2,}\S/.test(raw)) {
      // An indented line continues the last list item.
      const l = list as { type: "ul" | "ol"; items: string[] };
      l.items[l.items.length - 1] += " " + t;
      continue;
    }
    flushList();
    flushQuote();
    para.push(t);
  }
  flushAll();
  return { html: out.join("\n"), headings };
}

/** Plain text of a Markdown body, for word counts, previews and feeds. */
export function plainText(md: string): string {
  return md
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,4}\s+/gm, "")
    .replace(/^[-*•>]\s+/gm, "")
    .replace(/^\d{1,2}[.)]\s+/gm, "")
    .replace(/[*`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function wordCount(md: string): number {
  const t = plainText(md);
  return t ? t.split(/\s+/).length : 0;
}

/** Minutes to read at about 220 words a minute (at least 1). */
export function readingMinutes(md: string): number {
  return Math.max(1, Math.round(wordCount(md) / 220));
}
