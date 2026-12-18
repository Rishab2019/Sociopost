import { describe, expect, it } from "vitest";
import { decodeEntities, decodeHtml, extractPage } from "./pageExtract";

const ARTICLE = `<!doctype html><html><head>
<meta charset="utf-8">
<title>Fallback title | Acme</title>
<meta property="og:title" content="Acme launches Smart Schedule &amp; more">
<meta property="og:description" content="Post at the best time, picked from your own audience.">
<meta property="og:site_name" content="Acme Blog">
<meta property="og:image" content="/img/launch.png">
<script>var x = "<p>not text</p>";</script>
<style>p{color:red}</style>
</head><body>
<header><a href="/">Home</a> <a href="/pricing">Pricing</a></header>
<nav><ul><li>Blog</li><li>Docs</li></ul></nav>
<div role="dialog" class="cookie">We use cookies. <button>Accept all</button></div>
<article>
<h1>Smart Schedule is here</h1>
<p>Smart Schedule looks at when your followers are online and suggests the best time to post.</p>
<p>In our beta, teams saw 32% more reach on average.</p>
<ul><li>Works with Instagram</li><li>Works with LinkedIn</li></ul>
<p>${"It learns from every post you publish. ".repeat(12)}</p>
</article>
<aside>Related: 10 tips</aside>
<footer>© 2026 Acme</footer>
</body></html>`;

describe("extractPage", () => {
  const page = extractPage(ARTICLE, "https://acme.test/blog/smart-schedule");

  it("reads the Open Graph title, description, site name and image", () => {
    expect(page.title).toBe("Acme launches Smart Schedule & more");
    expect(page.description).toBe("Post at the best time, picked from your own audience.");
    expect(page.siteName).toBe("Acme Blog");
    expect(page.image).toBe("https://acme.test/img/launch.png");
  });

  it("keeps the article text and drops scripts, menus, cookie banners and footers", () => {
    expect(page.text).toContain("Smart Schedule is here");
    expect(page.text).toContain("32% more reach");
    expect(page.text).toContain("• Works with Instagram");
    for (const junk of ["not text", "color:red", "Pricing", "Docs", "cookies", "Accept all", "Related", "© 2026"]) {
      expect(page.text, junk).not.toContain(junk);
    }
  });

  it("collapses repeated lines", () => {
    const p = extractPage("<body><p>Share</p><p>Hello there</p><p>Share</p></body>", "https://a.test/");
    expect(p.text).toBe("Share\nHello there");
  });

  it("falls back to <title> and meta description", () => {
    const p = extractPage(`<head><title>Plain &#8211; page</title><meta name="description" content="Short summary"></head><body><p>Body</p></body>`, "https://a.test/");
    expect(p.title).toBe("Plain – page");
    expect(p.description).toBe("Short summary");
    expect(p.image).toBe("");
  });

  it("ignores images that aren't http(s)", () => {
    const p = extractPage(`<head><meta property="og:image" content="javascript:alert(1)"></head><body></body>`, "https://a.test/");
    expect(p.image).toBe("");
  });

  it("cuts long pages at a word and says so", () => {
    const long = `<body><p>${"word ".repeat(5000)}</p></body>`;
    const p = extractPage(long, "https://a.test/", 1000);
    expect(p.truncated).toBe(true);
    expect(p.text.length).toBeLessThanOrEqual(1000);
    expect(p.text.endsWith("word")).toBe(true);
  });

  it("survives broken HTML and stays fast on huge pages", () => {
    expect(() => extractPage("<html><body><p>Unclosed <b>bold <div>stuff", "https://a.test/")).not.toThrow();
    const nasty = "<button>".repeat(150_000) + "<p>end</p>";
    const t0 = Date.now();
    extractPage(nasty, "https://a.test/");
    const nasty2 = "<p>x</p><!-- " + "<div>".repeat(100_000);
    extractPage(nasty2, "https://a.test/");
    expect(Date.now() - t0).toBeLessThan(1500);
  });
});

describe("decoding", () => {
  it("decodes named and numeric entities and drops invalid ones", () => {
    expect(decodeEntities("Tom &amp; Jerry &#39;hi&#x27; &hellip; &bogus; &#0;")).toBe("Tom & Jerry 'hi' … &bogus; ");
  });

  it("uses the page's declared charset", () => {
    const latin1 = Buffer.from([...Buffer.from('<meta charset="windows-1252"><p>caf'), 0xe9, ...Buffer.from("</p>")]);
    expect(decodeHtml(latin1)).toContain("café");
    expect(decodeHtml(Buffer.from("<p>naïve</p>"), "utf-8")).toContain("naïve");
    expect(decodeHtml(Buffer.from("<p>ok</p>"), "made-up-charset")).toBe("<p>ok</p>");
  });
});
