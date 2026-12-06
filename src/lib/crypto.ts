import crypto from "node:crypto";
import { env } from "../config/env";

// AES-256-GCM encryption for OAuth tokens at rest.
// Key must be 32 bytes (64 hex chars) from TOKEN_ENC_KEY.
const KEY = Buffer.from(env.tokenEncKey, "hex");
if (KEY.length !== 32) {
  // Fail fast — a wrong key silently corrupts every stored token.
  throw new Error("TOKEN_ENC_KEY must be 32 bytes hex-encoded (64 hex chars). Generate with: openssl rand -hex 32");
}

export function encrypt(plain: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", KEY, iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  // Store iv:tag:ciphertext, all hex.
  return [iv.toString("hex"), tag.toString("hex"), enc.toString("hex")].join(":");
}

export function decrypt(payload: string): string {
  const [ivHex, tagHex, dataHex] = payload.split(":");
  if (!ivHex || !tagHex || !dataHex) throw new Error("Malformed ciphertext");
  const decipher = crypto.createDecipheriv("aes-256-gcm", KEY, Buffer.from(ivHex, "hex"));
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  return Buffer.concat([decipher.update(Buffer.from(dataHex, "hex")), decipher.final()]).toString("utf8");
}

export function randomCode(prefix = "AS-SOCIOPOST"): string {
  // Unpredictable, URL-safe-ish uppercase code.
  const raw = crypto.randomBytes(5).toString("hex").toUpperCase();
  return `${prefix}-${raw}`;
}

export function randomToken(): string {
  return crypto.randomBytes(32).toString("hex");
}
