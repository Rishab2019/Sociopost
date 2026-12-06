import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// TikTok Content Posting API (direct post). accessToken = token with video.publish.
// Uses PULL_FROM_URL so TikTok fetches the video from our (presigned) media URL.
// Requires a video — text-only isn't a TikTok post.
export const TikTokAdapter: PlatformAdapter = {
  key: "tk",
  async publish({ accessToken, text, mediaUrls }: PublishInput): Promise<PublishResult> {
    if (!mediaUrls?.length) return { ok: false, actionRequired: true, message: "TikTok needs a video. Add one, then publish." };
    try {
      const res = await fetch("https://open.tiktokapis.com/v2/post/publish/video/init/", {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          post_info: { title: text.slice(0, 150), privacy_level: "PUBLIC_TO_EVERYONE" },
          source_info: { source: "PULL_FROM_URL", video_url: mediaUrls[0] },
        }),
      });
      const data: any = await res.json();
      if (!res.ok || data?.error?.code !== "ok") return { ok: false, actionRequired: false, message: `TikTok: ${data?.error?.message ?? res.status}` };
      // Direct-post is async; the publish_id can be polled for status.
      return { ok: true, externalPostId: String(data?.data?.publish_id) };
    } catch (e: any) {
      return { ok: false, actionRequired: false, message: e?.message ?? "Network error" };
    }
  },
};
