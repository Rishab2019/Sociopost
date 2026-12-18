import { download, fail, json, mediaOf, sleep } from "./media";
import { PlatformAdapter, PublishInput, PublishResult } from "./types";
import { xAuth } from "./xkeys";

// X (Twitter) API v2. accessToken = the customer's own app keys (JSON, signed with
// OAuth 1.0a, see xkeys.ts) or an OAuth2 user token with tweet.write + media.write.
// Media goes through the v2 chunked upload (initialize / append / finalize, then
// status polling for video), and the media ids are attached to the post.
// Up to 4 images, or 1 video.
const API = "https://api.x.com/2";

async function uploadOne(token: string, url: string, kind: "image" | "video"): Promise<string> {
  const file = await download(url, kind);
  const isVideo = file.type.startsWith("video") || kind === "video";
  const auth = (method: string, url: string) => ({ Authorization: xAuth(token, method, url) });

  const initUrl = `${API}/media/upload/initialize`;
  const init = await fetch(initUrl, {
    method: "POST",
    headers: { ...auth("POST", initUrl), "Content-Type": "application/json" },
    body: JSON.stringify({ media_type: file.type, total_bytes: file.buf.length, media_category: isVideo ? "tweet_video" : "tweet_image" }),
  });
  const initData = await json(init);
  if (!init.ok) throw new Error(`initialize ${init.status}: ${JSON.stringify(initData).slice(0, 200)}`);
  const mediaId: string = initData.data?.id;
  if (!mediaId) throw new Error("no media id from initialize");

  const CHUNK = 4 * 1024 * 1024;
  for (let off = 0, seg = 0; off < file.buf.length; off += CHUNK, seg++) {
    const fd = new FormData();
    fd.append("segment_index", String(seg));
    fd.append("media", new Blob([file.buf.subarray(off, Math.min(off + CHUNK, file.buf.length))], { type: file.type }), file.filename);
    const apUrl = `${API}/media/upload/${mediaId}/append`;
    const ap = await fetch(apUrl, { method: "POST", headers: auth("POST", apUrl), body: fd });
    if (!ap.ok) throw new Error(`append ${seg} ${ap.status}: ${(await ap.text()).slice(0, 200)}`);
  }

  const finUrl = `${API}/media/upload/${mediaId}/finalize`;
  const fin = await fetch(finUrl, { method: "POST", headers: auth("POST", finUrl) });
  const finData = await json(fin);
  if (!fin.ok) throw new Error(`finalize ${fin.status}: ${JSON.stringify(finData).slice(0, 200)}`);

  // Video transcodes asynchronously — poll until it succeeds (max ~5 minutes).
  let info = finData.data?.processing_info;
  const started = Date.now();
  while (info && info.state && info.state !== "succeeded") {
    if (info.state === "failed") throw new Error(`media processing failed: ${info.error?.message || ""}`);
    if (Date.now() - started > 5 * 60_000) throw new Error("media still processing");
    await sleep(Math.max(1000, (info.check_after_secs || 1) * 1000));
    const stUrl = `${API}/media/upload?command=STATUS&media_id=${mediaId}`;
    const st = await fetch(stUrl, { headers: auth("GET", stUrl) });
    info = (await json(st)).data?.processing_info;
  }
  return mediaId;
}

export const TwitterAdapter: PlatformAdapter = {
  key: "tw",
  async publish(input: PublishInput): Promise<PublishResult> {
    const { accessToken, text } = input;
    const media = mediaOf(input);
    const video = media.find((m) => m.kind === "video");
    const items = video ? [video] : media.filter((m) => m.kind === "image").slice(0, 4);
    const mediaIds: string[] = [];
    try {
      for (const m of items) mediaIds.push(await uploadOne(accessToken, m.url, m.kind));
    } catch (e: any) {
      // Media failed: don't post a mangled tweet — surface it, retryable.
      return fail(`X media upload: ${e?.message ?? "failed"}`);
    }
    try {
      const payload: any = { text: text.slice(0, 280) };
      if (mediaIds.length) payload.media = { media_ids: mediaIds };
      const res = await fetch(`${API}/tweets`, {
        method: "POST",
        headers: { Authorization: xAuth(accessToken, "POST", `${API}/tweets`), "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await json(res);
      if (!res.ok) return fail(`X: ${data?.detail ?? data?.title ?? res.status}`);
      return { ok: true, externalPostId: String(data.data?.id) };
    } catch (e: any) {
      return fail(e?.message ?? "Network error");
    }
  },
};
