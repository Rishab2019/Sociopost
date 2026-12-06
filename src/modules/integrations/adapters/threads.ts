import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// Threads: two-step create + publish. accessToken = Threads token,
// externalAccountId = Threads user id. Text supported; media optional (image URL).
const BASE = "https://graph.threads.net/v1.0";

export const ThreadsAdapter: PlatformAdapter = {
  key: "th",
  async publish({ accessToken, text, externalAccountId, mediaUrls }: PublishInput): Promise<PublishResult> {
    if (!externalAccountId) return { ok: false, actionRequired: false, message: "Missing Threads user id" };
    try {
      const create = new URLSearchParams({ access_token: accessToken, text });
      if (mediaUrls?.length) {
        create.set("media_type", "IMAGE");
        create.set("image_url", mediaUrls[0]);
      } else {
        create.set("media_type", "TEXT");
      }
      const createRes = await fetch(`${BASE}/${externalAccountId}/threads`, { method: "POST", body: create });
      const created: any = await createRes.json();
      if (!createRes.ok) return { ok: false, actionRequired: false, message: `Threads container: ${created?.error?.message ?? createRes.status}` };

      const pub = new URLSearchParams({ access_token: accessToken, creation_id: created.id });
      const pubRes = await fetch(`${BASE}/${externalAccountId}/threads_publish`, { method: "POST", body: pub });
      const published: any = await pubRes.json();
      if (!pubRes.ok) return { ok: false, actionRequired: false, message: `Threads publish: ${published?.error?.message ?? pubRes.status}` };
      return { ok: true, externalPostId: String(published.id) };
    } catch (e: any) {
      return { ok: false, actionRequired: false, message: e?.message ?? "Network error" };
    }
  },
};
