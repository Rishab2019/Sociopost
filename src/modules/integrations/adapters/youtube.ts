import { publicFetch } from "../../../lib/safeFetch";
import { mediaOf } from "./media";
import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// YouTube (Shorts/video). Resumable upload: (1) open a session with metadata,
// (2) stream the video bytes to the returned session URL. We pull the file from
// its presigned URL and pipe it straight into the session PUT, so nothing is
// faked — a publish only succeeds when YouTube returns a video id.
export const YouTubeAdapter: PlatformAdapter = {
  key: "yt",
  async publish(input: PublishInput): Promise<PublishResult> {
    const { accessToken, text } = input;
    const videoUrl = mediaOf(input).find((m) => m.kind === "video")?.url;
    if (!videoUrl) return { ok: false, actionRequired: true, message: "YouTube needs a video. Add one, then publish." };
    try {
      // 1) Fetch the source video (presigned URL) so we can stream it.
      const src = await publicFetch(videoUrl);
      if (!src.ok || !src.body) return { ok: false, actionRequired: false, message: `Could not read video (${src.status})` };
      const contentType = src.headers.get("content-type") || "video/*";
      const contentLength = src.headers.get("content-length") || undefined;

      // 2) Open the resumable session (metadata only).
      const init = await fetch(
        "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
            "X-Upload-Content-Type": contentType,
            ...(contentLength ? { "X-Upload-Content-Length": contentLength } : {}),
          },
          body: JSON.stringify({ snippet: { title: ((text || "").split("\n")[0] || "Untitled").replace(/[<>]/g, "").slice(0, 100), description: text.replace(/[<>]/g, "").slice(0, 5000) }, status: { privacyStatus: "public", selfDeclaredMadeForKids: false } }),
        },
      );
      if (init.status !== 200 && init.status !== 201) return { ok: false, actionRequired: false, message: `YouTube init ${init.status}: ${(await init.text()).slice(0, 300)}` };
      const uploadUrl = init.headers.get("location");
      if (!uploadUrl) return { ok: false, actionRequired: false, message: "YouTube did not return an upload session URL" };

      // 3) Stream the bytes into the session. duplex:"half" lets us pipe the
      //    fetch body through without buffering the whole file in memory.
      const put = await fetch(uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": contentType, ...(contentLength ? { "Content-Length": contentLength } : {}) },
        body: src.body as any,
        duplex: "half",
      } as any);
      const data: any = await put.json().catch(() => ({}));
      if (!put.ok) return { ok: false, actionRequired: false, message: `YouTube upload ${put.status}: ${JSON.stringify(data).slice(0, 300)}` };
      if (!data.id) return { ok: false, actionRequired: false, message: "YouTube upload returned no video id" };
      return { ok: true, externalPostId: String(data.id) };
    } catch (e: any) {
      return { ok: false, actionRequired: false, message: e?.message ?? "Network error" };
    }
  },
};
