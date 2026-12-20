import { publicFetch } from "../../../lib/safeFetch";
import { download, fail, json, mediaOf } from "./media";
import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// Bluesky (AT Protocol). accessToken = session JWT (refreshed automatically),
// externalAccountId = DID, meta.pds = the account's PDS host (default bsky.social).
// Up to 4 images are uploaded as blobs and embedded; links and #tags become
// clickable facets so they work like posts made in the Bluesky app.
const MAX_BLOB = 1_000_000; // Bluesky's image size limit

/** Byte-offset facets for URLs and hashtags (AT Protocol counts UTF-8 bytes). */
export function facetsFor(text: string): any[] {
  const facets: any[] = [];
  const enc = new TextEncoder();
  const byteAt = (i: number) => enc.encode(text.slice(0, i)).length;
  for (const m of text.matchAll(/https?:\/\/[^\s<>"')\]]+/g)) {
    const uri = m[0].replace(/[.,;:!?]+$/, "");
    const start = m.index!;
    facets.push({
      index: { byteStart: byteAt(start), byteEnd: byteAt(start + uri.length) },
      features: [{ $type: "app.bsky.richtext.facet#link", uri }],
    });
  }
  for (const m of text.matchAll(/(^|\s)#([\p{L}\p{N}_]{1,64})/gu)) {
    const start = m.index! + m[1].length;
    facets.push({
      index: { byteStart: byteAt(start), byteEnd: byteAt(start + 1 + m[2].length) },
      features: [{ $type: "app.bsky.richtext.facet#tag", tag: m[2] }],
    });
  }
  return facets;
}

export const BlueskyAdapter: PlatformAdapter = {
  key: "bs",
  async publish(input: PublishInput): Promise<PublishResult> {
    const { accessToken, text, externalAccountId, meta } = input;
    if (!accessToken || !externalAccountId) return fail("Missing Bluesky session/DID");
    const host = (meta?.pds as string) || "bsky.social";
    const auth = { Authorization: `Bearer ${accessToken}` };
    try {
      const images: any[] = [];
      for (const m of mediaOf(input).filter((x) => x.kind === "image").slice(0, 4)) {
        const file = await download(m.url, "image");
        if (file.buf.length > MAX_BLOB) return fail("Bluesky images must be under 1 MB — use a smaller image.");
        const up = await publicFetch(`https://${host}/xrpc/com.atproto.repo.uploadBlob`, {
          method: "POST",
          headers: { ...auth, "Content-Type": file.type },
          body: file.buf,
        });
        const blob = await json(up);
        if (!up.ok) return fail(`Bluesky image upload ${up.status}`);
        images.push({ alt: "", image: blob.blob });
      }
      const record: any = { $type: "app.bsky.feed.post", text, createdAt: new Date().toISOString() };
      const facets = facetsFor(text);
      if (facets.length) record.facets = facets;
      if (images.length) record.embed = { $type: "app.bsky.embed.images", images };
      const res = await publicFetch(`https://${host}/xrpc/com.atproto.repo.createRecord`, {
        method: "POST",
        headers: { ...auth, "Content-Type": "application/json" },
        body: JSON.stringify({ repo: externalAccountId, collection: "app.bsky.feed.post", record }),
      });
      if (!res.ok) return fail(`Bluesky ${res.status}: ${(await res.text()).slice(0, 300)}`);
      const data = await json(res);
      return { ok: true, externalPostId: data.uri ?? `bsky-${Date.now()}` };
    } catch (e: any) {
      return fail(e?.message ?? "Network error");
    }
  },
};
