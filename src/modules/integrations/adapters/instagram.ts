import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// Instagram Content Publishing: two-step container flow. Requires a PUBLIC image URL
// (Instagram fetches it) — so text-only can't be posted and returns actionRequired.
// accessToken = token with instagram_content_publish, externalAccountId = IG user id.
const GRAPH = "https://graph.facebook.com/v21.0";

export const InstagramAdapter: PlatformAdapter = {
  key: "ig",
  async publish({ accessToken, text, externalAccountId, mediaUrls }: PublishInput): Promise<PublishResult> {
    if (!externalAccountId) return { ok: false, actionRequired: false, message: "Missing Instagram user id" };
    if (!mediaUrls?.length) return { ok: false, actionRequired: true, message: "Instagram requires an image or video. Add media, then publish." };
    try {
      // 1) Create a media container.
      const createBody = new URLSearchParams({ image_url: mediaUrls[0], caption: text, access_token: accessToken });
      const createRes = await fetch(`${GRAPH}/${externalAccountId}/media`, { method: "POST", body: createBody });
      const created: any = await createRes.json();
      if (!createRes.ok) return { ok: false, actionRequired: false, message: `Instagram container: ${created?.error?.message ?? createRes.status}` };

      // 2) Publish the container.
      const pubBody = new URLSearchParams({ creation_id: created.id, access_token: accessToken });
      const pubRes = await fetch(`${GRAPH}/${externalAccountId}/media_publish`, { method: "POST", body: pubBody });
      const published: any = await pubRes.json();
      if (!pubRes.ok) return { ok: false, actionRequired: false, message: `Instagram publish: ${published?.error?.message ?? pubRes.status}` };
      return { ok: true, externalPostId: String(published.id) };
    } catch (e: any) {
      return { ok: false, actionRequired: false, message: e?.message ?? "Network error" };
    }
  },
};
