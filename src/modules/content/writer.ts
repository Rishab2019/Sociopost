// Writes one News or Blog article with Claude, from SocioPost's own product facts.
// The prompt rules and the checks below follow Google's guidance on helpful,
// people-first content and on AI-written pages: original, specific, accurate,
// no made-up numbers, people or claims, descriptive titles, and an honest note
// on how the page was made (the page template adds that note).

import { plainText, slugify, wordCount } from "./markdown";
import type { NewsFeature, Topic } from "./topics";

export type ArticleKind = "news" | "blog";

export interface Draft {
  title: string;
  description: string;
  slug: string;
  body: string;
}

export interface WriteRequest {
  kind: ArticleKind;
  topic: Topic | NewsFeature;
  /** Blog only: how to approach the topic this time. */
  angle?: { key: string; brief: string };
  /** The live product facts (support/knowledge.ts buildFacts). */
  facts: string;
  /** Titles already on the site, so nothing is repeated. */
  existingTitles: string[];
  /** Published posts the article may link to. */
  related: { title: string; path: string }[];
  /** Extra notes from an admin who asked for this post (trusted). */
  adminNotes?: string;
  today: string; // YYYY-MM-DD
}

const BANNED_PHRASES = [
  "game-changer", "game changer", "revolutionize", "revolutionise", "unlock the power", "seamless", "seamlessly",
  "in today's fast-paced", "in today’s fast-paced", "elevate your", "supercharge", "skyrocket", "dive into", "delve",
  "look no further", "the ultimate guide", "unleash", "best-in-class", "cutting-edge", "world-class",
];

export const WRITER_RULES = `You write articles for SocioPost's own website (sociopostai.com): the News section, which introduces new SocioPost features, and the Blog, which explains one SocioPost tool at a time and how it helps people who post on social media.

Accuracy (most important):
- Everything you say about SocioPost must come from SOCIOPOST FACTS below. If the facts don't say it, leave it out. Never invent features, numbers, prices, limits, dates, integrations, customers, results or plans for the future.
- Prices, limits and plan names must match the facts exactly. If something is "coming soon" in the facts, say so and give no date.
- General advice about social media must be well-established common practice, stated without statistics. Never cite studies, surveys, percentages, "experts" or data you don't have.
- No testimonials, quotes, customer names, case studies or reviews. An example person must be clearly described as an example ("Say you run a small bakery...").
- Don't name or compare other companies' products.
- Don't link to other websites. You may link, in Markdown, to /app (sign up or open the app), /#pricing (plans) and the related posts listed below, by their exact path. No other links.

Writing:
- Write for people, not search engines: answer what a reader actually wants to know, with concrete steps and examples, so they don't need to look anywhere else.
- Plain, specific, friendly words. Short paragraphs (2 to 4 sentences). Active voice. Address the reader as "you" and SocioPost as "SocioPost" or "we".
- No hype. Never use these words or phrases: ${BANNED_PHRASES.join(", ")}.
- Don't repeat the title as a heading. Use "## " for section headings and "### " for sub-headings. Use "- " or "1. " lists for steps and options. Bold sparingly.
- The title is descriptive, says what the reader gets, contains the words someone would search for, and is at most 65 characters. No clickbait, no colons followed by marketing lines, no year.
- The description is one or two sentences, 110 to 155 characters, saying what the page covers. It is used as the meta description.
- The slug is 3 to 7 lowercase words joined by hyphens.
- Don't reuse or closely reword any title in EXISTING TITLES.`;

export const NEWS_SHAPE = `This is a NEWS article: introduce one SocioPost feature the way a careful product company announces something new. Calm and confident, concrete, about what it lets you do, not about how impressive it is.
Shape (350 to 600 words):
- First paragraph: what is new, what it lets you do, who it's for, and that it is available now (it went live on the date given).
- "## What it does": the feature in plain words, with the details from the facts.
- "## How to use it": numbered steps in the app, using the place it lives.
- "## Who gets it": which plans include it, exactly as the facts say (or that every plan does, if the facts say so).
- A closing line with a link to /app to try it.`;

export const BLOG_SHAPE = `This is a BLOG article about one SocioPost tool and how it helps.
Shape (700 to 1,100 words):
- An opening paragraph that names the reader's problem and says what they'll learn. No throat-clearing.
- 4 to 6 "## " sections that follow the angle below, with at least one numbered list of steps in SocioPost.
- A "## Questions people ask" section with 2 or 3 "### " questions and short, honest answers from the facts.
- A short closing paragraph saying where the tool is in the app, with a link to /app (and /#pricing if you mention plans).
- Link to 1 or 2 of the related posts where they genuinely help, if any are listed.`;

