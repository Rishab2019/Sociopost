import { publicFetch } from "../../../lib/safeFetch";
import { download, fail, json, mediaOf } from "./media";
import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// WordPress REST API. externalAccountId = site base URL. accessToken is either a
// Basic credential (base64 of "user:application_password" — WordPress core
// Application Passwords, no plugin, no approval) or a JWT. If it already looks
// like base64 user:pass we send Basic; otherwise Bearer (JWT-plugin setups).
// Images and video are uploaded to the Media Library, placed in the post, and the
// first image becomes the featured image.
export function wpAuthHeader(accessToken: string): string {
  try {
    if (Buffer.from(accessToken, "base64").toString("utf8").includes(":")) return `Basic ${accessToken}`;
  } catch {
    /* keep Bearer */
  }
  return `Bearer ${accessToken}`;
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export const WordPressAdapter: PlatformAdapter = {
  key: "wp",
  async publish(input: PublishInput): Promise<PublishResult> {
    const { accessToken, text, externalAccountId } = input;
    if (!externalAccountId) return fail("Missing WordPress site URL");
    const site = externalAccountId.replace(/\/$/, "");
    const lines = text.split("\n");
    const title = (lines[0] || "New post").slice(0, 120);
    const bodyText = lines.length > 1 ? lines.slice(1).join("\n").trim() : text;
    const auth = wpAuthHeader(accessToken);
    try {
      const blocks: string[] = [];
      let featured: number | undefined;
      for (const m of mediaOf(input).slice(0, 20)) {
        const file = await download(m.url, m.kind);
        const up = await publicFetch(`${site}/wp-json/wp/v2/media`, {
          method: "POST",
          headers: { Authorization: auth, "Content-Type": file.type, "Content-Disposition": `attachment; filename="${file.filename}"` },
          body: file.buf,
        });
        const d = await json(up);
        if (!up.ok) return fail(`WordPress media: ${d?.message ?? up.status}`);
        if (m.kind === "video") blocks.push(`<video controls src="${d.source_url}"></video>`);
        else {
          blocks.push(`<img src="${d.source_url}" alt="" />`);
          featured = featured ?? d.id;
        }
      }
      const paragraphs = bodyText
        .split(/\n{2,}/)
        .map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br />")}</p>`)
        .join("\n");
      const res = await publicFetch(`${site}/wp-json/wp/v2/posts`, {
        method: "POST",
        headers: { Authorization: auth, "Content-Type": "application/json" },
        body: JSON.stringify({ title, content: [...blocks, paragraphs].join("\n"), status: "publish", ...(featured ? { featured_media: featured } : {}) }),
      });
      const data = await json(res);
      if (!res.ok) return fail(`WordPress: ${data?.message ?? res.status}`);
      return { ok: true, externalPostId: String(data.id) };
    } catch (e: any) {
      return fail(e?.message ?? "Network error");
    }
  },
};
