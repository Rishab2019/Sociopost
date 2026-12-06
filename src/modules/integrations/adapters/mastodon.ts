import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// Mastodon: free official API. externalAccountId holds the instance domain (e.g. "mastodon.social").
export const MastodonAdapter: PlatformAdapter = {
  key: "ms",
  async publish({ accessToken, text, externalAccountId }: PublishInput): Promise<PublishResult> {
    const instance = externalAccountId || "mastodon.social";
    try {
      const res = await fetch(`https://${instance}/api/v1/statuses`, {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ status: text }),
      });
      if (!res.ok) return { ok: false, actionRequired: false, message: `Mastodon ${res.status}: ${await res.text()}` };
      const data: any = await res.json();
      return { ok: true, externalPostId: String(data.id) };
    } catch (e: any) {
      return { ok: false, actionRequired: false, message: e?.message ?? "Network error" };
    }
  },
};
