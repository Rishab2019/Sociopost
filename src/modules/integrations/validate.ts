import { specFor } from "./specs";

export interface ValidationResult {
  ok: boolean; // false => a hard requirement is unmet; don't publish
  adaptedText: string; // text adjusted to fit the platform (e.g. truncated)
  warnings: string[]; // auto-fixes applied (truncation, hashtag trim)
  errors: string[]; // blocking problems (missing required media, etc.)
}

// Names people know, for messages (keys like "ig" mean nothing to them).
const NAMES: Record<string, string> = { ig: "Instagram", fb: "Facebook", li: "LinkedIn", tw: "X", pi: "Pinterest", tk: "TikTok", yt: "YouTube", th: "Threads", rd: "Reddit", tg: "Telegram", bs: "Bluesky", ms: "Mastodon", px: "Pixelfed", lm: "Lemmy", ns: "Nostr", tu: "Tumblr", sn: "Snapchat", dc: "Discord", vk: "VK", ln: "LINE", md: "Medium", wp: "WordPress", mk: "Misskey", sl: "Slack", mx: "Matrix", mm: "Mattermost", mt: "Microsoft Teams", gh: "Ghost", dv: "DEV", hn: "Hashnode", wf: "Write.as", bg: "Blogger" };
export const platformName = (key: string) => NAMES[key] ?? key;

const HASHTAG = /(^|\s)(#[\p{L}0-9_]+)/gu;

/** Count hashtags in text. */
function countHashtags(text: string): number {
  return (text.match(HASHTAG) || []).length;
}

/** Truncate on a word boundary to a max length, keeping an ellipsis. */
function smartTruncate(text: string, max: number): string {
  if (text.length <= max) return text;
  const slice = text.slice(0, max - 1);
  const lastSpace = slice.lastIndexOf(" ");
  return (lastSpace > max * 0.6 ? slice.slice(0, lastSpace) : slice).trimEnd() + "…";
}

/**
 * Adapt and validate a post for one platform.
 * - Text over the limit is truncated (a warning, not an error).
 * - Too many hashtags is flagged (advisory).
 * - Media that a platform requires, or media types it doesn't accept, is a hard error.
 */
export function validateForPlatform(
  platformKey: string,
  input: { text: string; mediaCount?: number; hasVideo?: boolean; hasImage?: boolean },
): ValidationResult {
  const spec = specFor(platformKey);
  const name = platformName(platformKey);
  const warnings: string[] = [];
  const errors: string[] = [];
  let adaptedText = input.text ?? "";

  if (!spec) {
    // Unknown platform — pass through unchanged (assisted flow handles it).
    return { ok: true, adaptedText, warnings, errors };
  }

  if (adaptedText.length > spec.textMax) {
    adaptedText = smartTruncate(adaptedText, spec.textMax);
    warnings.push(`Text trimmed to ${spec.textMax} characters for ${name}.`);
  }

  if (spec.hashtagMax >= 0) {
    const n = countHashtags(adaptedText);
    if (spec.hashtagMax === 0 && n > 0) warnings.push(`${name} ignores hashtags; they'll read as plain text.`);
    else if (spec.hashtagMax > 0 && n > spec.hashtagMax) warnings.push(`${n} hashtags exceeds ${name}'s ${spec.hashtagMax} — consider trimming.`);
  }

  const mediaCount = input.mediaCount ?? 0;
  if (!adaptedText.trim() && mediaCount === 0) {
    errors.push("Add some text or media first.");
  }
  if (spec.mediaRequired && mediaCount === 0) {
    const kinds = spec.mediaTypes.join(" or ");
    errors.push(`${name} needs ${/^[aeiou]/i.test(kinds) ? "an" : "a"} ${kinds}. Add one to post there.`);
  }
  if (mediaCount > 0 && spec.mediaTypes.length === 0) {
    warnings.push(`${name} posts text only; the media won't be attached there.`);
  }
  if (input.hasVideo && spec.mediaTypes.length > 0 && !spec.mediaTypes.includes("video")) {
    // Images alongside still post; a video-only post has nothing this network accepts.
    if (input.hasImage) warnings.push(`${name} doesn't accept video; only the images will be posted.`);
    else errors.push(`${name} doesn't accept video.`);
  }
  if (spec.maxImages > 0 && mediaCount > spec.maxImages) {
    warnings.push(`${name} allows up to ${spec.maxImages} items; extras will be dropped.`);
  }

  return { ok: errors.length === 0, adaptedText, warnings, errors };
}
