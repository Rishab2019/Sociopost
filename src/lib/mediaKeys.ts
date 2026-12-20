import { AppError } from "../middleware/error";
import { assertPublicDestination, SafeFetchError, type HostResolver } from "./safeFetch";

// Every uploaded file lives under "<workspaceId>/..." in the bucket. These checks
// keep one workspace from naming another workspace's files (to read, post or
// delete them) and keep uploads to ordinary image and video types.

export const ALLOWED_UPLOAD_TYPES: Record<"image" | "video", string[]> = {
  // No SVG: an SVG can carry script.
  image: ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif", "image/heic", "image/heif"],
  video: ["video/mp4", "video/quicktime", "video/webm", "video/x-m4v"],
};

export function allowedUploadType(kind: "image" | "video", contentType: string): boolean {
  const ct = String(contentType || "").split(";")[0].trim().toLowerCase();
  return ALLOWED_UPLOAD_TYPES[kind].includes(ct);
}

/** A file name safe to put in a storage key: no folders, quotes or odd characters. */
export function safeFilename(name: string): string {
  const base = String(name || "").split(/[\\/]/).pop() || "";
  const clean = base.replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^[.-]+/, "").replace(/-{2,}/g, "-").slice(-80);
  return clean || "file";
}

/** True when a storage key belongs to this workspace. */
export function ownsKey(key: string, workspaceId: string): boolean {
  if (typeof key !== "string" || !workspaceId || key.length > 300) return false;
  if (key.includes("..") || key.includes("\\") || /[\u0000-\u001f]/.test(key)) return false;
  return key.startsWith(`${workspaceId}/`) && key.length > workspaceId.length + 1;
}

export const isExternalUrl = (k: string) => /^https?:\/\//i.test(k);

/**
 * Checks the media a post names: our own files must be this workspace's, and a
 * link to a file elsewhere must point at the public internet (the server fetches
 * it when it publishes).
 */
export async function checkMediaKeys(keys: unknown, workspaceId: string, opts: { resolve?: HostResolver } = {}): Promise<void> {
  if (keys == null) return;
  if (!Array.isArray(keys)) throw new AppError(400, "Media must be a list.");
  if (keys.length > 20) throw new AppError(400, "That's too many files for one post.");
  for (const k of keys) {
    if (typeof k !== "string") throw new AppError(400, "That file isn't valid.");
    if (isExternalUrl(k)) {
      try {
        await assertPublicDestination(k, { resolve: opts.resolve });
      } catch (e) {
        throw new AppError(400, e instanceof SafeFetchError ? `A media link can't be used: ${e.message}` : "A media link can't be used.");
      }
    } else if (!ownsKey(k, workspaceId)) {
      throw new AppError(400, "One of the files isn't in this workspace. Upload it again.");
    }
  }
}
