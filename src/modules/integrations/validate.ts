import { specFor } from "./specs";

export interface ValidationResult {
  ok: boolean; // false => a hard requirement is unmet; don't publish
  adaptedText: string; // text adjusted to fit the platform (e.g. truncated)
  warnings: string[]; // auto-fixes applied (truncation, hashtag trim)
  errors: string[]; // blocking problems (missing required media, etc.)
}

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
  const warnings: string[] = [];
  const errors: string[] = [];
  let adaptedText = input.text ?? "";

  if (!spec) {
    // Unknown platform — pass through unchanged (assisted flow handles it).
    return { ok: true, adaptedText, warnings, errors };
  }

  if (adaptedText.length > spec.textMax) {
    adaptedText = smartTruncate(adaptedText, spec.textMax);
    warnings.push(`Text trimmed to ${spec.textMax} characters for ${platformKey}.`);
  }

  if (spec.hashtagMax >= 0) {
    const n = countHashtags(adaptedText);
    if (spec.hashtagMax === 0 && n > 0) warnings.push(`${platformKey} ignores hashtags; they'll read as plain text.`);
    else if (spec.hashtagMax > 0 && n > spec.hashtagMax) warnings.push(`${n} hashtags exceeds ${platformKey}'s ${spec.hashtagMax} — consider trimming.`);
  }

  const mediaCount = input.mediaCount ?? 0;
  if (spec.mediaRequired && mediaCount === 0) {
    errors.push(`${platformKey} requires ${spec.mediaTypes.join(" or ")} — add media to publish.`);
  }
  if (mediaCount > 0 && spec.mediaTypes.length === 0) {
    warnings.push(`${platformKey} posts text only; the media won't be attached there.`);
  }
  if (input.hasVideo && spec.mediaTypes.length > 0 && !spec.mediaTypes.includes("video")) {
    // Images alongside still post; a video-only post has nothing this network accepts.
    if (input.hasImage) warnings.push(`${platformKey} doesn't accept video; only the images will be posted.`);
    else errors.push(`${platformKey} doesn't accept video.`);
  }
  if (spec.maxImages > 0 && mediaCount > spec.maxImages) {
    warnings.push(`${platformKey} allows up to ${spec.maxImages} items; extras will be dropped.`);
  }

  return { ok: errors.length === 0, adaptedText, warnings, errors };
}
