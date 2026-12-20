import { createCipheriv, randomBytes } from "crypto";
import { download, fail, json, mediaOf } from "./media";
import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// Snapchat Public Profiles, through Snap's Public Profile API (Snap allow-lists the
// developer app first). accessToken from signing in with Snapchat,
// externalAccountId = public profile id. A video goes out as a Spotlight, with the
// text as its description (160 characters); a photo goes out as a Story. Media is
// encrypted (AES-256-CBC) before upload, as Snap requires.
const API = "https://businessapi.snapchat.com";
const CHUNK = 32 * 1024 * 1024;

export function encryptMedia(buf: Buffer, key = randomBytes(32), iv = randomBytes(16)) {
  const c = createCipheriv("aes-256-cbc", key, iv);
  return { data: Buffer.concat([c.update(buf), c.final()]), key, iv };
}

const joinPath = (p: string) => `${API}/${String(p).replace(/^\/+/, "")}`;

export const SnapchatAdapter: PlatformAdapter = {
  key: "sn",
  async publish(input: PublishInput): Promise<PublishResult> {
    const { accessToken, text, externalAccountId } = input;
    if (!externalAccountId) return fail("Missing Snapchat profile");
    const m = mediaOf(input)[0];
    if (!m) return fail("Snapchat posts need a photo or video.");
    const auth = { Authorization: `Bearer ${accessToken}` };
    const profile = `${API}/v1/public_profiles/${encodeURIComponent(externalAccountId)}`;
    try {
      const f = await download(m.url, m.kind);
      const enc = encryptMedia(f.buf);
      const create = await fetch(`${profile}/media`, {
        method: "POST",
        headers: { ...auth, "Content-Type": "application/json" },
        body: JSON.stringify({ type: m.kind === "video" ? "VIDEO" : "IMAGE", name: `sociopost-${Date.now()}`, key: enc.key.toString("base64"), iv: enc.iv.toString("base64") }),
      });
      const c = await json(create);
      if (!create.ok || !c.media_id || !c.add_path || !c.finalize_path) return fail(`Snapchat media ${create.status}: ${c?.display_message ?? c?.debug_message ?? ""}`);
      for (let i = 0, part = 1; i < enc.data.length; i += CHUNK, part++) {
        const fd = new FormData();
        fd.append("action", "ADD");
        fd.append("part_number", String(part));
        fd.append("file", new Blob([new Uint8Array(enc.data.subarray(i, i + CHUNK))]), "chunk");
        const add = await fetch(joinPath(c.add_path), { method: "POST", headers: auth, body: fd });
        if (!add.ok) return fail(`Snapchat upload ${add.status}`);
      }
      const fin = new FormData();
      fin.append("action", "FINALIZE");
      const done = await fetch(joinPath(c.finalize_path), { method: "POST", headers: auth, body: fin });
      if (!done.ok) return fail(`Snapchat upload ${done.status}`);

      const spotlight = m.kind === "video";
      const res = await fetch(`${profile}/${spotlight ? "spotlights" : "stories"}`, {
        method: "POST",
        headers: { ...auth, "Content-Type": "application/json" },
        body: JSON.stringify(spotlight ? { media_id: c.media_id, locale: "en_US", ...(text.trim() ? { description: text.trim().slice(0, 160) } : {}) } : { media_id: c.media_id }),
      });
      const d = await json(res);
      if (!res.ok) return fail(`Snapchat ${res.status}: ${d?.display_message ?? d?.debug_message ?? ""}`);
      return { ok: true, externalPostId: String(d.spotlight_id || d.request_id || c.media_id) };
    } catch (e: any) {
      return fail(e?.message ?? "Network error");
    }
  },
};
