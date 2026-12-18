import { download, fail, json, mediaOf, needsAction } from "./media";
import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// TikTok Content Posting API (direct post, FILE_UPLOAD — no domain verification needed).
// accessToken = token with video.publish. Requires a video — text-only isn't a TikTok post.
// Until TikTok audits the app, it only allows private (SELF_ONLY) posts; we use the
// most public privacy level the creator's account currently allows.
const API = "https://open.tiktokapis.com/v2/post/publish";
const SINGLE_CHUNK_MAX = 64 * 1024 * 1024;
const CHUNK = 10 * 1024 * 1024;

export function chunkPlan(size: number): { chunkSize: number; count: number } {
  if (size <= SINGLE_CHUNK_MAX) return { chunkSize: size, count: 1 };
  return { chunkSize: CHUNK, count: Math.floor(size / CHUNK) }; // last chunk takes the remainder
}

export const TikTokAdapter: PlatformAdapter = {
  key: "tk",
  async publish(input: PublishInput): Promise<PublishResult> {
    const { accessToken, text } = input;
    const video = mediaOf(input).find((m) => m.kind === "video");
    if (!video) return needsAction("TikTok needs a video. Add one, then publish.");
    const headers = { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json; charset=UTF-8" };
    try {
      const ci = await fetch(`${API}/creator_info/query/`, { method: "POST", headers });
      const info = await json(ci);
      if (!ci.ok || info?.error?.code !== "ok") return fail(`TikTok: ${info?.error?.message ?? ci.status}`);
      const options: string[] = info.data?.privacy_level_options || [];
      const privacy = options.includes("PUBLIC_TO_EVERYONE") ? "PUBLIC_TO_EVERYONE" : options[0] || "SELF_ONLY";

      const file = await download(video.url, "video");
      const plan = chunkPlan(file.buf.length);
      const init = await fetch(`${API}/video/init/`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          post_info: { title: text.slice(0, 2200), privacy_level: privacy, disable_comment: false, disable_duet: false, disable_stitch: false },
          source_info: { source: "FILE_UPLOAD", video_size: file.buf.length, chunk_size: plan.chunkSize, total_chunk_count: plan.count },
        }),
      });
      const d = await json(init);
      if (!init.ok || d?.error?.code !== "ok") return fail(`TikTok: ${d?.error?.message ?? init.status}`);

      const total = file.buf.length;
      for (let i = 0; i < plan.count; i++) {
        const start = i * plan.chunkSize;
        const end = i === plan.count - 1 ? total - 1 : start + plan.chunkSize - 1;
        const put = await fetch(d.data.upload_url, {
          method: "PUT",
          headers: { "Content-Type": file.type, "Content-Range": `bytes ${start}-${end}/${total}`, "Content-Length": String(end - start + 1) },
          body: file.buf.subarray(start, end + 1),
        });
        if (!put.ok) return fail(`TikTok upload ${put.status}`);
      }
      // Direct post finishes asynchronously; publish_id can be polled for status.
      return { ok: true, externalPostId: String(d.data.publish_id) };
    } catch (e: any) {
      return fail(e?.message ?? "Network error");
    }
  },
};
