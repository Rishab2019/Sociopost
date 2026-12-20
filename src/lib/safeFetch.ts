import http from "node:http";
import https from "node:https";
import dns from "node:dns";
import net from "node:net";
import zlib from "node:zlib";
import type { Readable } from "node:stream";

/**
 * Fetches a URL that a user typed, without letting them point the server at
 * anything private. Used by "write a post from a link".
 *
 *  - Only http/https, only ports 80 and 443, no user:password in the URL.
 *  - Every address the host name resolves to must be public. The check runs
 *    inside the socket's own DNS lookup, so the address that is checked is the
 *    address that is connected to (no DNS-rebinding gap between check and use).
 *  - Redirects are followed by hand (max 5) and each hop is checked again.
 *  - One deadline for the whole fetch, a cap on decompressed bytes (so a small
 *    gzip bomb can't fill memory), and an allow-list of content types.
 */

export type SafeFetchReason =
  | "invalid_url"
  | "blocked_address"
  | "not_found_host"
  | "timeout"
  | "too_many_redirects"
  | "http_status"
  | "bad_content_type"
  | "too_large"
  | "network";

export class SafeFetchError extends Error {
  reason: SafeFetchReason;
  status?: number;
  constructor(reason: SafeFetchReason, message: string, status?: number) {
    super(message);
    this.reason = reason;
    this.status = status;
  }
}

export interface SafeFetchOptions {
  /** Content types accepted (prefix match on the media type, e.g. "text/html", "image/"). */
  accept: string[];
  /** Cap on decompressed body bytes. */
  maxBytes: number;
  /** When true, a body over maxBytes is cut at maxBytes (fine for HTML). When false it fails. */
  truncate?: boolean;
  /** Whole-fetch deadline in ms, redirects included. */
  timeoutMs?: number;
  maxRedirects?: number;
  /** Accept header to send. */
  acceptHeader?: string;
  /** Tests only: replace the public-address check (lets tests talk to a local server). */
  addressCheck?: (ip: string) => boolean;
  /** Tests only: allow ports other than 80/443. */
  allowAnyPort?: boolean;
}

export interface SafeFetchResult {
  url: string; // final URL after redirects
  status: number;
  contentType: string; // media type, lower case, no parameters
  charset?: string;
  body: Buffer;
  truncated: boolean;
}

const USER_AGENT = "Mozilla/5.0 (compatible; SocioPostBot/1.0; +https://sociopostai.com)";

// ---------- address checks ----------

const blocked = new net.BlockList();
// IPv4: "this network", private, CGNAT, loopback, link-local (cloud metadata),
// IETF/test/benchmark ranges, 6to4 relay, multicast, reserved, broadcast.
for (const [a, p] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
  ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16],
  ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
] as const) blocked.addSubnet(a, p, "ipv4");
// IPv6: unspecified, loopback, discard, IETF protocol (Teredo etc.), documentation,
// 6to4, unique-local, link-local, old site-local, multicast.
for (const [a, p] of [
  ["::", 128], ["::1", 128], ["100::", 64], ["2001::", 23], ["2001:db8::", 32], ["2002::", 16],
  ["fc00::", 7], ["fe80::", 10], ["fec0::", 10], ["ff00::", 8],
] as const) blocked.addSubnet(a, p, "ipv6");

/** Expands an IPv6 string to 8 numbers, or null if it isn't one. */
function ipv6Groups(ip: string): number[] | null {
  if (!net.isIPv6(ip)) return null;
  let s = ip.toLowerCase().split("%")[0];
  // Trailing dotted IPv4 (e.g. ::ffff:127.0.0.1) -> two hex groups.
  const v4 = s.match(/(\d+\.\d+\.\d+\.\d+)$/);
  if (v4) {
    const o = v4[1].split(".").map(Number);
    s = s.slice(0, -v4[1].length) + ((o[0] << 8) | o[1]).toString(16) + ":" + ((o[2] << 8) | o[3]).toString(16);
  }
  const [head, tail] = s.includes("::") ? s.split("::") : [s, null];
  const h = head ? head.split(":") : [];
  const t = tail ? tail.split(":") : [];
  const fill = tail === null ? [] : new Array(8 - h.length - t.length).fill("0");
  const all = [...h, ...fill, ...t];
  if (all.length !== 8) return null;
  return all.map((g) => parseInt(g || "0", 16));
}

/** The IPv4 address hidden inside an IPv4-mapped/compatible or NAT64 IPv6 address. */
function embeddedIPv4(ip: string): string | null {
  const g = ipv6Groups(ip);
  if (!g) return null;
  const v4 = () => `${g[6] >> 8}.${g[6] & 255}.${g[7] >> 8}.${g[7] & 255}`;
  const zeros = (n: number) => g.slice(0, n).every((x) => x === 0);
  if (zeros(5) && g[5] === 0xffff) return v4(); // ::ffff:a.b.c.d
  if (zeros(6)) return v4(); // ::a.b.c.d (deprecated compatible form)
  if (g[0] === 0x64 && g[1] === 0xff9b && g.slice(2, 6).every((x) => x === 0)) return v4(); // 64:ff9b::/96 NAT64
  return null;
}

