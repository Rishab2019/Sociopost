import { publicFetch } from "../../../lib/safeFetch";
import { download, fail, json, mediaOf } from "./media";
import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// Misskey (and forks such as Sharkey, Firefish, Iceshrimp), on the fediverse.
// accessToken = access token from Settings > API, externalAccountId = server
// (e.g. misskey.io). Images and video go to the drive first, up to 16 per note.
export const MisskeyAdapter: PlatformAdapter = {
  key: "mk",
  async publish(input: PublishInput): Promise<PublishResult> {
    const { accessToken, text, externalAccountId } = input;
    const server = (externalAccountId || "misskey.io").replace(/^https?:\/\//, "").replace(/\/$/, "");
    try {
      const fileIds: string[] = [];
      for (const m of mediaOf(input).slice(0, 16)) {
        const f = await download(m.url, m.kind);
        const fd = new FormData();
        fd.append("i", accessToken);
        fd.append("file", new Blob([f.buf], { type: f.type }), f.filename);
        const up = await publicFetch(`https://${server}/api/drive/files/create`, { method: "POST", body: fd });
        const d = await json(up);
        if (!up.ok || !d.id) return fail(`Misskey media ${up.status}: ${d?.error?.message ?? ""}`);
        fileIds.push(String(d.id));
      }
      const res = await publicFetch(`https://${server}/api/notes/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ i: accessToken, text: text || null, visibility: "public", ...(fileIds.length ? { fileIds } : {}) }),
      });
      const data = await json(res);
      const id = data?.createdNote?.id;
      if (!res.ok || !id) return fail(`Misskey ${res.status}: ${data?.error?.message ?? ""}`);
      return { ok: true, externalPostId: String(id) };
    } catch (e: any) {
      return fail(e?.message ?? "Network error");
    }
  },
};
