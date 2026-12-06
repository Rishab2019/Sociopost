import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// WordPress REST API. accessToken = application password/JWT, externalAccountId = site base URL.
export const WordPressAdapter: PlatformAdapter = {
  key: "wp",
  async publish({ accessToken, text, externalAccountId }: PublishInput): Promise<PublishResult> {
    if (!externalAccountId) return { ok: false, actionRequired: false, message: "Missing WordPress site URL" };
    const site = externalAccountId.replace(/\/$/, "");
    const title = (text.split("\n")[0] || "New post").slice(0, 120);
    try {
      const res = await fetch(`${site}/wp-json/wp/v2/posts`, {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ title, content: text, status: "publish" }),
      });
      const data: any = await res.json();
      if (!res.ok) return { ok: false, actionRequired: false, message: `WordPress: ${data?.message ?? res.status}` };
      return { ok: true, externalPostId: String(data.id) };
    } catch (e: any) {
      return { ok: false, actionRequired: false, message: e?.message ?? "Network error" };
    }
  },
};
