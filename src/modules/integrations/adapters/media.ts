import { publicFetch } from "../../../lib/safeFetch";
import { MediaItem, PublishInput, PublishResult } from "./types";

const VIDEO_EXT = /\.(mp4|mov|m4v|webm|avi|mkv)(\?|#|$)/i;

/** Guess a file's kind from its URL when nothing better is known. */
export function kindFromUrl(url: string): "image" | "video" {
  try {
    return VIDEO_EXT.test(new URL(url).pathname) ? "video" : "image";
  } catch {
    return VIDEO_EXT.test(url) ? "video" : "image";
  }
}

/** The media list for an input: `media` when given, else derived from `mediaUrls`. */
export function mediaOf(input: PublishInput): MediaItem[] {
  if (input.media?.length) return input.media;
  return (input.mediaUrls || []).map((url) => ({ url, kind: kindFromUrl(url) }));
}

export interface Downloaded {
  buf: Buffer;
  type: string;
  filename: string;
}

/** Fetch a media file into memory (we re-upload to networks that won't fetch URLs). */
export async function download(url: string, kind?: "image" | "video"): Promise<Downloaded> {
  // The link may be one the customer typed, so only public addresses are read.
  const res = await publicFetch(url);
  if (!res.ok) throw new Error(`could not read media (${res.status})`);
  const buf = Buffer.from(await res.arrayBuffer());
  let type = res.headers.get("content-type") || "";
  if (!type || type === "application/octet-stream" || type === "binary/octet-stream") {
    type = (kind ?? kindFromUrl(url)) === "video" ? "video/mp4" : "image/jpeg";
  }
  const ext = type.split("/")[1]?.split(";")[0]?.replace("jpeg", "jpg").replace("quicktime", "mov") || "bin";
  return { buf, type, filename: `media.${ext}` };
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function fail(message: string): PublishResult {
  return { ok: false, actionRequired: false, message };
}

export function needsAction(message: string): PublishResult {
  return { ok: false, actionRequired: true, message };
}

/** Parse JSON without throwing; returns {} for an empty or non-JSON body. */
export async function json(res: Response): Promise<any> {
  const text = await res.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return { raw: text.slice(0, 300) };
  }
}
