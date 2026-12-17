import { afterAll, beforeAll, describe, expect, it } from "vitest";
import http from "node:http";
import zlib from "node:zlib";
import type { AddressInfo } from "node:net";
import { guardedLookup, isPublicAddress, parsePublicUrl, safeFetch, SafeFetchError } from "./safeFetch";

async function reason(p: Promise<unknown>): Promise<string> {
  try {
    await p;
    return "resolved";
  } catch (e) {
    return e instanceof SafeFetchError ? e.reason : `other: ${(e as Error).message}`;
  }
}

describe("isPublicAddress", () => {
  it("allows public addresses", () => {
    for (const ip of ["8.8.8.8", "1.1.1.1", "93.184.216.34", "2606:4700:4700::1111", "2a00:1450:4001:82a::200e"]) {
      expect(isPublicAddress(ip), ip).toBe(true);
    }
  });

  it("blocks private, loopback, link-local, metadata and reserved addresses", () => {
    for (const ip of [
      "127.0.0.1", "127.255.255.254", "10.0.0.5", "172.16.0.1", "172.31.255.255", "192.168.1.1",
      "169.254.169.254", "100.64.0.1", "0.0.0.0", "224.0.0.1", "240.0.0.1", "255.255.255.255",
      "198.18.0.1", "192.0.2.10",
      "::", "::1", "fd00::1", "fc12::1", "fe80::1", "ff02::1", "2001:db8::1",
      "::ffff:127.0.0.1", "::ffff:7f00:1", "::ffff:169.254.169.254", "::ffff:10.0.0.1", "::127.0.0.1",
      "64:ff9b::a9fe:a9fe", "2002:7f00:1::1", "fe80::1%eth0",
      "not-an-ip", "",
    ]) {
      expect(isPublicAddress(ip), ip).toBe(false);
    }
  });

  it("checks the IPv4 inside a NAT64 address instead of blocking it outright", () => {
    expect(isPublicAddress("64:ff9b::808:808")).toBe(true); // 8.8.8.8
  });
});

describe("parsePublicUrl", () => {
  it("adds https:// when the scheme is missing and drops the #fragment", () => {
    expect(parsePublicUrl("example.com/blog#top").toString()).toBe("https://example.com/blog");
  });

  it("rejects other schemes, credentials, odd ports and private host names", () => {
    for (const [u, why] of [
      ["ftp://example.com/x", "invalid_url"],
      ["javascript:alert(1)", "invalid_url"],
      ["file:///etc/passwd", "invalid_url"],
      ["https://user:pw@example.com/", "invalid_url"],
      ["http://example.com:22/", "blocked_address"],
      ["http://example.com:6379/", "blocked_address"],
      ["http://localhost/", "blocked_address"],
      ["http://api.localhost/", "blocked_address"],
      ["http://metadata.google.internal/", "blocked_address"],
      ["http://printer.local/", "blocked_address"],
      ["http://intranet/", "invalid_url"],
      ["", "invalid_url"],
    ]) {
      let got = "ok";
      try {
        parsePublicUrl(u);
      } catch (e) {
        got = (e as SafeFetchError).reason;
      }
      expect(got, u).toBe(why);
    }
  });

  it("accepts ports 80 and 443", () => {
    expect(parsePublicUrl("https://example.com:443/a").hostname).toBe("example.com");
    expect(parsePublicUrl("http://example.com:80/a").hostname).toBe("example.com");
  });
});

describe("safeFetch refuses private targets before connecting", () => {
  it("blocks IP literals, including disguised forms", async () => {
    for (const u of [
      "http://127.0.0.1/",
      "http://2130706433/", // 127.0.0.1 as one number
      "http://0x7f.1/", // 127.0.0.1 in hex
      "http://[::1]/",
      "http://[::ffff:127.0.0.1]/",
      "http://169.254.169.254/latest/meta-data/",
      "http://10.0.0.1/",
      "http://0.0.0.0/",
    ]) {
      expect(await reason(safeFetch(u, { accept: ["text/html"], maxBytes: 1000 })), u).toBe("blocked_address");
    }
  });

  it("blocks host names that resolve to a private address", async () => {
    const lookup = guardedLookup(isPublicAddress) as any;
    const err = await new Promise<Error | null>((resolve) => lookup("localhost", {}, (e: Error | null) => resolve(e)));
    expect(err).toBeInstanceOf(SafeFetchError);
    expect((err as SafeFetchError).reason).toBe("blocked_address");
  });
});

