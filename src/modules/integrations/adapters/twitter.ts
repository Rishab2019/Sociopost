import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// X (Twitter) v2. accessToken = OAuth2 user token with tweet.write + media.write.
// Media is uploaded via the chunked v2 media endpoints (INIT/APPEND/FINALIZE),
// then the returned media_ids are attached to the tweet. Up to 4 images, or 1 video.
const UPLOAD = "https://api.x.com/2/media/upload";

async function uploadOne(accessToken: string, url: string): Promise<string> {
  const src = await fetch(url);
  if (!src.ok) throw new Error(`read media ${src.status}`);
  const buf = Buffer.from(await src.arrayBuffer());
  const mediaType = src.headers.get("content-type") || "application/octet-stream";
  const isVideo = mediaType.startsWith("video");
  const category = isVideo ? "tweet_video" : "tweet_image";

  // INIT
  const init = await form(accessToken, { command: "INIT", total_bytes: String(buf.length), media_type: mediaType, media_category: category });
  const initData: any = await init.json();
  if (!init.ok) throw new Error(`INIT ${init.status}: ${JSON.stringify(initData).slice(0, 200)}`);
  const mediaId: string = initData.data?.id || initData.media_id_string || initData.id;
  if (!mediaId) throw new Error("no media id from INIT");

  // APPEND in ~4MB segments
  const CHUNK = 4 * 1024 * 1024;
  let seg = 0;
  for (let off = 0; off < buf.length; off += CHUNK) {
    const slice = buf.subarray(off, Math.min(off + CHUNK, buf.length));
    const fd = new FormData();
    fd.append("command", "APPEND");
    fd.append("media_id", mediaId);
    fd.append("segment_index", String(seg));
    fd.append("media", new Blob([slice], { type: mediaType }));
    const ap = await fetch(UPLOAD, { method: "POST", headers: { Authorization: `Bearer ${accessToken}` }, body: fd });
    if (!ap.ok) throw new Error(`APPEND ${seg} ${ap.status}: ${(await ap.text()).slice(0, 200)}`);
    seg++;
  }

  // FINALIZE
  const fin = await form(accessToken, { command: "FINALIZE", media_id: mediaId });
  const finData: any = await fin.json();
  if (!fin.ok) throw new Error(`FINALIZE ${fin.status}: ${JSON.stringify(finData).slice(0, 200)}`);

  // Video transcodes async — poll STATUS until succeeded.
  let info = finData.data?.processing_info || finData.processing_info;
  while (info && info.state && info.state !== "succeeded") {
    if (info.state === "failed") throw new Error(`media processing failed: ${info.error?.message || ""}`);
    await new Promise((r) => setTimeout(r, Math.max(1000, (info.check_after_secs || 1) * 1000)));
    const st = await fetch(`${UPLOAD}?command=STATUS&media_id=${mediaId}`, { headers: { Authorization: `Bearer ${accessToken}` } });
    const stData: any = await st.json();
    info = stData.data?.processing_info || stData.processing_info;
  }
  return mediaId;
}

function form(accessToken: string, fields: Record<string, string>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.append(k, v);
  return fetch(UPLOAD, { method: "POST", headers: { Authorization: `Bearer ${accessToken}` }, body: fd });
}

export const TwitterAdapter: PlatformAdapter = {
  key: "tw",
  async publish({ accessToken, text, mediaUrls }: PublishInput): Promise<PublishResult> {
    try {
      const urls = (mediaUrls || []).slice(0, 4); // X allows up to 4 images or 1 video
      let mediaIds: string[] = [];
      try {
        mediaIds = [];
        for (const u of urls) mediaIds.push(await uploadOne(accessToken, u));
      } catch (e: any) {
        // Media failed: don't post a mangled tweet — surface it, retryable.
        return { ok: false, actionRequired: false, message: `X media upload: ${e?.message ?? "failed"}` };
      }

      const payload: any = { text: text.slice(0, 280) };
      if (mediaIds.length) payload.media = { media_ids: mediaIds };

      const res = await fetch("https://api.twitter.com/2/tweets", {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data: any = await res.json();
      if (!res.ok) return { ok: false, actionRequired: false, message: `X: ${data?.detail ?? data?.title ?? res.status}` };
      return { ok: true, externalPostId: String(data.data?.id) };
    } catch (e: any) {
      return { ok: false, actionRequired: false, message: e?.message ?? "Network error" };
    }
  },
};
