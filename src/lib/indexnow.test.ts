import { describe, it, expect, vi } from "vitest";

vi.mock("./logger", () => ({ logger: { info: () => undefined, warn: () => undefined } }));

import { accepted, canSubmitFor, indexNowKey, indexNowPayload, listFingerprint, sameHostUrls, submitIndexNow } from "./indexnow";

const ORIGIN = "https://sociopostai.com";
const KEY = "0123456789abcdef0123456789abcdef";

describe("indexNowKey", () => {
  it("accepts 8 to 128 letters, digits or dashes", () => {
    expect(indexNowKey(KEY)).toBe(KEY);
    expect(indexNowKey(" ab-cd-ef-gh ")).toBe("ab-cd-ef-gh");
  });
  it("rejects missing, short or unsafe keys", () => {
    expect(indexNowKey(undefined)).toBe("");
    expect(indexNowKey("short")).toBe("");
    expect(indexNowKey("../../etc/passwd")).toBe("");
  });
});

describe("canSubmitFor", () => {
  it("only allows public https sites", () => {
    expect(canSubmitFor(ORIGIN)).toBe(true);
    expect(canSubmitFor("http://localhost:4000")).toBe(false);
    expect(canSubmitFor("https://localhost")).toBe(false);
    expect(canSubmitFor("http://sociopostai.com")).toBe(false);
  });
});

describe("sameHostUrls and payload", () => {
  it("keeps only this site's pages, absolute and without repeats", () => {
    expect(sameHostUrls(ORIGIN, ["/news", "https://sociopostai.com/news", "https://example.com/x", "/blog/a"])).toEqual([
      "https://sociopostai.com/news",
      "https://sociopostai.com/blog/a",
    ]);
  });
  it("builds the IndexNow body with the key file location", () => {
    expect(indexNowPayload(ORIGIN, KEY, ["/"])).toEqual({
      host: "sociopostai.com",
      key: KEY,
      keyLocation: `https://sociopostai.com/${KEY}.txt`,
      urlList: ["https://sociopostai.com/"],
    });
  });
});

describe("listFingerprint", () => {
  it("ignores order and changes when a page changes", () => {
    expect(listFingerprint(["/a 1", "/b 2"])).toBe(listFingerprint(["/b 2", "/a 1"]));
    expect(listFingerprint(["/a 1"])).not.toBe(listFingerprint(["/a 2"]));
  });
});

describe("submitIndexNow", () => {
  it("posts the pages and reports IndexNow's answer", async () => {
    const fetchImpl = vi.fn(async () => new Response(null, { status: 202 })) as unknown as typeof fetch;
    const r = await submitIndexNow(ORIGIN, KEY, ["/", "/news"], fetchImpl);
    expect(r).toMatchObject({ ok: true, status: 202, sent: 2 });
    const [url, init] = (fetchImpl as any).mock.calls[0];
    expect(url).toBe("https://api.indexnow.org/indexnow");
    expect(JSON.parse(init.body).urlList).toEqual(["https://sociopostai.com/", "https://sociopostai.com/news"]);
  });
  it("sends nothing without a key or on a local site", async () => {
    const fetchImpl = vi.fn() as unknown as typeof fetch;
    expect((await submitIndexNow(ORIGIN, "", ["/"], fetchImpl)).ok).toBe(false);
    expect((await submitIndexNow("http://localhost:4000", KEY, ["/"], fetchImpl)).ok).toBe(false);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
  it("treats other answers as not accepted", async () => {
    const fetchImpl = (async () => new Response(null, { status: 403 })) as unknown as typeof fetch;
    expect((await submitIndexNow(ORIGIN, KEY, ["/"], fetchImpl)).ok).toBe(false);
    expect(accepted(200)).toBe(true);
    expect(accepted(422)).toBe(false);
  });
});
