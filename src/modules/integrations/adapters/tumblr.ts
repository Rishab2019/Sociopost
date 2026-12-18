import { download, fail, json, mediaOf } from "./media";
import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// Tumblr v2 (NPF). accessToken = OAuth2 token, externalAccountId = blog name.
// Images and video are uploaded with the post as multipart parts (Tumblr won't
// fetch them from a temporary URL reliably).
export const TumblrAdapter: PlatformAdapter = {
  key: "tu",
  async publish(input: PublishInput): Promise<PublishResult> {
    const { accessToken, text, externalAccountId: blog } = input;
    if (!blog) return fail("Missing Tumblr blog identifier");
    const media = mediaOf(input).slice(0, 10);
    const content: any[] = [{ type: "text", text }];
    try {
      const fd = new FormData();
      for (let i = 0; i < media.length; i++) {
        const m = media[i];
        const file = await download(m.url, m.kind);
        const ident = `media${i}`;
        content.push({ type: m.kind === "video" ? "video" : "image", media: [{ type: file.type, identifier: ident }] });
        fd.append(ident, new Blob([file.buf], { type: file.type }), file.filename);
      }
      const payload = JSON.stringify({ content });
      let res: Response;
      if (media.length) {
        fd.append("json", new Blob([payload], { type: "application/json" }));
        res = await fetch(`https://api.tumblr.com/v2/blog/${encodeURIComponent(blog)}/posts`, {
          method: "POST",
          headers: { Authorization: `Bearer ${accessToken}` },
          body: fd,
        });
      } else {
        res = await fetch(`https://api.tumblr.com/v2/blog/${encodeURIComponent(blog)}/posts`, {
          method: "POST",
          headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
          body: payload,
        });
      }
      const data = await json(res);
      if (res.status >= 300) return fail(`Tumblr: ${data?.meta?.msg ?? res.status}`);
      return { ok: true, externalPostId: String(data?.response?.id ?? `tu-${Date.now()}`) };
    } catch (e: any) {
      return fail(`Tumblr: ${e?.message ?? "Network error"}`);
    }
  },
};
