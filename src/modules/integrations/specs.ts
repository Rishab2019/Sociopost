// Per-platform content constraints ("the quality each platform demands").
// Used to adapt/validate a post before it's sent, so we never ship content a
// network will reject. Values reflect each platform's documented limits.

export interface PlatformSpec {
  textMax: number; // max characters
  hashtagMax: number; // recommended/allowed hashtags
  mediaRequired: boolean; // post can't exist without media
  mediaTypes: Array<"image" | "video">;
  maxImages: number; // carousel/album cap (0 = none)
  videoMaxSec: number; // 0 = no video
  imageAspect?: [number, number][]; // allowed aspect ratios (w:h), advisory
  notes?: string;
}

export const SPECS: Record<string, PlatformSpec> = {
  ig: { textMax: 2200, hashtagMax: 30, mediaRequired: true, mediaTypes: ["image", "video"], maxImages: 10, videoMaxSec: 90, imageAspect: [[1, 1], [4, 5], [16, 9]], notes: "Feed needs media; Reels ≤90s." },
  fb: { textMax: 63206, hashtagMax: 30, mediaRequired: false, mediaTypes: ["image", "video"], maxImages: 10, videoMaxSec: 7200 },
  li: { textMax: 3000, hashtagMax: 10, mediaRequired: false, mediaTypes: ["image", "video"], maxImages: 9, videoMaxSec: 600 },
  tw: { textMax: 280, hashtagMax: 5, mediaRequired: false, mediaTypes: ["image", "video"], maxImages: 4, videoMaxSec: 140, notes: "280 chars (longer needs premium)." },
  tk: { textMax: 2200, hashtagMax: 10, mediaRequired: true, mediaTypes: ["video"], maxImages: 0, videoMaxSec: 600, notes: "Video only." },
  yt: { textMax: 5000, hashtagMax: 15, mediaRequired: true, mediaTypes: ["video"], maxImages: 0, videoMaxSec: 43200, notes: "Video only; Shorts ≤60s." },
  pi: { textMax: 500, hashtagMax: 20, mediaRequired: true, mediaTypes: ["image", "video"], maxImages: 1, videoMaxSec: 900, imageAspect: [[2, 3], [1, 1]], notes: "Pins need an image; 2:3 preferred." },
  th: { textMax: 500, hashtagMax: 1, mediaRequired: false, mediaTypes: ["image", "video"], maxImages: 10, videoMaxSec: 300 },
  rd: { textMax: 40000, hashtagMax: 0, mediaRequired: false, mediaTypes: ["image"], maxImages: 1, videoMaxSec: 900, notes: "Title drives the post; hashtags unused." },
  tg: { textMax: 4096, hashtagMax: 0, mediaRequired: false, mediaTypes: ["image", "video"], maxImages: 10, videoMaxSec: 0 },
  bs: { textMax: 300, hashtagMax: 0, mediaRequired: false, mediaTypes: ["image"], maxImages: 4, videoMaxSec: 0, notes: "300 graphemes; images under 1 MB." },
  px: { textMax: 500, hashtagMax: 30, mediaRequired: true, mediaTypes: ["image", "video"], maxImages: 4, videoMaxSec: 0, notes: "Needs a photo or video; most servers allow 4 per post." },
  lm: { textMax: 10000, hashtagMax: 0, mediaRequired: false, mediaTypes: ["image"], maxImages: 1, videoMaxSec: 0, notes: "First line is the title (200 characters)." },
  ns: { textMax: 10000, hashtagMax: 10, mediaRequired: false, mediaTypes: [], maxImages: 0, videoMaxSec: 0, notes: "Text notes; photos aren't attached." },
  ms: { textMax: 500, hashtagMax: 10, mediaRequired: false, mediaTypes: ["image", "video"], maxImages: 4, videoMaxSec: 0, notes: "Instance default 500." },
  tu: { textMax: 4096, hashtagMax: 30, mediaRequired: false, mediaTypes: ["image", "video"], maxImages: 10, videoMaxSec: 600 },
  sn: { textMax: 250, hashtagMax: 0, mediaRequired: true, mediaTypes: ["image", "video"], maxImages: 1, videoMaxSec: 60, notes: "No public posting API — prepared for manual posting." },
  dc: { textMax: 2000, hashtagMax: 0, mediaRequired: false, mediaTypes: ["image", "video"], maxImages: 10, videoMaxSec: 0 },
  vk: { textMax: 16000, hashtagMax: 10, mediaRequired: false, mediaTypes: ["image", "video"], maxImages: 10, videoMaxSec: 0 },
  ln: { textMax: 5000, hashtagMax: 0, mediaRequired: false, mediaTypes: [], maxImages: 0, videoMaxSec: 0, notes: "Text broadcast to followers." },
  md: { textMax: 100000, hashtagMax: 5, mediaRequired: false, mediaTypes: ["image"], maxImages: 10, videoMaxSec: 0 },
  wp: { textMax: 1000000, hashtagMax: 0, mediaRequired: false, mediaTypes: ["image", "video"], maxImages: 50, videoMaxSec: 0 },
};

export function specFor(key: string): PlatformSpec | undefined {
  return SPECS[key];
}
