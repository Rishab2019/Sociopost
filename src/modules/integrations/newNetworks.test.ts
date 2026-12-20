import { afterEach, describe, expect, it, vi } from "vitest";
import { createDecipheriv } from "crypto";
import { hashtags, textToHtml, titleAndBody } from "./adapters/text";
import { ghostToken } from "./adapters/ghost";
import { encryptMedia } from "./adapters/snapchat";
import { DevtoAdapter } from "./adapters/devto";
import { HashnodeAdapter } from "./adapters/hashnode";
import { BloggerAdapter } from "./adapters/blogger";
import { adapterFor, hasNativeAdapter } from "./registry";
import { SPECS } from "./specs";
import { NETWORK_STYLE } from "../ai/networkStyle";

type Call = { url: string; init: any };
function mockFetch(answer: (url: string) => any, status = 200): Call[] {
  const calls: Call[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: any = {}) => {
      calls.push({ url: String(url), init });
      return new Response(JSON.stringify(answer(String(url))), { status });
    }),
  );
  return calls;
}
afterEach(() => vi.unstubAllGlobals());

describe("new networks", () => {
  it("every new network has an adapter, content rules and a writing style", () => {
    for (const k of ["mk", "sl", "mx", "mm", "mt", "gh", "dv", "hn", "wf", "bg", "sn"]) {
      expect(hasNativeAdapter(k)).toBe(true);
      expect(adapterFor(k).key).toBe(k);
      expect(Boolean(SPECS[k])).toBe(true);
      expect(Boolean(NETWORK_STYLE[k])).toBe(true);
    }
  });

  it("splits a title from the body and reads hashtags", () => {
    expect(titleAndBody("# Spring menu\n\nThree new bakes.")).toEqual({ title: "Spring menu", body: "Three new bakes." });
    expect(titleAndBody("Just one line")).toEqual({ title: "Just one line", body: "Just one line" });
    expect(hashtags("New #Bakery post #bakery #Spring_Menu", 4)).toEqual(["bakery", "spring_menu"]);
    expect(textToHtml("a & b\nc\n\nhttps://x.y")).toBe('<p>a &amp; b<br>c</p>\n<p><a href="https://x.y">https://x.y</a></p>');
  });

  it("signs a Ghost Admin API token with the key's secret", () => {
    const t = ghostToken("abc123:00ff", 1000)!;
    const [h, p] = t.split(".");
    expect(JSON.parse(Buffer.from(h, "base64url").toString())).toEqual({ alg: "HS256", typ: "JWT", kid: "abc123" });
    expect(JSON.parse(Buffer.from(p, "base64url").toString())).toEqual({ iat: 1000, exp: 1300, aud: "/admin/" });
    expect(ghostToken("not-a-key")).toBeNull();
  });

  it("encrypts Snapchat media so it decrypts with the key and iv sent to Snap", () => {
    const e = encryptMedia(Buffer.from("hello snap"));
    const d = createDecipheriv("aes-256-cbc", e.key, e.iv);
    expect(Buffer.concat([d.update(e.data), d.final()]).toString()).toBe("hello snap");
  });

  it("publishes a DEV article with the first line as its title", async () => {
    const calls = mockFetch(() => ({ id: 42 }));
    const r = await DevtoAdapter.publish({ accessToken: "k", text: "My title\n\nBody #js #node" });
    expect(r).toEqual({ ok: true, externalPostId: "42" });
    const body = JSON.parse(calls[0].init.body);
    expect(body.article.title).toBe("My title");
    expect(body.article.tags).toEqual(["js", "node"]);
    expect(calls[0].init.headers["api-key"]).toBe("k");
  });

  it("publishes to the chosen Hashnode blog", async () => {
    const calls = mockFetch(() => ({ data: { publishPost: { post: { id: "p1", url: "u" } } } }));
    const r = await HashnodeAdapter.publish({ accessToken: "t", text: "T\nB", externalAccountId: "pub1" });
    expect(r).toEqual({ ok: true, externalPostId: "p1" });
    expect(JSON.parse(calls[0].init.body).variables.input.publicationId).toBe("pub1");
  });

  it("publishes a Blogger post with hashtags as labels", async () => {
    const calls = mockFetch(() => ({ id: "b1" }));
    const r = await BloggerAdapter.publish({ accessToken: "t", text: "Hello\nWorld #news", externalAccountId: "123" });
    expect(r).toEqual({ ok: true, externalPostId: "b1" });
    expect(calls[0].url).toBe("https://www.googleapis.com/blogger/v3/blogs/123/posts/");
    expect(JSON.parse(calls[0].init.body).labels).toEqual(["news"]);
  });
});
