import { describe, expect, it, vi } from "vitest";
import { assertPublicDestination, publicFetch } from "./safeFetch";

// A pretend DNS: the host names below resolve to whatever the test says.
const dnsTable: Record<string, string[]> = {
  "blog.example.com": ["93.184.216.34"],
  "inside.example.com": ["10.0.0.5"],
  "mixed.example.com": ["93.184.216.34", "127.0.0.1"],
  "metadata.example.com": ["169.254.169.254"],
  "v6local.example.com": ["::ffff:127.0.0.1"],
};
const resolve = async (host: string) => {
  if (!dnsTable[host]) throw new Error("ENOTFOUND");
  return dnsTable[host];
};

describe("assertPublicDestination", () => {
  it("accepts a host that only resolves to public addresses", async () => {
    await expect(assertPublicDestination("https://blog.example.com/feed", { resolve })).resolves.toBeInstanceOf(URL);
  });

  it("refuses names that resolve to a private, loopback or cloud metadata address", async () => {
    for (const host of ["inside.example.com", "mixed.example.com", "metadata.example.com", "v6local.example.com"]) {
      await expect(assertPublicDestination(`https://${host}/`, { resolve })).rejects.toMatchObject({ reason: "blocked_address" });
    }
  });

  it("refuses private IP addresses, localhost and odd ports without a lookup", async () => {
    const never = vi.fn(resolve);
    for (const u of ["https://127.0.0.1/", "http://169.254.169.254/latest/meta-data", "https://[::1]/", "https://localhost/", "https://blog.example.com:8080/"]) {
      await expect(assertPublicDestination(u, { resolve: never })).rejects.toMatchObject({ reason: expect.stringMatching(/blocked_address|invalid_url/) });
    }
    expect(never).not.toHaveBeenCalled();
  });

  it("refuses other schemes and links with a password in them", async () => {
    await expect(assertPublicDestination("file:///etc/passwd", { resolve })).rejects.toMatchObject({ reason: "invalid_url" });
    await expect(assertPublicDestination("https://user:pw@blog.example.com/", { resolve })).rejects.toMatchObject({ reason: "invalid_url" });
  });
});

describe("publicFetch", () => {
  it("checks every redirect, so a public page can't bounce the server to a private one", async () => {
    const fetchImpl = vi.fn(async () => new Response("", { status: 302, headers: { location: "http://inside.example.com/admin" } }));
    await expect(publicFetch("https://blog.example.com/img.jpg", {}, { resolve, fetchImpl: fetchImpl as any })).rejects.toMatchObject({ reason: "blocked_address" });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect((fetchImpl.mock.calls[0] as any)[1].redirect).toBe("manual");
  });

  it("follows a redirect to another public page", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(new Response("", { status: 301, headers: { location: "/new.jpg" } }))
      .mockResolvedValueOnce(new Response("ok", { status: 200 }));
    const res = await publicFetch("https://blog.example.com/img.jpg", {}, { resolve, fetchImpl: fetchImpl as any });
    expect(res.status).toBe(200);
    expect(fetchImpl.mock.calls[1][0]).toBe("https://blog.example.com/new.jpg");
  });

  it("never follows a redirect for a request with a body", async () => {
    const fetchImpl = vi.fn(async () => new Response("", { status: 307, headers: { location: "https://blog.example.com/elsewhere" } }));
    const res = await publicFetch("https://blog.example.com/api", { method: "POST", body: "x" }, { resolve, fetchImpl: fetchImpl as any });
    expect(res.status).toBe(307);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("doesn't call the network at all for a private address", async () => {
    const fetchImpl = vi.fn();
    await expect(publicFetch("https://inside.example.com/", {}, { resolve, fetchImpl: fetchImpl as any })).rejects.toBeTruthy();
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
