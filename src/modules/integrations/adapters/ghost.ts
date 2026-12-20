import { createHmac } from "crypto";
import { publicFetch } from "../../../lib/safeFetch";
import { download, fail, json, mediaOf } from "./media";
import { textToHtml, titleAndBody, hashtags } from "./text";
import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// Ghost blogs. accessToken = Admin API key ("id:secret" from Settings >
// Integrations > Add custom integration), externalAccountId = site address.
// First line is the title; the first image becomes the feature image.

const b64url = (b: Buffer | string) => Buffer.from(b).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");

/** A short-lived Admin API token, signed with the key's secret. */
export function ghostToken(adminKey: string, now = Math.floor(Date.now() / 1000)): string | null {
  const [id, secret] = (adminKey || "").trim().split(":");
  if (!id || !secret || !/^[0-9a-f]+$/i.test(secret)) return null;
  const header = b64url(JSON.stringify({ alg: "HS256", typ: "JWT", kid: id }));
  const payload = b64url(JSON.stringify({ iat: now, exp: now + 300, aud: "/admin/" }));
  const sig = b64url(createHmac("sha256", Buffer.from(secret, "hex")).update(`${header}.${payload}`).digest());
  return `${header}.${payload}.${sig}`;
}

export const GhostAdapter: PlatformAdapter = {
  key: "gh",
  async publish(input: PublishInput): Promise<PublishResult> {
    const { accessToken, text, externalAccountId } = input;
    const site = (externalAccountId || "").replace(/\/$/, "");
    if (!site) return fail("Missing Ghost site address");
    const token = ghostToken(accessToken);
    if (!token) return fail("The Ghost Admin API key isn't valid. Connect Ghost again.");
    const auth = { Authorization: `Ghost ${token}`, "Accept-Version": "v5.0" };
    try {
      let feature: string | undefined;
      const img = mediaOf(input).find((m) => m.kind === "image");
      if (img) {
        const f = await download(img.url, "image");
        const fd = new FormData();
        fd.append("file", new Blob([f.buf], { type: f.type }), f.filename);
        fd.append("purpose", "image");
        const up = await publicFetch(`${site}/ghost/api/admin/images/upload/`, { method: "POST", headers: auth, body: fd });
        const u = await json(up);
        feature = u?.images?.[0]?.url;
      }
      const { title, body } = titleAndBody(text, 255);
      const tags = hashtags(text, 10).map((name) => ({ name }));
      const res = await publicFetch(`${site}/ghost/api/admin/posts/?source=html`, {
        method: "POST",
        headers: { ...auth, "Content-Type": "application/json" },
        body: JSON.stringify({ posts: [{ title, html: textToHtml(body), status: "published", ...(feature ? { feature_image: feature } : {}), ...(tags.length ? { tags } : {}) }] }),
      });
      const data = await json(res);
      const post = data?.posts?.[0];
      if (!res.ok || !post?.id) return fail(`Ghost ${res.status}: ${data?.errors?.[0]?.message ?? ""}`);
      return { ok: true, externalPostId: String(post.id) };
    } catch (e: any) {
      return fail(e?.message ?? "Network error");
    }
  },
};
