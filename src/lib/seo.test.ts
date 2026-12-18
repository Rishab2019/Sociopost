import { describe, it, expect } from "vitest";
import { siteOrigin, robotsTxt, sitemapXml, normalizeVerificationCode, injectVerificationTag } from "./seo";

describe("siteOrigin", () => {
  it("defaults to the production domain and strips trailing slashes", () => {
    expect(siteOrigin(undefined)).toBe("https://sociopostai.com");
    expect(siteOrigin("  ")).toBe("https://sociopostai.com");
    expect(siteOrigin("https://example.com//")).toBe("https://example.com");
  });
});

describe("robotsTxt", () => {
  it("allows the site, hides the app and API, and points at the sitemap", () => {
    const txt = robotsTxt("https://sociopostai.com");
    expect(txt).toContain("User-agent: *");
    expect(txt).toContain("Allow: /");
    expect(txt).toContain("Disallow: /app$");
    expect(txt).toContain("Disallow: /app?");
    expect(txt).not.toMatch(/Disallow: \/app\n/);
    expect(txt).toContain("Disallow: /api/");
    expect(txt).toContain("Sitemap: https://sociopostai.com/sitemap.xml");
  });
});

describe("sitemapXml", () => {
  it("lists the public pages with absolute URLs", () => {
    const xml = sitemapXml("https://sociopostai.com");
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain("<loc>https://sociopostai.com/</loc>");
    expect(xml).toContain("<loc>https://sociopostai.com/privacy</loc>");
    expect(xml).toContain("<loc>https://sociopostai.com/terms</loc>");
    expect(xml).toContain("<loc>https://sociopostai.com/data-deletion</loc>");
    expect(xml).not.toContain("/app");
  });
});

describe("normalizeVerificationCode", () => {
  it("accepts a bare code or a pasted meta tag", () => {
    expect(normalizeVerificationCode("abc-DEF_123")).toBe("abc-DEF_123");
    expect(normalizeVerificationCode('<meta name="google-site-verification" content="abc-DEF_123" />')).toBe("abc-DEF_123");
  });
  it("rejects empty or unsafe values", () => {
    expect(normalizeVerificationCode(undefined)).toBe("");
    expect(normalizeVerificationCode('abc" onload="x')).toBe("");
  });
});

describe("injectVerificationTag", () => {
  const html = "<html><head><title>x</title></head><body></body></html>";
  it("adds the tag inside <head>", () => {
    const out = injectVerificationTag(html, "abc123");
    expect(out).toContain('<meta name="google-site-verification" content="abc123" />\n</head>');
  });
  it("leaves the page alone when there is no code", () => {
    expect(injectVerificationTag(html, "")).toBe(html);
  });
});
