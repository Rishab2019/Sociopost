import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// Pinterest Pins. accessToken = user token, externalAccountId = board id.
// A pin needs an image; without one we fall back to the assisted flow.
export const PinterestAdapter: PlatformAdapter = {
  key: "pi",
  async publish({ accessToken, text, externalAccountId, mediaUrls }: PublishInput): Promise<PublishResult> {
    if (!externalAccountId) return { ok: false, actionRequired: false, message: "Missing Pinterest board id" };
    if (!mediaUrls?.length) return { ok: false, actionRequired: true, message: "Pinterest pins need an image. Add one, then publish." };
    try {
      const res = await fetch("https://api.pinterest.com/v5/pins", {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          board_id: externalAccountId,
          description: text,
          media_source: { source_type: "image_url", url: mediaUrls[0] },
        }),
      });
      const data: any = await res.json();
      if (!res.ok) return { ok: false, actionRequired: false, message: `Pinterest: ${data?.message ?? res.status}` };
      return { ok: true, externalPostId: String(data.id) };
    } catch (e: any) {
      return { ok: false, actionRequired: false, message: e?.message ?? "Network error" };
    }
  },
};
