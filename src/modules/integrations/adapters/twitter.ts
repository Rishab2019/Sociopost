import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// X (Twitter) v2. accessToken = OAuth2 user token with tweet.write.
// Text-only here; media requires the separate v1.1 media upload then media_ids.
export const TwitterAdapter: PlatformAdapter = {
  key: "tw",
  async publish({ accessToken, text }: PublishInput): Promise<PublishResult> {
    try {
      const res = await fetch("https://api.twitter.com/2/tweets", {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ text: text.slice(0, 280) }),
      });
      const data: any = await res.json();
      if (!res.ok) return { ok: false, actionRequired: false, message: `X: ${data?.detail ?? data?.title ?? res.status}` };
      return { ok: true, externalPostId: String(data.data?.id) };
    } catch (e: any) {
      return { ok: false, actionRequired: false, message: e?.message ?? "Network error" };
    }
  },
};