export function buildPrompt(req: WriteRequest): { system: string; user: string } {
  const system = `${WRITER_RULES}\n\nSOCIOPOST FACTS (today, ${req.today})\n${req.facts}`;
  const t = req.topic as NewsFeature;
  const lines = [
    req.kind === "news" ? NEWS_SHAPE : BLOG_SHAPE,
    "",
    `TOPIC: ${t.name}`,
    `WHAT IT COVERS: ${t.focus}`,
    `WHO IT HELPS MOST: ${t.audience}`,
    `WHERE IT IS IN THE APP: ${t.where}`,
  ];
  if (req.kind === "news" && t.launched) lines.push(`WENT LIVE ON: ${t.launched}`);
  if (req.kind === "blog" && req.angle) lines.push(`ANGLE: ${req.angle.brief}`);
  if (req.adminNotes) lines.push(`NOTES FROM THE SOCIOPOST TEAM (follow them, still only stating facts): ${req.adminNotes}`);
  lines.push("", "EXISTING TITLES:", ...(req.existingTitles.length ? req.existingTitles.map((x) => `- ${x}`) : ["- (none yet)"]));
  lines.push("", "RELATED POSTS YOU MAY LINK TO:", ...(req.related.length ? req.related.map((r) => `- ${r.title}: ${r.path}`) : ["- (none yet)"]));
  lines.push("", "Return the article as JSON with title, description, slug and body (the body in Markdown).");
  return { system, user: lines.join("\n") };
}

export const DRAFT_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string" },
    description: { type: "string" },
    slug: { type: "string" },
    body: { type: "string" },
  },
  required: ["title", "description", "slug", "body"],
  additionalProperties: false,
} as const;

/** Numbers (with $ and % kept apart) that appear in a text. */
function numbersIn(text: string): string[] {
  return (text.match(/\d[\d,]*(?:\.\d+)?/g) || []).map((n) => n.replace(/,/g, ""));
}

/**
 * Checks a draft before it can be published. Returns the problems found (empty
 * means it passed). Numbers must come from the facts or the topic (small counts
 * like "3 steps" are fine), and so on.
 */
