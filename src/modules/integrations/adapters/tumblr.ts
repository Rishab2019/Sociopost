import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// Tumblr v2 (NPF). accessToken = OAuth2 token, externalAccountId = blog identifier (e.g. myblog.tumblr.com).
export const TumblrAdapter: PlatformAdapter = {
  key: "tu",
  async publish({ accessToken, text, externalAccountId, mediaUrls }: PublishInput): Promise<PublishResult> {
    if (!externalAccountId) return { ok: false, actionRequired: false, message: "Missing Tumblr blog identifier" };
    const content: any[] = [{ type: "text", text }];
    if (mediaUrls?.length) content.push({ type: "image", media: [{ url: mediaUrls[0] }] });
    try {
      const res = await fetch(`https://api.tumblr.com/v2/blog/${externalAccountId}/posts`, {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const data: any = await res.json();
      if (res.status >= 300) return { ok: false, actionRequired: false, message: `Tumblr: ${data?.meta?.msg ?? res.status}` };
      return { ok: true, externalPostId: String(data?.response?.id ?? `tu-${Date.now()}`) };
    } catch (e: any) {
      return { ok: false, actionRequired: false, message: e?.message ?? "Network error" };
    }
  },
};
