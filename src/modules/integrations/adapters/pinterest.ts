import { download, fail, json, mediaOf, needsAction, sleep } from "./media";
import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// Pinterest Pins. accessToken = user token, externalAccountId = board id.
// Image pins: Pinterest fetches the image URL (up to 5 images become a carousel).
// Video pins: register an upload, send the file, wait for processing, then pin it.
const API = "https://api.pinterest.com/v5";

function titleFrom(text: string): string {
  return (text.split("\n")[0] || "").slice(0, 100);
}

async function uploadVideo(token: string, url: string): Promise<string> {
  const reg = await fetch(`${API}/media`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ media_type: "video" }),
  });
  const r = await json(reg);
  if (!reg.ok) throw new Error(`register ${reg.status}: ${r?.message ?? ""}`);
  const file = await download(url, "video");
  const fd = new FormData();
  for (const [k, v] of Object.entries(r.upload_parameters || {})) fd.append(k, String(v));
  fd.append("file", new Blob([file.buf], { type: file.type }), file.filename);
  const up = await fetch(r.upload_url, { method: "POST", body: fd });
  if (!up.ok) throw new Error(`upload ${up.status}`);
  const started = Date.now();
  while (Date.now() - started < 5 * 60_000) {
    const st = await json(await fetch(`${API}/media/${r.media_id}`, { headers: { Authorization: `Bearer ${token}` } }));
    if (st.status === "succeeded") return String(r.media_id);
    if (st.status === "failed") throw new Error("video processing failed");
    await sleep(3000);
  }
  throw new Error("video still processing");
}

export const PinterestAdapter: PlatformAdapter = {
  key: "pi",
  async publish(input: PublishInput): Promise<PublishResult> {
    const { accessToken, text, externalAccountId: board } = input;
    if (!board) return fail("Missing Pinterest board id");
    const media = mediaOf(input);
    if (!media.length) return needsAction("Pinterest pins need an image or video. Add one, then publish.");
    try {
      const video = media.find((m) => m.kind === "video");
      const images = media.filter((m) => m.kind === "image");
      let media_source: any;
      if (video) {
        media_source = { source_type: "video_id", media_id: await uploadVideo(accessToken, video.url), cover_image_key_frame_time: 0 };
      } else if (images.length > 1) {
        media_source = { source_type: "multiple_image_urls", items: images.slice(0, 5).map((m) => ({ url: m.url })) };
      } else {
        media_source = { source_type: "image_url", url: images[0].url };
      }
      const res = await fetch(`${API}/pins`, {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ board_id: board, title: titleFrom(text), description: text.slice(0, 500), media_source }),
      });
      const data = await json(res);
      if (!res.ok) return fail(`Pinterest: ${data?.message ?? res.status}`);
      return { ok: true, externalPostId: String(data.id) };
    } catch (e: any) {
      return fail(`Pinterest: ${e?.message ?? "Network error"}`);
    }
  },
};
