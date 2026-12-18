import { createHmac, randomBytes } from "crypto";

// X with the customer's own developer app: they paste the four values from their
// app's "Keys and tokens" page, and we sign each request with OAuth 1.0a.
// Stored (encrypted) as JSON in the account's accessToken.
export interface XKeys {
  apiKey: string;
  apiSecret: string;
  accessToken: string;
  accessSecret: string;
}

export function parseXKeys(raw: string): XKeys | null {
  if (!raw || raw[0] !== "{") return null;
  try {
    const k = JSON.parse(raw);
    const ok = ["apiKey", "apiSecret", "accessToken", "accessSecret"].every((f) => typeof k[f] === "string" && k[f].trim());
    return ok ? { apiKey: k.apiKey.trim(), apiSecret: k.apiSecret.trim(), accessToken: k.accessToken.trim(), accessSecret: k.accessSecret.trim() } : null;
  } catch {
    return null;
  }
}

// RFC 3986 encoding, as OAuth 1.0a requires.
const enc = (s: string) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);

/**
 * OAuth 1.0a Authorization header. Query parameters in the URL are signed;
 * pass form-encoded body fields in `form`. JSON and multipart bodies aren't signed.
 */
export function oauth1Header(
  method: string,
  url: string,
  k: XKeys,
  form: Record<string, string> = {},
  fixed?: { nonce: string; timestamp: string },
): string {
  const u = new URL(url);
  const oauth: Record<string, string> = {
    oauth_consumer_key: k.apiKey,
    oauth_nonce: fixed?.nonce ?? randomBytes(16).toString("hex"),
    oauth_signature_method: "HMAC-SHA1",
    oauth_timestamp: fixed?.timestamp ?? String(Math.floor(Date.now() / 1000)),
    oauth_token: k.accessToken,
    oauth_version: "1.0",
  };
  const pairs: [string, string][] = [];
  u.searchParams.forEach((v, n) => pairs.push([enc(n), enc(v)]));
  for (const [n, v] of Object.entries(form)) pairs.push([enc(n), enc(v)]);
  for (const [n, v] of Object.entries(oauth)) pairs.push([enc(n), enc(v)]);
  pairs.sort((a, b) => (a[0] === b[0] ? (a[1] < b[1] ? -1 : 1) : a[0] < b[0] ? -1 : 1));
  const params = pairs.map(([n, v]) => `${n}=${v}`).join("&");
  const base = [method.toUpperCase(), enc(`${u.origin}${u.pathname}`), enc(params)].join("&");
  const signature = createHmac("sha1", `${enc(k.apiSecret)}&${enc(k.accessSecret)}`).update(base).digest("base64");
  const all = { ...oauth, oauth_signature: signature };
  return "OAuth " + Object.entries(all).map(([n, v]) => `${enc(n)}="${enc(v)}"`).join(", ");
}

/** Authorization header for an X account: own keys (OAuth 1.0a) or a sign-in token (OAuth 2.0). */
export function xAuth(token: string, method: string, url: string): string {
  const keys = parseXKeys(token);
  return keys ? oauth1Header(method, url, keys) : `Bearer ${token}`;
}
