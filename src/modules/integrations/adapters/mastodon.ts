import { publicFetch } from "../../../lib/safeFetch";
import { download, fail, json, mediaOf, sleep } from "./media";
import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// Mastodon: free official API. externalAccountId holds the instance domain (e.g. "mastodon.social").
// Up to 4 attachments are uploaded first (video is processed asynchronously).
export const MastodonAdapter: PlatformAdapter = {
  key: "ms",
  async publish(input: PublishInput): Promise<PublishResult> {
    const { accessToken, text, externalAccountId } = input;
    const instance = (externalAccountId || "mastodon.social").replace(/^https?:\/\//, "").replace(/\/$/, "");
    const auth = { Authorization: `Bearer ${accessToken}` };
    try {
      const ids: string[] = [];
      for (const m of mediaOf(input).slice(0, 4)) {
        const file = await download(m.url, m.kind);
        const fd = new FormData();
        fd.append("file", new Blob([file.buf], { type: file.type }), file.filename);
        const up = await publicFetch(`https://${instance}/api/v2/media`, { method: "POST", headers: auth, body: fd });
        const att = await json(up);
        if (!up.ok) return fail(`Mastodon media ${up.status}: ${att?.error ?? ""}`);
        // 202 = still processing; wait until the URL is ready (max ~2 minutes).
        let ready = up.status === 200 && att.url;
        const started = Date.now();
        while (!ready && Date.now() - started < 120_000) {
          await sleep(2000);
          const st = await publicFetch(`https://${instance}/api/v1/media/${att.id}`, { headers: auth });
          ready = st.status === 200 && Boolean((await json(st)).url);
        }
        if (!ready) return fail("Mastodon is still processing the media — try again shortly.");
        ids.push(String(att.id));
      }
      const res = await publicFetch(`https://${instance}/api/v1/statuses`, {
        method: "POST",
        headers: { ...auth, "Content-Type": "application/json" },
        body: JSON.stringify({ status: text, ...(ids.length ? { media_ids: ids } : {}) }),
      });
      if (!res.ok) return fail(`Mastodon ${res.status}: ${(await res.text()).slice(0, 300)}`);
      const data = await json(res);
      return { ok: true, externalPostId: String(data.id) };
    } catch (e: any) {
      return fail(e?.message ?? "Network error");
    }
  },
};