export function checkDraft(d: Draft, kind: ArticleKind, facts: string, topic: Topic | NewsFeature, existingTitles: string[]): string[] {
  const problems: string[] = [];
  if (!d.title || d.title.length > 80) problems.push("title missing or longer than 80 characters");
  if (!d.description || d.description.length < 60 || d.description.length > 200) problems.push("description should be 110 to 155 characters");
  const words = wordCount(d.body);
  const [min, max] = kind === "news" ? [250, 900] : [550, 1600];
  if (words < min || words > max) problems.push(`body is ${words} words (expected ${min} to ${max})`);
  if (!/^##\s/m.test(d.body)) problems.push("body has no ## sections");
  if (/<\s*\/?\s*[a-z][^>]*>/i.test(d.body)) problems.push("body contains HTML");

  const all = `${d.title}\n${d.description}\n${d.body}`;
  const lower = all.toLowerCase();
  const banned = BANNED_PHRASES.filter((p) => lower.includes(p));
  if (banned.length) problems.push(`uses hype words: ${banned.join(", ")}`);
  if (/https?:\/\/(?!(?:www\.)?sociopostai\.com)/i.test(all)) problems.push("links to another website");
  if (/%/.test(all) && !/%/.test(facts)) problems.push("uses a percentage the facts don't give");
  if (/\b(according to|a (?:recent )?study|survey(?:s)? (?:shows?|found)|research (?:shows?|finds?)|statistics show)\b/i.test(all)) problems.push("cites studies or statistics");

  const known = new Set([...numbersIn(facts), ...numbersIn(`${topic.focus} ${(topic as NewsFeature).launched || ""}`)]);
  const unknown = [...new Set(numbersIn(all))].filter((n) => {
    const v = Number(n);
    if (known.has(n)) return false;
    if (Number.isInteger(v) && v >= 0 && v <= 12) return false; // small counts: "3 steps", "2 brands"
    if (/^20\d\d$/.test(n)) return false; // a year
    return true;
  });
  if (unknown.length) problems.push(`numbers not in the facts: ${unknown.slice(0, 8).join(", ")}`);

  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  if (existingTitles.some((t) => norm(t) === norm(d.title))) problems.push("title repeats an existing post");
  return problems;
}

/** Tidies a draft: trims, removes a leading "# Title" line, makes a clean slug. */
export function tidyDraft(d: Draft): Draft {
  let body = (d.body || "").replace(/\r\n?/g, "\n").trim();
  const firstLine = body.split("\n")[0] || "";
  if (/^#\s+/.test(firstLine)) body = body.slice(firstLine.length).trim();
  const title = (d.title || "").replace(/\s+/g, " ").trim().replace(/^["']|["']$/g, "");
  const description = (d.description || plainText(body).slice(0, 150)).replace(/\s+/g, " ").trim();
  return { title, description, slug: slugify(d.slug || title, 60), body };
}

// ---- The Claude call ----

export function contentModel(): string {
  return (process.env.CONTENT_AI_MODEL || "claude-opus-5-6").trim();
}

export interface WriteResult {
  draft: Draft;
  model: string;
  inTokens: number;
  outTokens: number;
}

async function callClaude(apiKey: string, model: string, system: string, messages: { role: "user" | "assistant"; content: string }[], fetchImpl: typeof fetch, withFallbacks: boolean): Promise<any> {
  const headers: Record<string, string> = { "Content-Type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" };
  const body: Record<string, unknown> = {
    model,
    max_tokens: 16000,
    system,
    messages,
    output_config: { effort: "medium", format: { type: "json_schema", schema: DRAFT_SCHEMA } },
  };
  if (withFallbacks) {
    // If the model declines, Anthropic re-runs the request on a fallback model.
    headers["anthropic-beta"] = "server-side-fallback-2026-07-01";
    body.fallbacks = "default";
  }
  const res = await fetchImpl("https://api.anthropic.com/v1/messages", { method: "POST", headers, body: JSON.stringify(body), signal: AbortSignal.timeout(240_000) });
  const text = await res.text();
  if (!res.ok) {
    const err = new Error(`Anthropic error ${res.status}: ${text.slice(0, 300)}`) as Error & { status?: number; body?: string };
    err.status = res.status;
    err.body = text;
    throw err;
  }
  return JSON.parse(text);
}

function parseDraft(data: any): Draft | null {
  if (!data || data.stop_reason !== "end_turn") return null;
  const blocks = Array.isArray(data.content) ? data.content.filter((b: any) => b.type === "text") : [];
  const last = blocks[blocks.length - 1];
  if (!last) return null;
  try {
    const j = JSON.parse(last.text);
    if (typeof j.title !== "string" || typeof j.body !== "string") return null;
    return { title: j.title, description: String(j.description || ""), slug: String(j.slug || ""), body: j.body };
  } catch {
    return null;
  }
}

/**
 * Writes one article. Tries once, and if the checks find problems, asks Claude
 * to fix exactly those once more. Throws when no acceptable article comes back.
 */
export async function writeArticle(req: WriteRequest, apiKey: string, fetchImpl: typeof fetch = fetch): Promise<WriteResult> {
  if (!apiKey) throw new Error("No Anthropic API key is set (ANTHROPIC_API_KEY), so articles can't be written automatically.");
  const model = contentModel();
  const { system, user } = buildPrompt(req);
  const messages: { role: "user" | "assistant"; content: string }[] = [{ role: "user", content: user }];
  let inTokens = 0;
  let outTokens = 0;
  let withFallbacks = true;
  let lastProblems: string[] = ["no article returned"];
  for (let attempt = 0; attempt < 2; attempt++) {
    let data: any;
    try {
      data = await callClaude(apiKey, model, system, messages, fetchImpl, withFallbacks);
    } catch (e: any) {
      // An account or model without server-side fallbacks: try again without them.
      if (withFallbacks && e?.status === 400 && /fallback/i.test(String(e.body || ""))) {
        withFallbacks = false;
        data = await callClaude(apiKey, model, system, messages, fetchImpl, false);
      } else throw e;
    }
    inTokens += Number(data?.usage?.input_tokens || 0);
    outTokens += Number(data?.usage?.output_tokens || 0);
    if (data?.stop_reason === "refusal") throw new Error("The AI model declined to write this article.");
    const raw = parseDraft(data);
    if (!raw) {
      lastProblems = [`no usable article (stop reason ${data?.stop_reason || "unknown"})`];
      continue; // schema_enforcement_failed or cut short: discard and ask again
    }
    const draft = tidyDraft(raw);
    const problems = checkDraft(draft, req.kind, req.facts, req.topic, req.existingTitles);
    if (!problems.length) return { draft, model: String(data.model || model), inTokens, outTokens };
    lastProblems = problems;
    // A fresh request (not a replayed conversation) with the draft and what to fix.
    messages.splice(0, messages.length, {
      role: "user",
      content: `${user}\n\nA first draft of this article is below. Fix these problems and return the whole corrected article as JSON:\n- ${problems.join("\n- ")}\n\nFIRST DRAFT:\n${JSON.stringify(raw)}`,
    });
  }
  throw new Error(`The article didn't pass the checks: ${lastProblems.join("; ")}`);
}
