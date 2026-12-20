import { fail, json } from "./media";
import { hashtags, titleAndBody } from "./text";
import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// DEV (dev.to) articles. accessToken = API key from Settings > Extensions.
// First line is the title, the rest is the Markdown body; up to 4 hashtags become tags.
export const DevtoAdapter: PlatformAdapter = {
  key: "dv",
  async publish(input: PublishInput): Promise<PublishResult> {
    const { accessToken, text } = input;
    const { title, body } = titleAndBody(text, 128);
    const tags = hashtags(text, 4).map((t) => t.replace(/[^a-z0-9]/g, "")).filter(Boolean);
    try {
      const res = await fetch("https://dev.to/api/articles", {
        method: "POST",
        headers: { "api-key": accessToken, "Content-Type": "application/json", Accept: "application/vnd.forem.api-v1+json", "User-Agent": "SocioPost/1.0" },
        body: JSON.stringify({ article: { title, body_markdown: body, published: true, ...(tags.length ? { tags } : {}) } }),
      });
      const data = await json(res);
      if (!res.ok || !data.id) return fail(`DEV ${res.status}: ${data?.error ?? ""}`);
      return { ok: true, externalPostId: String(data.id) };
    } catch (e: any) {
      return fail(e?.message ?? "Network error");
    }
  },
};