/** True only for addresses on the public internet. */
export function isPublicAddress(ip: string): boolean {
  const family = net.isIP(ip);
  if (family === 4) return !blocked.check(ip, "ipv4");
  if (family === 6) {
    const inner = embeddedIPv4(ip);
    if (inner) return isPublicAddress(inner);
    return !blocked.check(ip.split("%")[0], "ipv6");
  }
  return false;
}

/** Parses and checks a URL a user gave us. Adds https:// when the scheme is missing. */
export function parsePublicUrl(raw: string, opts: { allowAnyPort?: boolean } = {}): URL {
  let s = (raw || "").trim();
  if (!s) throw new SafeFetchError("invalid_url", "Paste a link to a web page.");
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = "https://" + s;
  let u: URL;
  try {
    u = new URL(s);
  } catch {
    throw new SafeFetchError("invalid_url", "That doesn't look like a web address.");
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") throw new SafeFetchError("invalid_url", "Only http and https links can be used.");
  if (u.username || u.password) throw new SafeFetchError("invalid_url", "Links with a user name or password in them can't be used.");
  const port = u.port ? Number(u.port) : u.protocol === "https:" ? 443 : 80;
  if (!opts.allowAnyPort && port !== 80 && port !== 443) throw new SafeFetchError("blocked_address", "That link uses an unusual port, so it can't be read.");
  const host = u.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (!host) throw new SafeFetchError("invalid_url", "That doesn't look like a web address.");
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) {
    throw new SafeFetchError("blocked_address", "That link points to a private address, so it can't be read.");
  }
  if (!net.isIP(host) && !host.includes(".")) throw new SafeFetchError("invalid_url", "That doesn't look like a web address.");
  u.hash = "";
  return u;
}

export function guardedLookup(check: (ip: string) => boolean): net.LookupFunction {
  return ((hostname: string, options: dns.LookupOptions, cb: (...args: any[]) => void) => {
    dns.lookup(hostname, { ...options, all: true, verbatim: true }, (err, addresses) => {
      if (err) return cb(new SafeFetchError("not_found_host", "We couldn't find that website. Check the link."));
      const list = addresses as unknown as dns.LookupAddress[];
      if (!list.length || list.some((a) => !check(a.address))) {
        return cb(new SafeFetchError("blocked_address", "That link points to a private address, so it can't be read."));
      }
      if (options.all) cb(null, list);
      else cb(null, list[0].address, list[0].family);
    });
  }) as unknown as net.LookupFunction;
}

function decoded(res: http.IncomingMessage): Readable {
  const enc = String(res.headers["content-encoding"] || "").toLowerCase().trim();
  if (enc === "gzip" || enc === "x-gzip") return res.pipe(zlib.createGunzip());
  if (enc === "deflate") return res.pipe(zlib.createInflate());
  if (enc === "br") return res.pipe(zlib.createBrotliDecompress());
  return res;
}

function oneRequest(u: URL, o: SafeFetchOptions, check: (ip: string) => boolean, deadline: number): Promise<{ res: http.IncomingMessage; req: http.ClientRequest }> {
  return new Promise((resolve, reject) => {
    const host = u.hostname.replace(/^\[|\]$/g, "");
    if (net.isIP(host) && !check(host)) {
      return reject(new SafeFetchError("blocked_address", "That link points to a private address, so it can't be read."));
    }
    const mod = u.protocol === "https:" ? https : http;
    const req = mod.request(
      {
        protocol: u.protocol,
        hostname: host,
        port: u.port || undefined,
        path: u.pathname + u.search,
        method: "GET",
        agent: false,
        lookup: guardedLookup(check),
        headers: {
          "User-Agent": USER_AGENT,
          Accept: o.acceptHeader ?? "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5",
          "Accept-Encoding": "gzip, deflate, br",
          "Accept-Language": "en;q=0.9,*;q=0.5",
        },
        timeout: Math.max(1, deadline - Date.now()),
      },
      (res) => resolve({ res, req })
    );
    req.on("timeout", () => req.destroy(new SafeFetchError("timeout", "That page took too long to answer.")));
    req.on("error", (e) => reject(e instanceof SafeFetchError ? e : new SafeFetchError("network", "We couldn't reach that page.")));
    req.end();
  });
}

