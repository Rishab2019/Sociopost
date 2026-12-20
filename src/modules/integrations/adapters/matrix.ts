import { randomUUID } from "crypto";
import { publicFetch } from "../../../lib/safeFetch";
import { download, fail, json, mediaOf } from "./media";
import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// Matrix (Element and other clients). accessToken = the account's access token,
// externalAccountId = room id (!abc:matrix.org), meta.homeserver = the server the
// account lives on (e.g. matrix.org). Text goes as one message; each image or video
// is uploaded to the server and sent as its own message after it.
export const MatrixAdapter: PlatformAdapter = {
  key: "mx",
  async publish(input: PublishInput): Promise<PublishResult> {
    const { accessToken, text, externalAccountId, meta } = input;
    const hs = String(meta?.homeserver || "matrix.org").replace(/^https?:\/\//, "").replace(/\/$/, "");
    if (!externalAccountId) return fail("Missing Matrix room");
    const auth = { Authorization: `Bearer ${accessToken}` };
    const send = async (content: Record<string, unknown>) => {
      const url = `https://${hs}/_matrix/client/v3/rooms/${encodeURIComponent(externalAccountId)}/send/m.room.message/${randomUUID()}`;
      const res = await publicFetch(url, { method: "PUT", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify(content) });
      const d = await json(res);
      if (!res.ok || !d.event_id) throw new Error(`Matrix ${res.status}: ${d?.error ?? ""}`);
      return String(d.event_id);
    };
    try {
      let first = "";
      if (text.trim()) first = await send({ msgtype: "m.text", body: text });
      for (const m of mediaOf(input).slice(0, 10)) {
        const f = await download(m.url, m.kind);
        const up = await publicFetch(`https://${hs}/_matrix/media/v3/upload?filename=${encodeURIComponent(f.filename)}`, {
          method: "POST",
          headers: { ...auth, "Content-Type": f.type },
          body: new Blob([new Uint8Array(f.buf)], { type: f.type }),
        });
        const u = await json(up);
        if (!up.ok || !u.content_uri) return fail(`Matrix media ${up.status}: ${u?.error ?? ""}`);
        const id = await send({
          msgtype: m.kind === "video" ? "m.video" : "m.image",
          body: f.filename,
          url: u.content_uri,
          info: { mimetype: f.type, size: f.buf.length },
        });
        first = first || id;
      }
      if (!first) return fail("Nothing to send");
      return { ok: true, externalPostId: first };
    } catch (e: any) {
      return fail(e?.message ?? "Network error");
    }
  },
};
