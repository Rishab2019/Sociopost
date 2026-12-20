// Helpers for networks whose posts have a title (blogs, articles).

/** First non-empty line becomes the title; the rest is the body (or the whole text). */
export function titleAndBody(text: string, maxTitle = 100, fallback = "New post"): { title: string; body: string } {
  const lines = (text || "").split("\n");
  const i = lines.findIndex((l) => l.trim());
  if (i < 0) return { title: fallback, body: "" };
  const title = lines[i].replace(/^#+\s*/, "").trim().slice(0, maxTitle) || fallback;
  const rest = lines.slice(i + 1).join("\n").trim();
  return { title, body: rest || text.trim() };
}

/** Hashtags in the text, without the #, lower-cased and de-duplicated. */
export function hashtags(text: string, max = 10): string[] {
  const out: string[] = [];
  for (const m of (text || "").matchAll(/(^|\s)#([\p{L}0-9_]+)/gu)) {
    const t = m[2].toLowerCase();
    if (!out.includes(t)) out.push(t);
    if (out.length >= max) break;
  }
  return out;
}

const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

/** Plain text to simple HTML: paragraphs on blank lines, line breaks kept, links clickable. */
export function textToHtml(text: string): string {
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ESC[c]);
  return (text || "")
    .trim()
    .split(/\n{2,}/)
    .map((p) => `<p>${esc(p).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1">$1</a>').replace(/\n/g, "<br>")}</p>`)
    .join("\n");
}
