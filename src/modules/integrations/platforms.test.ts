import { afterEach, describe, expect, it, vi } from "vitest";
import { FacebookAdapter } from "./adapters/facebook";
import { TelegramAdapter } from "./adapters/telegram";
import { chunkPlan } from "./adapters/tiktok";
import { facetsFor } from "./adapters/bluesky";
import { wpAuthHeader } from "./adapters/wordpress";
import { validateForPlatform } from "./validate";
import { assertPublicHttps } from "./verify";
import { jwtExpiry } from "../oauth/refresh";

type Call = { url: string; body: any };
function mockFetch(answer: (url: string, body: any) => any): Call[] {
  const calls: Call[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: any = {}) => {
      const raw = init.body;
      const body = raw instanceof URLSearchParams ? Object.fromEntries(raw) : typeof raw === "string" ? JSON.parse(raw) : raw;
      calls.push({ url: String(url), body });
      return new Response(JSON.stringify(answer(String(url), body)), { status: 200 });
    }),
  );
  return calls;
}
afterEach(() => vi.unstubAllGlobals());

describe("Facebook Page posting", () => {
  it("posts several photos as one post", async () => {
    let n = 0;
    const calls = mockFetch((url) => (url.endsWith("/photos") ? { id: `ph${++n}` } : { id: "page_post" }));
    const r = await FacebookAdapter.publish({
      accessToken: "PT",
      text: "hello",
      externalAccountId: "123",
      media: [
        { url: "https://cdn/a.jpg", kind: "image" },
        { url: "https://cdn/b.jpg", kind: "image" },
      ],
    });
    expect(r).toEqual({ ok: true, externalPostId: "page_post" });
    expect(calls.map((c) => c.url.split("/").pop())).toEqual(["photos", "photos", "feed"]);
    expect(calls[0].body.published).toBe("false");
    expect(calls[2].body["attached_media[1]"]).toBe(JSON.stringify({ media_fbid: "ph2" }));
  });

  it("sends a video to the video endpoint", async () => {
    const calls = mockFetch(() => ({ id: "v1" }));
    const r = await FacebookAdapter.publish({ accessToken: "PT", text: "clip", externalAccountId: "123", media: [{ url: "https://cdn/v.mp4", kind: "video" }] });
    expect(r.ok).toBe(true);
    expect(calls[0].url).toContain("graph-video.facebook.com");
    expect(calls[0].body.file_url).toBe("https://cdn/v.mp4");
  });

  it("refuses without a Page", async () => {
    const r = await FacebookAdapter.publish({ accessToken: "PT", text: "x" });
    expect(r.ok).toBe(false);
  });
});

describe("Telegram posting", () => {
  it("sends a photo with its caption", async () => {
    const calls = mockFetch(() => ({ ok: true, result: { message_id: 7 } }));
    const r = await TelegramAdapter.publish({ accessToken: "T", text: "hi", externalAccountId: "@c", media: [{ url: "https://cdn/a.jpg", kind: "image" }] });
    expect(r).toEqual({ ok: true, externalPostId: "7" });
    expect(calls[0].url).toContain("/sendPhoto");
    expect(calls[0].body.caption).toBe("hi");
  });

  it("sends long text as its own message after the photo", async () => {
    const calls = mockFetch(() => ({ ok: true, result: { message_id: 9 } }));
    const long = "x".repeat(1500);
    await TelegramAdapter.publish({ accessToken: "T", text: long, externalAccountId: "@c", media: [{ url: "https://cdn/a.jpg", kind: "image" }] });
    expect(calls.map((c) => c.url.split("/").pop())).toEqual(["sendPhoto", "sendMessage"]);
    expect(calls[0].body.caption).toBeUndefined();
    expect(calls[1].body.text).toBe(long);
  });
});

describe("TikTok upload chunks", () => {
  it("uploads small videos in one piece and large ones in 10 MB pieces", () => {
    expect(chunkPlan(5_000_000)).toEqual({ chunkSize: 5_000_000, count: 1 });
    const big = 105 * 1024 * 1024;
    const plan = chunkPlan(big);
    expect(plan.chunkSize).toBe(10 * 1024 * 1024);
    expect(plan.count).toBe(10); // the last chunk absorbs the remainder
  });
});

describe("Bluesky links and hashtags", () => {
  it("marks links and hashtags with byte offsets", () => {
    const f = facetsFor("Café news https://example.com #launch");
    const link = f.find((x: any) => x.features[0].$type.endsWith("#link"));
    const tag = f.find((x: any) => x.features[0].$type.endsWith("#tag"));
    expect(link.features[0].uri).toBe("https://example.com");
    expect(tag.features[0].tag).toBe("launch");
    const bytes = Buffer.from("Café news https://example.com #launch", "utf8");
    expect(bytes.subarray(link.index.byteStart, link.index.byteEnd).toString()).toBe("https://example.com");
  });
});

describe("WordPress sign-in header", () => {
  it("accepts the stored base64 user:app-password", () => {
    const stored = Buffer.from("me:abcd efgh").toString("base64");
    expect(wpAuthHeader(stored)).toBe(`Basic ${stored}`);
  });
});

describe("post checks per network", () => {
  it("warns that LINE gets text only", () => {
    const r = validateForPlatform("ln", { text: "hi", mediaCount: 1, hasImage: true });
    expect(r.ok).toBe(true);
    expect(r.warnings.join(" ")).toMatch(/text only/);
  });
  it("blocks a video-only post on a network without video", () => {
    expect(validateForPlatform("rd", { text: "hi", mediaCount: 1, hasVideo: true }).ok).toBe(false);
    expect(validateForPlatform("rd", { text: "hi", mediaCount: 2, hasVideo: true, hasImage: true }).ok).toBe(true);
  });
});

describe("pasted addresses", () => {
  it("only accepts public https addresses", () => {
    expect(assertPublicHttps("https://blog.example.com", "Site").hostname).toBe("blog.example.com");
    for (const bad of ["http://blog.example.com", "https://localhost/x", "https://10.0.0.5", "https://192.168.1.2", "https://db.internal", "nope"]) {
      expect(() => assertPublicHttps(bad, "Site")).toThrow();
    }
  });
});

describe("Bluesky session expiry", () => {
  it("reads exp from the session token", () => {
    const payload = Buffer.from(JSON.stringify({ exp: 1_900_000_000 })).toString("base64url");
    expect(jwtExpiry(`h.${payload}.s`)?.getTime()).toBe(1_900_000_000_000);
    expect(jwtExpiry("garbage")).toBeNull();
  });
});

describe("Lemmy titles", () => {
  it("uses the first line as the title and the rest as the body", async () => {
    const { splitTitle } = await import("./adapters/lemmy");
    expect(splitTitle("Big news\nWe launched today.")).toEqual({ title: "Big news", body: "We launched today." });
    const long = "word ".repeat(60).trim();
    const r = splitTitle(long);
    expect(r.title.length).toBeLessThanOrEqual(200);
    expect(r.body).toBe(long);
  });
});

describe("Pixelfed posting", () => {
  it("needs a photo or video", async () => {
    const { PixelfedAdapter } = await import("./adapters/pixelfed");
    const r = await PixelfedAdapter.publish({ accessToken: "t", text: "hi", externalAccountId: "pixelfed.social" });
    expect(r.ok).toBe(false);
  });
});
