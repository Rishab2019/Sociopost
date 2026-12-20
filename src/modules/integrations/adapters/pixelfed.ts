import { publicFetch } from "../../../lib/safeFetch";
import { download, fail, json, mediaOf } from "./media";
import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// Pixelfed: photo sharing on the fediverse, with a Mastodon-compatible API.
// accessToken = personal access token, externalAccountId = instance domain
// (e.g. pixelfed.social). Every post needs at least one photo or video; up to 4.
export const PixelfedAdapter: PlatformAdapter = {
  key: "px",
  async publish(input: PublishInput): Promise<PublishResult> {
    const { accessToken, text, externalAccountId } = input;
    const instance = (externalAccountId || "pixelfed.social").replace(/^https?:\/\//, "").replace(/\/$/, "");
    const auth = { Authorization: `Bearer ${accessToken}`, Accept: "application/json" };
    const media = mediaOf(input).slice(0, 4);
    if (!media.length) return fail("Pixelfed posts need a photo or video.");
    try {
      const ids: string[] = [];
      for (const m of media) {
        const file = await download(m.url, m.kind);
        const fd = new FormData();
        fd.append("file", new Blob([file.buf], { type: file.type }), file.filename);
        const up = await publicFetch(`https://${instance}/api/v1/media`, { method: "POST", headers: auth, body: fd });
        const att = await json(up);
        if (!up.ok || !att.id) return fail(`Pixelfed media ${up.status}: ${att?.error ?? att?.message ?? ""}`);
        ids.push(String(att.id));
      }
      const res = await publicFetch(`https://${instance}/api/v1/statuses`, {
        method: "POST",
        headers: { ...auth, "Content-Type": "application/json" },
        body: JSON.stringify({ status: text, media_ids: ids }),
      });
      const data = await json(res);
      if (!res.ok || !data.id) return fail(`Pixelfed ${res.status}: ${data?.error ?? data?.message ?? ""}`);
      return { ok: true, externalPostId: String(data.id) };
    } catch (e: any) {
      return fail(e?.message ?? "Network error");
    }
  },
};
