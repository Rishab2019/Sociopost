import { fail, json } from "./media";
import { hashtags, textToHtml, titleAndBody } from "./text";
import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// Blogger (Google). accessToken from signing in with Google, externalAccountId =
// blog id. First line is the title, hashtags become labels. Text only: Blogger's
// API can't upload images.
export const BloggerAdapter: PlatformAdapter = {
  key: "bg",
  async publish(input: PublishInput): Promise<PublishResult> {
    const { accessToken, text, externalAccountId } = input;
    if (!externalAccountId) return fail("Missing Blogger blog");
    const { title, body } = titleAndBody(text, 200);
    const labels = hashtags(text, 10);
    try {
      const res = await fetch(`https://www.googleapis.com/blogger/v3/blogs/${encodeURIComponent(externalAccountId)}/posts/`, {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "blogger#post", title, content: textToHtml(body), ...(labels.length ? { labels } : {}) }),
      });
      const data = await json(res);
      if (!res.ok || !data.id) return fail(`Blogger ${res.status}: ${data?.error?.message ?? ""}`);
      return { ok: true, externalPostId: String(data.id) };
    } catch (e: any) {
      return fail(e?.message ?? "Network error");
    }
  },
};
