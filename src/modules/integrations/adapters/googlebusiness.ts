import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// Google Business Profile local posts. accessToken = OAuth token,
// externalAccountId = resource name "accounts/{a}/locations/{l}".
export const GoogleBusinessAdapter: PlatformAdapter = {
  key: "gb",
  async publish({ accessToken, text, externalAccountId, mediaUrls }: PublishInput): Promise<PublishResult> {
    if (!externalAccountId) return { ok: false, actionRequired: false, message: "Missing Business Profile location" };
    const payload: any = { languageCode: "en-US", summary: text.slice(0, 1500), topicType: "STANDARD" };
    if (mediaUrls?.length) payload.media = [{ mediaFormat: "PHOTO", sourceUrl: mediaUrls[0] }];
    try {
      const res = await fetch(`https://mybusiness.googleapis.com/v4/${externalAccountId}/localPosts`, {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data: any = await res.json();
      if (!res.ok) return { ok: false, actionRequired: false, message: `Google Business: ${data?.error?.message ?? res.status}` };
      return { ok: true, externalPostId: String(data.name ?? `gb-${Date.now()}`) };
    } catch (e: any) {
      return { ok: false, actionRequired: false, message: e?.message ?? "Network error" };
    }
  },
};
