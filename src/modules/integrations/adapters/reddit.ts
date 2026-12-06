import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// Reddit. accessToken = OAuth token (submit scope), externalAccountId = subreddit (no r/).
// Posts a self (text) post, or a link post when a media URL is supplied.
export const RedditAdapter: PlatformAdapter = {
  key: "rd",
  async publish({ accessToken, text, externalAccountId, mediaUrls }: PublishInput): Promise<PublishResult> {
    if (!externalAccountId) return { ok: false, actionRequired: false, message: "Missing subreddit" };
    const title = (text.split("\n")[0] || text).slice(0, 300);
    const body = new URLSearchParams(
      mediaUrls?.length
        ? { sr: externalAccountId, kind: "link", title, url: mediaUrls[0] }
        : { sr: externalAccountId, kind: "self", title, text },
    );
    try {
      const res = await fetch("https://oauth.reddit.com/api/submit", {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/x-www-form-urlencoded", "User-Agent": "SocioPost/1.0" },
        body,
      });
      const data: any = await res.json();
      if (!res.ok || data?.json?.errors?.length) return { ok: false, actionRequired: false, message: `Reddit: ${JSON.stringify(data?.json?.errors ?? res.status)}` };
      return { ok: true, externalPostId: data?.json?.data?.id ?? `rd-${Date.now()}` };
    } catch (e: any) {
      return { ok: false, actionRequired: false, message: e?.message ?? "Network error" };
    }
  },
};
