import { fail, json, mediaOf, sleep } from "./media";
import { MediaItem, PlatformAdapter, PublishInput, PublishResult } from "./types";
import { THREADS_GRAPH } from "../../../lib/networkHosts";

// Threads: create a container, wait until it's processed, then publish.
// accessToken = Threads long-lived token, externalAccountId = Threads user id.
// Text, one image or video, or a carousel of 2-10 items.
const BASE = THREADS_GRAPH;

async function call(method: "GET" | "POST", path: string, fields: Record<string, string>) {
  const qs = new URLSearchParams(fields);
  const res = method === "GET" ? await fetch(`${BASE}/${path}?${qs}`) : await fetch(`${BASE}/${path}`, { method, body: qs });
  const data = await json(res);
  return { ok: res.ok && !data?.error, data };
}

async function waitReady(id: string, token: string, maxMs = 5 * 60_000): Promise<string | null> {
  const start = Date.now();
  let wait = 2000;
  while (Date.now() - start < maxMs) {
    const r = await call("GET", id, { fields: "status,error_message", access_token: token });
    const s = r.data?.status;
    if (s === "FINISHED" || s === "PUBLISHED") return null;
    if (s === "ERROR" || s === "EXPIRED") return r.data?.error_message || s;
    await sleep(wait);
    wait = Math.min(wait * 1.5, 10_000);
  }
  return "media is still processing — try again in a few minutes";
}

function mediaFields(m: MediaItem): Record<string, string> {
  return m.kind === "video" ? { media_type: "VIDEO", video_url: m.url } : { media_type: "IMAGE", image_url: m.url };
}

export const ThreadsAdapter: PlatformAdapter = {
  key: "th",
  async publish(input: PublishInput): Promise<PublishResult> {
    const { accessToken: token, text, externalAccountId: uid } = input;
    if (!uid) return fail("Missing Threads user id");
    const media = mediaOf(input).slice(0, 10);
    try {
      let creationId: string;
      if (media.length <= 1) {
        const fields = media.length ? mediaFields(media[0]) : { media_type: "TEXT" };
        const r = await call("POST", `${uid}/threads`, { ...fields, text, access_token: token });
        if (!r.ok) return fail(`Threads container: ${r.data?.error?.message ?? "failed"}`);
        creationId = r.data.id;
      } else {
        const children: string[] = [];
        for (const m of media) {
          const r = await call("POST", `${uid}/threads`, { ...mediaFields(m), is_carousel_item: "true", access_token: token });
          if (!r.ok) return fail(`Threads carousel item: ${r.data?.error?.message ?? "failed"}`);
          children.push(r.data.id);
        }
        for (const c of children) {
          const problem = await waitReady(c, token);
          if (problem) return fail(`Threads media: ${problem}`);
        }
        const r = await call("POST", `${uid}/threads`, { media_type: "CAROUSEL", children: children.join(","), text, access_token: token });
        if (!r.ok) return fail(`Threads carousel: ${r.data?.error?.message ?? "failed"}`);
        creationId = r.data.id;
      }
      if (media.length) {
        const problem = await waitReady(creationId, token);
        if (problem) return fail(`Threads media: ${problem}`);
      }
      const pub = await call("POST", `${uid}/threads_publish`, { creation_id: creationId, access_token: token });
      if (!pub.ok) return fail(`Threads publish: ${pub.data?.error?.message ?? "failed"}`);
      return { ok: true, externalPostId: String(pub.data.id) };
    } catch (e: any) {
      return fail(e?.message ?? "Network error");
    }
  },
};
