import { prisma } from "../../lib/prisma";
import { generateText } from "../ai/ai.service";

// Default content angles used when a brand hasn't defined its own topics, so a
// week of drafts stays varied instead of repeating one theme.
const DEFAULT_ANGLES = [
  "a practical tip the audience can use today",
  "a behind-the-scenes look at how the product/service works",
  "a common myth or mistake in this space, corrected",
  "a short customer-style success story or use case",
  "a question that invites the audience to reply",
  "an announcement-style post about a feature or benefit",
  "a contrarian or opinionated take that sparks discussion",
];

export type BrandInput = {
  brandName?: string;
  description?: string;
  audience?: string;
  tone?: string;
  topics?: string[];
  networks?: string[];
  samples?: string;
  cadencePerWeek?: number;
  autoWeekly?: boolean;
};

function toArr(v: unknown): string[] {
  if (Array.isArray(v)) return v.filter((x) => typeof x === "string");
  return [];
}

// Shape a stored profile for the client (JSON columns parsed to arrays).
function shape(p: any) {
  if (!p) return null;
  return { ...p, topics: toArr(p.topics), networks: toArr(p.networks) };
}

export async function getProfile(workspaceId: string) {
  return shape(await prisma.brandProfile.findUnique({ where: { workspaceId } }));
}

export async function saveProfile(workspaceId: string, input: BrandInput) {
  const data = {
    brandName: input.brandName?.trim() || null,
    description: input.description?.trim() || null,
    audience: input.audience?.trim() || null,
    tone: input.tone?.trim() || null,
    topics: toArr(input.topics).slice(0, 20),
    networks: toArr(input.networks).slice(0, 20),
    samples: input.samples?.trim() || null,
    cadencePerWeek: Math.min(14, Math.max(1, Number(input.cadencePerWeek) || 5)),
    autoWeekly: !!input.autoWeekly,
  };
  const saved = await prisma.brandProfile.upsert({
    where: { workspaceId },
    update: data,
    create: { workspaceId, ...data },
  });
  return shape(saved);
}

// Derive a short, reusable voice summary from the brand details + any samples.
export async function analyzeVoice(workspaceId: string, userId: string) {
  const p = await prisma.brandProfile.findUnique({ where: { workspaceId } });
  if (!p) return { voiceSummary: "" };
  const prompt = [
    "You are a brand strategist. Based on the details below, write a concise brand voice guide (4-6 sentences) covering tone, vocabulary, do's and don'ts, and the kind of hooks that fit this brand. Be specific and practical. Do not use headings or bullet points.",
    `Brand: ${p.brandName || "(unnamed)"}`,
    `What they do: ${p.description || "(not provided)"}`,
    `Audience: ${p.audience || "(not provided)"}`,
    `Desired tone: ${p.tone || "(not provided)"}`,
    `Topics: ${toArr(p.topics).join(", ") || "(not provided)"}`,
    p.samples ? `Example posts / notes:\n${p.samples}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const out = await generateText({ workspaceId, userId, prompt, tier: "economy" });
  const voiceSummary = (out.text || "").trim();
  await prisma.brandProfile.update({ where: { workspaceId }, data: { voiceSummary } });
  return { voiceSummary, byok: (out as any).byok || false };
}

// Generate a week of on-brand draft posts. Each becomes a Post with status
// "draft" (so it shows in Queue → Drafts). Returns the created drafts.
export async function generateWeek(workspaceId: string, userId: string, countOverride?: number) {
  const p = await prisma.brandProfile.findUnique({ where: { workspaceId } });
  if (!p) throw new Error("No brand profile yet");

  const count = Math.min(14, Math.max(1, countOverride || p.cadencePerWeek || 5));
  const topics = toArr(p.topics);
  const networks = toArr(p.networks);
  const network = networks[0] || "social media";
  const voice = p.voiceSummary || p.tone || "clear, friendly and professional";

  const drafts: { id: string; text: string; angle: string }[] = [];
  for (let i = 0; i < count; i++) {
    const angle = topics.length ? topics[i % topics.length] : DEFAULT_ANGLES[i % DEFAULT_ANGLES.length];
    const prompt = [
      `Write ONE ${network} post for the brand "${p.brandName || "our brand"}".`,
      p.description ? `The brand: ${p.description}.` : "",
      p.audience ? `Audience: ${p.audience}.` : "",
      `Brand voice: ${voice}.`,
      `Angle for this post: ${angle}.`,
      "Keep it under ~400 characters, ready to publish, with a strong first line. Return only the post text — no preamble, no options, no quotes around it.",
    ]
      .filter(Boolean)
      .join(" ");

    let text = "";
    try {
      const out = await generateText({ workspaceId, userId, prompt, tier: "economy" });
      text = (out.text || "").trim();
    } catch {
      // If one draft fails (e.g. no credits), skip it rather than failing the batch.
      continue;
    }
    if (!text) continue;

    const post = await prisma.post.create({
      data: { workspaceId, sharedText: text, status: "draft", createdById: userId },
    });
    drafts.push({ id: post.id, text, angle });
  }

  await prisma.brandProfile.update({ where: { workspaceId }, data: { lastGeneratedAt: new Date() } });
  return { count: drafts.length, drafts };
}
