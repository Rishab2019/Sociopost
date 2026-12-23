import { describe, expect, it } from "vitest";
import { renderMarkdown, safeHref, slugify, wordCount } from "./markdown";
import { renderArticlePage, renderFeed, renderIndexPage, type PublicArticle } from "./pages";
import { BLOG_ANGLES, BLOG_TOPICS, blogTopic, newsFeature, nextBlogTopic } from "./topics";
import { buildPrompt, checkDraft, tidyDraft, writeArticle, type Draft } from "./writer";
import { SEED_ARTICLES } from "./seedArticles";
import { buildFacts } from "../support/knowledge";
import { sitemapXml } from "../../lib/seo";

const facts = buildFacts({
  site: { supportEmail: "support@sociopostai.com", legalName: "SociopostAI", country: "India", paymentsEnabled: true, upiEnabled: true },
  plans: [
    { key: "free", name: "Free", monthlyPrice: 0, annualPrice: 0, maxAccounts: 1, maxWorkspaces: 1, maxUsers: 1, adaptivePosts: 2, maxPostChars: 1800, economyImages: 0, advancedImages: 0, storageMb: 0, premiumModels: false },
    { key: "starter", name: "Starter", monthlyPrice: 900, annualPrice: 9000, maxAccounts: 20, maxWorkspaces: 2, maxUsers: 1, maxAccountsPerPost: 5, adaptivePosts: 100, maxPostChars: 2700, textInTokens: 500000, textOutTokens: 200000, economyImages: 12, advancedImages: 0, storageMb: 10000, premiumModels: false },
  ],
  ltds: [],
  addons: [],
  networks: [
    { key: "bs", name: "Bluesky", connect: "manual", ready: true },
    { key: "yt", name: "YouTube", connect: "oauth", ready: true },
  ],
});

const site = { origin: "https://sociopostai.com", operator: "SociopostAI", email: "support@sociopostai.com" };
const when = new Date("2026-12-23T19:00:00Z");
const art = (a: Partial<PublicArticle> = {}): PublicArticle => ({ kind: "blog", slug: "a-post", title: "A post", description: "What this post covers, in a sentence or two for search results.", body: "## One\n\nText.\n\n## Two\n\nMore.\n\n## Three\n\nEnd.", publishedAt: when, updatedAt: when, ...a });

describe("markdown", () => {
  it("escapes HTML and only keeps links to SocioPost's own pages", () => {
    const { html } = renderMarkdown("## Hi <script>x</script>\n\n[a](/app) [b](https://evil.example) [c](javascript:alert(1)) [d](https://sociopostai.com/blog/x) **bold**");
    expect(html).not.toContain("<script>");
    expect(html).toContain('<a href="/app">a</a>');
    expect(html).toContain('<a href="/blog/x">d</a>');
    expect(html).not.toContain("evil.example");
    expect(html).not.toContain("javascript:");
    expect(html).toContain("<strong>bold</strong>");
  });
  it("renders lists, headings with ids, and quotes", () => {
    const { html, headings } = renderMarkdown("# Title line\n\n### Small\n\n- a\n- b\n\n1. x\n2. y\n\n> said");
    expect(headings.map((h) => h.id)).toEqual(["title-line", "small"]);
    expect(html).toContain("<ul><li>a</li><li>b</li></ul>");
    expect(html).toContain("<ol><li>x</li><li>y</li></ol>");
    expect(html).toContain("<blockquote>");
  });
  it("makes clean slugs and safe hrefs", () => {
    expect(slugify("How to Write: One Post & Every Network!")).toBe("how-to-write-one-post-and-every-network");
    expect(safeHref("//evil.example")).toBe(null);
    expect(safeHref("/#pricing")).toBe("/#pricing");
  });
});

describe("topics", () => {
  it("walks every topic with the first angle before moving to the next angle", () => {
    const first = nextBlogTopic([]);
    expect(first.topic.key).toBe(BLOG_TOPICS[0].key);
    const done = BLOG_TOPICS.map((t) => ({ topicKey: t.key, angle: BLOG_ANGLES[0].key }));
    expect(nextBlogTopic(done).angle.key).toBe(BLOG_ANGLES[1].key);
  });
  it("every seed post covers a real topic", () => {
    for (const a of SEED_ARTICLES) expect(!!(a.kind === "news" ? newsFeature(a.topicKey) : blogTopic(a.topicKey))).toBe(true);
  });
});

