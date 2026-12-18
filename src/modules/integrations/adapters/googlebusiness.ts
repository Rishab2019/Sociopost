import { fail, json, mediaOf } from "./media";
import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// Google Business Profile local posts ("updates"). accessToken = OAuth token
// (business.manage), externalAccountId = "accounts/{a}/locations/{l}".
// Text up to 1,500 characters, optionally one photo (Google fetches it).
export const GoogleBusinessAdapter: PlatformAdapter = {
  key: "gb",
  async publish(input: PublishInput): Promise<PublishResult> {
    const { accessToken, text, externalAccountId } = input;
    if (!externalAccountId) return fail("Missing Business Profile location");
    const payload: any = { languageCode: "en", summary: text.slice(0, 1500), topicType: "STANDARD" };
    const photo = mediaOf(input).find((m) => m.kind === "image");
    if (photo) payload.media = [{ mediaFormat: "PHOTO", sourceUrl: photo.url }];
    try {
      const res = await fetch(`https://mybusiness.googleapis.com/v4/${externalAccountId}/localPosts`, {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await json(res);
      if (!res.ok) return fail(`Google Business: ${data?.error?.message ?? res.status}`);
      return { ok: true, externalPostId: String(data.name ?? `gb-${Date.now()}`) };
    } catch (e: any) {
      return fail(e?.message ?? "Network error");
    }
  },
};
