import { DeleteObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { logger } from "./logger";

// S3-compatible object storage (works with Cloudflare R2 — zero egress).
// If credentials are absent, methods no-op so the app still runs in dev.
const endpoint = process.env.S3_ENDPOINT || "";
const bucket = process.env.S3_BUCKET || "sociopost-media";
const hasCreds = Boolean(endpoint && process.env.S3_ACCESS_KEY && process.env.S3_SECRET_KEY);

const client = hasCreds
  ? new S3Client({
      endpoint,
      region: process.env.S3_REGION || "auto",
      credentials: { accessKeyId: process.env.S3_ACCESS_KEY!, secretAccessKey: process.env.S3_SECRET_KEY! },
      forcePathStyle: true,
    })
  : null;

export const storageEnabled = hasCreds;

/** Presigned PUT URL so the browser uploads straight to the bucket (not through the API). */
export async function presignUpload(key: string, contentType: string, expiresSec = 900): Promise<string | null> {
  if (!client) {
    logger.warn("S3 not configured — presignUpload is a no-op");
    return null;
  }
  return getSignedUrl(client, new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: contentType }), { expiresIn: expiresSec });
}

/** Presigned GET URL for a network to fetch media, or for the library to display it. */
export async function presignDownload(key: string, expiresSec = 3600): Promise<string | null> {
  if (!client) return null;
  const { GetObjectCommand } = await import("@aws-sdk/client-s3");
  return getSignedUrl(client, new GetObjectCommand({ Bucket: bucket, Key: key }), { expiresIn: expiresSec });
}

export async function deleteObject(key: string): Promise<void> {
  if (!client) return;
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}

/** The stored size and type of an object, or null if it isn't there (or storage is off). */
export async function headObject(key: string): Promise<{ bytes: number; contentType: string } | null> {
  if (!client) return null;
  try {
    const r = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
    return { bytes: Number(r.ContentLength ?? 0), contentType: String(r.ContentType || "") };
  } catch {
    return null;
  }
}
