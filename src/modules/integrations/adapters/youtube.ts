import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// YouTube (Shorts/video). Upload is a resumable, multi-part streaming flow that must
// stream the video bytes — it can't pull from a URL. This adapter initiates the
// resumable session; the actual byte streaming is handled by the dedicated video
// pipeline (worker), so here we require a video and hand off via ACTION_REQUIRED
// when the pipeline isn't wired, rather than faking a publish.
export const YouTubeAdapter: PlatformAdapter = {
  key: "yt",
  async publish({ accessToken, text, mediaUrls }: PublishInput): Promise<PublishResult> {
    if (!mediaUrls?.length) return { ok: false, actionRequired: true, message: "YouTube needs a video. Add one, then publish." };
    try {
      // Initiate a resumable upload session (metadata only). Byte streaming is done
      // by the video pipeline using the returned upload URL.
      const res = await fetch(
        "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
        {
          method: "POST",
          headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json", "X-Upload-Content-Type": "video/*" },
          body: JSON.stringify({ snippet: { title: text.slice(0, 100), description: text }, status: { privacyStatus: "public" } }),
        },
      );
      if (res.status !== 200 && res.status !== 201) return { ok: false, actionRequired: false, message: `YouTube init ${res.status}: ${await res.text()}` };
      const uploadUrl = res.headers.get("location");
      // Hand the session to the pipeline; until it streams the file, this isn't published.
      return { ok: false, actionRequired: true, message: `Resumable upload session opened. The video pipeline must stream the file to complete the upload. (${uploadUrl ? "session ready" : "no session URL"})` };
    } catch (e: any) {
      return { ok: false, actionRequired: false, message: e?.message ?? "Network error" };
    }
  },
};