describe("writer checks", () => {
  it("the first posts pass the same checks as AI-written ones", () => {
    for (const a of SEED_ARTICLES) {
      const topic = (a.kind === "news" ? newsFeature(a.topicKey) : blogTopic(a.topicKey))!;
      expect(checkDraft({ title: a.title, description: a.description, slug: a.slug, body: a.body }, a.kind, facts, topic, [])).toEqual([]);
    }
  });
  it("catches made-up numbers, statistics, hype, outside links and repeats", () => {
    const topic = blogTopic("ai-content")!;
    const body = "## Why\n\n" + "Posting is work. ".repeat(200) + "\n\nAccording to a study, 73% of people post 4,500 times. It's a game-changer. See https://evil.example";
    const p = checkDraft({ title: "A post", description: "x".repeat(130), slug: "a", body }, "blog", facts, topic, ["A post"]);
    expect(p.join(" | ")).toMatch(/numbers not in the facts: .*4500/);
    expect(p.join(" | ")).toMatch(/percentage/);
    expect(p.join(" | ")).toMatch(/studies/);
    expect(p.join(" | ")).toMatch(/hype/);
    expect(p.join(" | ")).toMatch(/another website/);
    expect(p.join(" | ")).toMatch(/repeats/);
  });
  it("tidies a draft", () => {
    const d = tidyDraft({ title: ' "Hello" ', description: "", slug: "", body: "# Hello\n\n## Part\n\nText" });
    expect(d.body.startsWith("## Part")).toBe(true);
    expect(d.slug).toBe("hello");
  });
  it("puts the facts in the system prompt and the topic in the request", () => {
    const p = buildPrompt({ kind: "news", topic: newsFeature("feature:automations")!, facts, existingTitles: ["Old"], related: [], today: "2026-12-23" });
    expect(p.system).toContain("SOCIOPOST FACTS");
    expect(p.user).toContain("Automations");
    expect(p.user).toContain("WENT LIVE ON: 2026-12-20");
  });
});

describe("writeArticle", () => {
  const seed = SEED_ARTICLES.find((a) => a.slug === "introducing-automations")!;
  const good: Draft = { title: "Automations are here", description: seed.description, slug: "automations-are-here", body: seed.body };
  const reply = (draft: unknown, stop = "end_turn") => new Response(JSON.stringify({ model: "claude-opus-5-6", stop_reason: stop, content: [{ type: "text", text: JSON.stringify(draft) }], usage: { input_tokens: 10, output_tokens: 20 } }), { status: 200 });
  const req = { kind: "news" as const, topic: newsFeature("feature:automations")!, facts, existingTitles: [], related: [], today: "2026-12-23" };

  it("returns a checked draft", async () => {
    const calls: any[] = [];
    const f = (async (_u: string, init: any) => { calls.push(JSON.parse(init.body)); return reply(good); }) as unknown as typeof fetch;
    const r = await writeArticle(req, "key", f);
    expect(r.draft.title).toBe("Automations are here");
    expect(calls[0].output_config.format.type).toBe("json_schema");
  });
  it("asks again once with the problems when a check fails", async () => {
    let n = 0;
    const f = (async () => (n++ === 0 ? reply({ ...good, body: good.body + "\n\nIt is a game-changer." }) : reply(good))) as unknown as typeof fetch;
    const r = await writeArticle(req, "key", f);
    expect(n).toBe(2);
    expect(r.inTokens).toBe(20);
  });
  it("discards a response that didn't match the schema", async () => {
    let n = 0;
    const f = (async () => (n++ === 0 ? reply({}, "schema_enforcement_failed") : reply(good))) as unknown as typeof fetch;
    await writeArticle(req, "key", f);
    expect(n).toBe(2);
  });
  it("needs a key", async () => {
    await expect(writeArticle(req, "", fetch)).rejects.toThrow(/API key/);
  });
});

describe("pages", () => {
  it("article page has canonical, structured data, contents and the AI note", () => {
    const html = renderArticlePage(art({ title: "Hello </script> world" }), [art({ slug: "other", title: "Other" })], site);
    expect(html).toContain('<link rel="canonical" href="https://sociopostai.com/blog/a-post">');
    expect(html).toContain('"@type":"BlogPosting"');
    expect(html).toContain('"@type":"BreadcrumbList"');
    expect(html).not.toContain("Hello </script>");
    expect(html).toContain("On this page");
    expect(html).toContain("drafted with AI");
    expect(html).toContain('href="/blog/other"');
  });
  it("news uses NewsArticle; index and feed list posts", () => {
    expect(renderArticlePage(art({ kind: "news" }), [], site)).toContain('"@type":"NewsArticle"');
    expect(renderIndexPage("blog", [art()], site)).toContain('href="/blog/a-post"');
    const feed = renderFeed("blog", [art({ title: "R&D" })], site);
    expect(feed).toContain("<title>R&amp;D</title>");
    expect(feed).toContain("https://sociopostai.com/blog/a-post");
  });
  it("sitemap carries lastmod when given", () => {
    expect(sitemapXml("https://sociopostai.com", [{ path: "/blog/a", changefreq: "monthly", priority: "0.6", lastmod: when }])).toContain("<lastmod>2026-12-23T19:00:00.000Z</lastmod>");
  });
  it("word counts are sane", () => {
    expect(wordCount("## A\n\nOne two three.")).toBe(4);
  });
});
