import { fail, json, mediaOf } from "./media";
import { PlatformAdapter, PublishInput, PublishResult } from "./types";
import { META_GRAPH, META_GRAPH_VIDEO } from "../../../lib/networkHosts";

// Facebook Page posts. accessToken = Page access token, externalAccountId = Page id.
// Text -> /feed. One photo -> /photos. Several photos -> unpublished photos attached
// to one /feed post. A video -> /videos (Facebook fetches it from the URL).
const GRAPH = META_GRAPH;
const GRAPH_VIDEO = META_GRAPH_VIDEO;

async function post(url: string, fields: Record<string, string>): Promise<{ ok: boolean; data: any }> {
  const res = await fetch(url, { method: "POST", body: new URLSearchParams(fields) });
  const data = await json(res);
  return { ok: res.ok && !data?.error, data };
}

export const FacebookAdapter: PlatformAdapter = {
  key: "fb",
  async publish(input: PublishInput): Promise<PublishResult> {
    const { accessToken, text, externalAccountId: page } = input;
    if (!page) return fail("Missing Facebook Page id");
    const media = mediaOf(input);
    const err = (d: any, step: string) => fail(`Facebook ${step}: ${d?.error?.message ?? "request failed"}`);
    try {
      const video = media.find((m) => m.kind === "video");
      if (video) {
        const r = await post(`${GRAPH_VIDEO}/${page}/videos`, { file_url: video.url, description: text, access_token: accessToken });
        if (!r.ok) return err(r.data, "video");
        return { ok: true, externalPostId: String(r.data.id) };
      }
      const images = media.filter((m) => m.kind === "image").slice(0, 10);
      if (images.length === 1) {
        const r = await post(`${GRAPH}/${page}/photos`, { url: images[0].url, caption: text, access_token: accessToken });
        if (!r.ok) return err(r.data, "photo");
        return { ok: true, externalPostId: String(r.data.post_id ?? r.data.id) };
      }
      const fields: Record<string, string> = { message: text, access_token: accessToken };
      for (let i = 0; i < images.length; i++) {
        const r = await post(`${GRAPH}/${page}/photos`, { url: images[i].url, published: "false", access_token: accessToken });
        if (!r.ok) return err(r.data, "photo");
        fields[`attached_media[${i}]`] = JSON.stringify({ media_fbid: r.data.id });
      }
      const r = await post(`${GRAPH}/${page}/feed`, fields);
      if (!r.ok) return err(r.data, "post");
      return { ok: true, externalPostId: String(r.data.id) };
    } catch (e: any) {
      return fail(e?.message ?? "Network error");
    }
  },
};
