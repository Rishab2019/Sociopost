import { fail, json, mediaOf, needsAction, sleep } from "./media";
import { MediaItem, PlatformAdapter, PublishInput, PublishResult } from "./types";
import { META_GRAPH } from "../../../lib/networkHosts";

// Instagram Content Publishing (professional accounts, via a Facebook Page token).
// accessToken = Page token with instagram_content_publish, externalAccountId = IG user id.
// One image -> image post. One video -> Reel. 2-10 items -> carousel.
// Instagram fetches every file from its URL, then we wait for processing and publish.
const GRAPH = META_GRAPH;

async function call(method: "GET" | "POST", path: string, fields: Record<string, string>): Promise<{ ok: boolean; data: any }> {
  const qs = new URLSearchParams(fields);
  const res = method === "GET" ? await fetch(`${GRAPH}/${path}?${qs}`) : await fetch(`${GRAPH}/${path}`, { method, body: qs });
  const data = await json(res);
  return { ok: res.ok && !data?.error, data };
}

/** Wait until a container finishes processing (videos take a while). */
async function waitReady(id: string, token: string, maxMs = 5 * 60_000): Promise<string | null> {
  const start = Date.now();
  let wait = 2000;
  while (Date.now() - start < maxMs) {
    const r = await call("GET", id, { fields: "status_code,status", access_token: token });
    const code = r.data?.status_code;
    if (code === "FINISHED") return null;
    if (code === "ERROR" || code === "EXPIRED") return r.data?.status || code;
    await sleep(wait);
    wait = Math.min(wait * 1.5, 10_000);
  }
  return "media is still processing — try again in a few minutes";
}

function itemFields(m: MediaItem, carousel: boolean): Record<string, string> {
  if (m.kind === "video") return { media_type: carousel ? "VIDEO" : "REELS", video_url: m.url, ...(carousel ? {} : { share_to_feed: "true" }) };
  return { image_url: m.url };
}

export const InstagramAdapter: PlatformAdapter = {
  key: "ig",
  async publish(input: PublishInput): Promise<PublishResult> {
    const { accessToken: token, text, externalAccountId: igId } = input;
    if (!igId) return fail("Missing Instagram user id");
    const media = mediaOf(input).slice(0, 10);
    if (!media.length) return needsAction("Instagram requires an image or video. Add media, then publish.");
    try {
      let creationId: string;
      if (media.length === 1) {
        const r = await call("POST", `${igId}/media`, { ...itemFields(media[0], false), caption: text, access_token: token });
        if (!r.ok) return fail(`Instagram container: ${r.data?.error?.message ?? "failed"}`);
        creationId = r.data.id;
      } else {
        const children: string[] = [];
        for (const m of media) {
          const r = await call("POST", `${igId}/media`, { ...itemFields(m, true), is_carousel_item: "true", access_token: token });
          if (!r.ok) return fail(`Instagram carousel item: ${r.data?.error?.message ?? "failed"}`);
          children.push(r.data.id);
        }
        for (const c of children) {
          const problem = await waitReady(c, token);
          if (problem) return fail(`Instagram media: ${problem}`);
        }
        const r = await call("POST", `${igId}/media`, { media_type: "CAROUSEL", children: children.join(","), caption: text, access_token: token });
        if (!r.ok) return fail(`Instagram carousel: ${r.data?.error?.message ?? "failed"}`);
        creationId = r.data.id;
      }
      const problem = await waitReady(creationId, token);
      if (problem) return fail(`Instagram media: ${problem}`);

      const pub = await call("POST", `${igId}/media_publish`, { creation_id: creationId, access_token: token });
      if (!pub.ok) return fail(`Instagram publish: ${pub.data?.error?.message ?? "failed"}`);
      return { ok: true, externalPostId: String(pub.data.id) };
    } catch (e: any) {
      return fail(e?.message ?? "Network error");
    }
  },
};