// A local test server. The real address check would (rightly) refuse it, so
// these tests swap in a check that allows only 127.0.0.1.
describe("safeFetch against a test server", () => {
  let server: http.Server;
  let base = "";
  const onlyLoopback = (ip: string) => ip === "127.0.0.1";
  const opts = { accept: ["text/html", "text/plain"], maxBytes: 50_000, addressCheck: onlyLoopback, allowAnyPort: true, timeoutMs: 2000 };

  beforeAll(async () => {
    server = http.createServer((req, res) => {
      const u = req.url || "/";
      if (u === "/ok") {
        res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
        return res.end("<html><head><title>Hi</title></head><body><p>Hello</p></body></html>");
      }
      if (u === "/hop1") { res.writeHead(302, { location: "/hop2" }); return res.end(); }
      if (u === "/hop2") { res.writeHead(301, { location: `${base}/ok` }); return res.end(); }
      if (u === "/to-metadata") { res.writeHead(302, { location: "http://169.254.169.254/latest/meta-data/" }); return res.end(); }
      if (u === "/to-ftp") { res.writeHead(302, { location: "ftp://example.com/" }); return res.end(); }
      if (u === "/loop") { res.writeHead(302, { location: "/loop" }); return res.end(); }
      if (u === "/missing") { res.writeHead(404, { "content-type": "text/html" }); return res.end("nope"); }
      if (u === "/forbidden") { res.writeHead(403, { "content-type": "text/html" }); return res.end("no bots"); }
      if (u === "/pdf") { res.writeHead(200, { "content-type": "application/pdf" }); return res.end("%PDF"); }
      if (u === "/big") {
        res.writeHead(200, { "content-type": "text/html" });
        return res.end("<p>" + "a".repeat(200_000) + "</p>");
      }
      if (u === "/gzip") {
        res.writeHead(200, { "content-type": "text/html", "content-encoding": "gzip" });
        return res.end(zlib.gzipSync("<p>zipped hello</p>"));
      }
      if (u === "/bomb") {
        // ~10 MB of zeros, a few KB on the wire.
        res.writeHead(200, { "content-type": "text/html", "content-encoding": "gzip" });
        return res.end(zlib.gzipSync(Buffer.alloc(10_000_000)));
      }
      if (u === "/hang") return; // never answers
      if (u === "/stall") {
        res.writeHead(200, { "content-type": "text/html" });
        res.write("<p>start");
        return; // body never finishes
      }
      res.writeHead(500);
      res.end();
    });
    await new Promise<void>((r) => server.listen(0, "127.0.0.1", () => r()));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  afterAll(async () => {
    server.closeAllConnections?.();
    await new Promise<void>((r) => server.close(() => r()));
  });

  it("reads a page and its charset", async () => {
    const r = await safeFetch(`${base}/ok`, opts);
    expect(r.status).toBe(200);
    expect(r.contentType).toBe("text/html");
    expect(r.charset).toBe("utf-8");
    expect(r.body.toString()).toContain("Hello");
    expect(r.truncated).toBe(false);
  });

  it("follows redirects and reports the final address", async () => {
    const r = await safeFetch(`${base}/hop1`, opts);
    expect(r.url).toBe(`${base}/ok`);
  });

  it("checks every redirect hop, so a public page can't bounce us to a private one", async () => {
    expect(await reason(safeFetch(`${base}/to-metadata`, opts))).toBe("blocked_address");
    expect(await reason(safeFetch(`${base}/to-ftp`, opts))).toBe("invalid_url");
  });

  it("stops redirect loops", async () => {
    expect(await reason(safeFetch(`${base}/loop`, opts))).toBe("too_many_redirects");
  });

  it("reports error pages with their status", async () => {
    try {
      await safeFetch(`${base}/missing`, opts);
      throw new Error("should fail");
    } catch (e) {
      expect((e as SafeFetchError).reason).toBe("http_status");
      expect((e as SafeFetchError).status).toBe(404);
    }
    expect(await reason(safeFetch(`${base}/forbidden`, opts))).toBe("http_status");
  });

  it("refuses content types it wasn't asked for", async () => {
    expect(await reason(safeFetch(`${base}/pdf`, opts))).toBe("bad_content_type");
  });

  it("cuts long pages when truncate is on, refuses them when it's off", async () => {
    const r = await safeFetch(`${base}/big`, { ...opts, truncate: true });
    expect(r.truncated).toBe(true);
    expect(r.body.length).toBe(50_000);
    expect(await reason(safeFetch(`${base}/big`, opts))).toBe("too_large");
  });

  it("decompresses gzip and caps the decompressed size", async () => {
    const r = await safeFetch(`${base}/gzip`, opts);
    expect(r.body.toString()).toBe("<p>zipped hello</p>");
    expect(await reason(safeFetch(`${base}/bomb`, { ...opts, maxBytes: 1_000_000 }))).toBe("too_large");
    const cut = await safeFetch(`${base}/bomb`, { ...opts, maxBytes: 1_000_000, truncate: true });
    expect(cut.body.length).toBe(1_000_000);
  });

  it("times out on servers that never answer or never finish", async () => {
    const t0 = Date.now();
    expect(await reason(safeFetch(`${base}/hang`, { ...opts, timeoutMs: 300 }))).toBe("timeout");
    expect(await reason(safeFetch(`${base}/stall`, { ...opts, timeoutMs: 300 }))).toBe("timeout");
    expect(Date.now() - t0).toBeLessThan(2000);
  });

  it("reports a closed port as a network error", async () => {
    const closed = http.createServer();
    await new Promise<void>((r) => closed.listen(0, "127.0.0.1", () => r()));
    const port = (closed.address() as AddressInfo).port;
    await new Promise<void>((r) => closed.close(() => r()));
    expect(await reason(safeFetch(`http://127.0.0.1:${port}/`, opts))).toBe("network");
  });
});
