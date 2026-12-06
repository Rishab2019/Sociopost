import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// Facebook Page feed. accessToken = Page access token, externalAccountId = Page id.
// With a photo, posts to /{page}/photos; text-only posts to /{page}/feed.
const GRAPH = "https://graph.facebook.com/v21.0";

export const FacebookAdapter: PlatformAdapter = {
  key: "fb",
  async publish({ accessToken, text, externalAccountId, mediaUrls }: PublishInput): Promise<PublishResult> {
    if (!externalAccountId) return { ok: false, actionRequired: false, message: "Missing Facebook Page id" };
    try {
      const hasPhoto = (mediaUrls?.length ?? 0) > 0;
      const url = hasPhoto ? `${GRAPH}/${externalAccountId}/photos` : `${GRAPH}/${externalAccountId}/feed`;
      const body = new URLSearchParams(hasPhoto ? { url: mediaUrls![0], caption: text, access_token: accessToken } : { message: text, access_token: accessToken });
      const res = await fetch(url, { method: "POST", body });
      const data: any = await res.json();
      if (!res.ok) return { ok: false, actionRequired: false, message: `Facebook: ${data?.error?.message ?? res.status}` };
      return { ok: true, externalPostId: String(data.post_id ?? data.id) };
    } catch (e: any) {
      return { ok: false, actionRequired: false, message: e?.message ?? "Network error" };
    }
  },
};
