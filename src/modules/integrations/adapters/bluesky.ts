import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// Bluesky (AT Protocol). accessToken = session JWT, externalAccountId = DID.
// PDS host defaults to bsky.social; adjust if the account lives on another PDS.
export const BlueskyAdapter: PlatformAdapter = {
  key: "bs",
  async publish({ accessToken, text, externalAccountId }: PublishInput): Promise<PublishResult> {
    if (!accessToken || !externalAccountId) return { ok: false, actionRequired: false, message: "Missing Bluesky session/DID" };
    try {
      const res = await fetch("https://bsky.social/xrpc/com.atproto.repo.createRecord", {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          repo: externalAccountId,
          collection: "app.bsky.feed.post",
          record: { $type: "app.bsky.feed.post", text, createdAt: new Date().toISOString() },
        }),
      });
      if (!res.ok) return { ok: false, actionRequired: false, message: `Bluesky ${res.status}: ${await res.text()}` };
      const data: any = await res.json();
      return { ok: true, externalPostId: data.uri ?? `bsky-${Date.now()}` };
    } catch (e: any) {
      return { ok: false, actionRequired: false, message: e?.message ?? "Network error" };
    }
  },
};