export async function safeFetch(rawUrl: string, o: SafeFetchOptions): Promise<SafeFetchResult> {
  const check = o.addressCheck ?? isPublicAddress;
  const timeoutMs = o.timeoutMs ?? 10_000;
  const maxRedirects = o.maxRedirects ?? 5;
  const deadline = Date.now() + timeoutMs;
  let url = parsePublicUrl(rawUrl, { allowAnyPort: o.allowAnyPort });

  for (let hop = 0; ; hop++) {
    if (Date.now() >= deadline) throw new SafeFetchError("timeout", "That page took too long to answer.");
    const { res, req } = await oneRequest(url, o, check, deadline);
    const status = res.statusCode || 0;

    if (status >= 300 && status < 400 && res.headers.location) {
      res.resume();
      req.destroy();
      if (hop >= maxRedirects) throw new SafeFetchError("too_many_redirects", "That link redirects too many times.");
      let next: URL;
      try {
        next = new URL(String(res.headers.location), url);
      } catch {
        throw new SafeFetchError("invalid_url", "That link redirects somewhere we can't follow.");
      }
      url = parsePublicUrl(next.toString(), { allowAnyPort: o.allowAnyPort });
      continue;
    }

    if (status < 200 || status >= 300) {
      res.resume();
      req.destroy();
      throw new SafeFetchError("http_status", `That page answered with an error (${status}).`, status);
    }

    const ctRaw = String(res.headers["content-type"] || "").toLowerCase();
    const contentType = ctRaw.split(";")[0].trim();
    const charset = ctRaw.match(/charset\s*=\s*"?([^";\s]+)/)?.[1];
    if (!o.accept.some((a) => (a.endsWith("/") ? contentType.startsWith(a) : contentType === a))) {
      res.resume();
      req.destroy();
      throw new SafeFetchError("bad_content_type", "That link isn't a web page we can read.");
    }
    const declared = Number(res.headers["content-length"] || 0);
    if (!o.truncate && declared > o.maxBytes) {
      res.resume();
      req.destroy();
      throw new SafeFetchError("too_large", "That file is too large.");
    }

    const body = await new Promise<{ body: Buffer; truncated: boolean }>((resolve, reject) => {
      const chunks: Buffer[] = [];
      let size = 0;
      let done = false;
      const stream = decoded(res);
      const timer = setTimeout(() => finish(new SafeFetchError("timeout", "That page took too long to answer.")), Math.max(1, deadline - Date.now()));
      function finish(err?: Error, truncated = false) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        if (err || truncated) {
          stream.destroy();
          req.destroy();
        }
        if (err) reject(err);
        else resolve({ body: Buffer.concat(chunks), truncated });
      }
      stream.on("data", (c: Buffer) => {
        if (done) return;
        if (size + c.length > o.maxBytes) {
          if (!o.truncate) return finish(new SafeFetchError("too_large", "That file is too large."));
          chunks.push(c.subarray(0, o.maxBytes - size));
          size = o.maxBytes;
          return finish(undefined, true);
        }
        chunks.push(c);
        size += c.length;
      });
      stream.on("end", () => finish());
      stream.on("error", (e) => finish(e instanceof SafeFetchError ? e : new SafeFetchError("network", "We couldn't read that page.")));
      res.on("error", (e) => finish(e instanceof SafeFetchError ? e : new SafeFetchError("network", "We couldn't read that page.")));
    });

    return { url: url.toString(), status, contentType, charset, body: body.body, truncated: body.truncated };
  }
}

// ---------- server requests to an address a customer typed ----------

export type HostResolver = (host: string) => Promise<string[]>;

const resolveAll: HostResolver = (host) =>
  new Promise((resolve, reject) =>
    dns.lookup(host, { all: true, verbatim: true }, (err, list) => (err ? reject(err) : resolve((list as dns.LookupAddress[]).map((a) => a.address)))),
  );

/**
 * Checks that a URL a customer gave us (their Mastodon server, WordPress site,
 * webhook, media link...) points at the public internet, by looking up every
 * address the host name resolves to. Throws SafeFetchError when it doesn't.
 */
export async function assertPublicDestination(raw: string, opts: { resolve?: HostResolver; check?: (ip: string) => boolean } = {}): Promise<URL> {
  const u = parsePublicUrl(raw);
  const host = u.hostname.replace(/^\[|\]$/g, "");
  const check = opts.check ?? isPublicAddress;
  let addresses: string[];
  if (net.isIP(host)) addresses = [host];
  else {
    try {
      addresses = await (opts.resolve ?? resolveAll)(host);
    } catch {
      throw new SafeFetchError("not_found_host", "We couldn't find that website. Check the address.");
    }
  }
  if (!addresses.length || addresses.some((a) => !check(a))) {
    throw new SafeFetchError("blocked_address", "That address points to a private network, so it can't be used.");
  }
  return u;
}

/**
 * fetch() for an address a customer typed. The host must be public, and
 * redirects are followed by hand (at most 3) so each hop is checked too; a
 * redirect is never followed for a request with a body.
 */
export async function publicFetch(raw: string, init: RequestInit = {}, opts: { resolve?: HostResolver; check?: (ip: string) => boolean; fetchImpl?: typeof fetch } = {}): Promise<Response> {
  const doFetch = opts.fetchImpl ?? fetch;
  let url = (await assertPublicDestination(raw, opts)).toString();
  const method = (init.method || "GET").toUpperCase();
  for (let hop = 0; ; hop++) {
    const res = await doFetch(url, { ...init, redirect: "manual" });
    const loc = res.status >= 300 && res.status < 400 ? res.headers.get("location") : null;
    if (!loc || (method !== "GET" && method !== "HEAD")) return res;
    if (hop >= 3) throw new SafeFetchError("too_many_redirects", "That address redirects too many times.");
    url = (await assertPublicDestination(new URL(loc, url).toString(), opts)).toString();
  }
}
