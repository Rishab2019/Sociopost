import { publicFetch } from "../../../lib/safeFetch";
import { download, fail, json, mediaOf } from "./media";
import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// Lemmy: Reddit-style communities on the fediverse.
// accessToken = the session token from logging in once (the password is not kept),
// externalAccountId = the community's id on the customer's instance,
// meta.instance = their instance domain. The first line becomes the post title
// (Lemmy allows 200 characters); the rest is the body. One image can be attached.
const TITLE_MAX = 200;

export function splitTitle(text: string): { title: string; body: string } {
  const t = text.trim();
  const nl = t.indexOf("\n");
  let title = (nl >= 0 ? t.slice(0, nl) : t).trim();
  let body = nl >= 0 ? t.slice(nl + 1).trim() : "";
  if (title.length > TITLE_MAX) {
    const cut = title.lastIndexOf(" ", TITLE_MAX - 1);
    const at = cut > TITLE_MAX * 0.6 ? cut : TITLE_MAX - 1;
    body = t; // keep the whole text in the body when the title is shortened
    title = title.slice(0, at).trimEnd() + "…";
  }
  return { title: title || "Post", body };
}

export const LemmyAdapter: PlatformAdapter = {
  key: "lm",
  async publish(input: PublishInput): Promise<PublishResult> {
    const instance = String(input.meta?.instance || "").replace(/^https?:\/\//, "").replace(/\/$/, "");
    const communityId = Number(input.externalAccountId);
    if (!instance || !communityId) return fail("Lemmy community is missing. Reconnect Lemmy.");
    const auth = { Authorization: `Bearer ${input.accessToken}` };
    const { title, body } = splitTitle(input.text);
    try {
      let url: string | undefined;
      const image = mediaOf(input).find((m) => m.kind === "image");
      if (image) {
        const file = await download(image.url, "image");
        const fd = new FormData();
        fd.append("images[]", new Blob([file.buf], { type: file.type }), file.filename);
        const up = await publicFetch(`https://${instance}/pictrs/image`, { method: "POST", headers: auth, body: fd });
        const d = await json(up);
        const name = d?.files?.[0]?.file;
        if (!up.ok || !name) return fail(`Lemmy image upload ${up.status}: ${d?.msg ?? d?.error ?? ""}`);
        url = `https://${instance}/pictrs/image/${name}`;
      }
      const res = await publicFetch(`https://${instance}/api/v3/post`, {
        method: "POST",
        headers: { ...auth, "Content-Type": "application/json" },
        body: JSON.stringify({ name: title, community_id: communityId, ...(body ? { body } : {}), ...(url ? { url } : {}) }),
      });
      const data = await json(res);
      const post = data?.post_view?.post;
      if (!res.ok || !post?.id) {
        const reason = data?.error || res.status;
        if (reason === "not_logged_in" || res.status === 401) return fail("Lemmy sign-in expired. Reconnect Lemmy.");
        return fail(`Lemmy: ${reason}`);
      }
      return { ok: true, externalPostId: String(post.ap_id || post.id) };
    } catch (e: any) {
      return fail(e?.message ?? "Network error");
    }
  },
};
