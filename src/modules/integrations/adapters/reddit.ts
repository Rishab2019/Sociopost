import { download, fail, json, mediaOf } from "./media";
import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// Reddit. accessToken = OAuth token (submit scope), externalAccountId = subreddit
// name without "r/" (a profile is "u_<username>"). Title = first line of the post.
// Text post, or an image post (the image is uploaded to Reddit's media store first).
const UA = "web:sociopost:1.0 (by SocioPost)";

async function uploadImage(token: string, url: string): Promise<string> {
  const file = await download(url, "image");
  const lease = await fetch("https://oauth.reddit.com/api/media/asset.json", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ filepath: file.filename, mimetype: file.type }),
  });
  const d = await json(lease);
  if (!lease.ok || !d?.args?.action) throw new Error(`media lease ${lease.status}`);
  const action = d.args.action.startsWith("//") ? `https:${d.args.action}` : d.args.action;
  const fd = new FormData();
  let key = "";
  for (const f of d.args.fields as { name: string; value: string }[]) {
    fd.append(f.name, f.value);
    if (f.name === "key") key = f.value;
  }
  fd.append("file", new Blob([file.buf], { type: file.type }), file.filename);
  const up = await fetch(action, { method: "POST", body: fd });
  if (!up.ok) throw new Error(`media upload ${up.status}`);
  return `${action}/${key}`;
}

export const RedditAdapter: PlatformAdapter = {
  key: "rd",
  async publish(input: PublishInput): Promise<PublishResult> {
    const { accessToken, text, externalAccountId: sr } = input;
    if (!sr) return fail("Missing subreddit");
    const lines = text.split("\n");
    const title = (lines[0] || text).slice(0, 300);
    const body = lines.slice(1).join("\n").trim() || text;
    const image = mediaOf(input).find((m) => m.kind === "image");
    try {
      const fields: Record<string, string> = image
        ? { sr, kind: "image", title, url: await uploadImage(accessToken, image.url), api_type: "json", resubmit: "true" }
        : { sr, kind: "self", title, text: body, api_type: "json", resubmit: "true" };
      const res = await fetch("https://oauth.reddit.com/api/submit", {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/x-www-form-urlencoded", "User-Agent": UA },
        body: new URLSearchParams(fields),
      });
      const data = await json(res);
      if (!res.ok || data?.json?.errors?.length) return fail(`Reddit: ${JSON.stringify(data?.json?.errors ?? res.status)}`);
      return { ok: true, externalPostId: data?.json?.data?.name ?? data?.json?.data?.id ?? `rd-${Date.now()}` };
    } catch (e: any) {
      return fail(`Reddit: ${e?.message ?? "Network error"}`);
    }
  },
};
