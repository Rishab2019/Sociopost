import { Router } from "express";
import { z } from "zod";
import { authGuard, workspaceGuard } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { aiLimiter } from "../../middleware/rateLimit";
import { getBalances } from "../credits/credits.service";
import { generateImage, generateText } from "./ai.service";
import { listKeys, removeKey, setKey, AiProvider } from "./byok.service";
import { fitToLimit, linkImage, postFromUrl } from "./fromUrl.service";
import { ADAPT_SYSTEM, adaptPrompt, maxCharsFor, networkKey, styleLine } from "./networkStyle";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../middleware/error";

export const aiRouter = Router();
aiRouter.use(authGuard, workspaceGuard);

aiRouter.get("/credits", async (req, res) => {
  res.json(await getBalances(req.workspaceId!));
});

// --- Bring-your-own-key: connect/disconnect the workspace's own provider keys ---
aiRouter.get("/keys", async (req, res) => {
  res.json(await listKeys(req.workspaceId!));
});

const keySchema = z.object({ provider: z.enum(["anthropic", "openai", "google"]), apiKey: z.string().min(1) });
aiRouter.put("/keys", validate(keySchema), async (req, res) => {
  const b = req.body as z.infer<typeof keySchema>;
  res.json(await setKey(req.workspaceId!, b.provider as AiProvider, b.apiKey));
});

aiRouter.delete("/keys/:provider", async (req, res) => {
  res.json(await removeKey(req.workspaceId!, req.params.provider as AiProvider));
});

const textSchema = z.object({
  prompt: z.string().min(1),
  system: z.string().optional(),
  tier: z.enum(["economy", "premium"]).optional(),
  network: z.string().max(40).optional(), // platform key or name: adds that network's style
});

// 402 here is the signal the client turns into the "Upgrade to continue" popup.
aiRouter.post("/text", aiLimiter, validate(textSchema), async (req, res) => {
  const b = req.body as z.infer<typeof textSchema>;
  const style = styleLine(b.network);
  const prompt = style ? `${b.prompt}\n\n${style}` : b.prompt;
  const out = await generateText({ workspaceId: req.workspaceId!, userId: req.userId!, prompt, system: b.system, tier: b.tier });
  res.json(out);
});

const imageSchema = z.object({ prompt: z.string().min(1), tier: z.enum(["economy", "advanced"]).optional() });

aiRouter.post("/image", aiLimiter, validate(imageSchema), async (req, res) => {
  const b = req.body as z.infer<typeof imageSchema>;
  const out = await generateImage({ workspaceId: req.workspaceId!, userId: req.userId!, prompt: b.prompt, tier: b.tier });
  res.json(out);
});

// --- Adaptive posts: rewrite one post for each network it goes to ---
// One AI call per network (each uses the plan's AI allowance like any AI post).
// If the allowance runs out partway, the networks already done are returned.
const adaptSchema = z.object({
  text: z.string().trim().min(1).max(10000),
  platforms: z.array(z.string().max(4)).min(1).max(25),
  tone: z.string().max(30).optional(),
  tier: z.enum(["economy", "premium"]).optional(),
});
aiRouter.post("/adapt", aiLimiter, validate(adaptSchema), async (req, res) => {
  const b = req.body as z.infer<typeof adaptSchema>;
  const keys = [...new Set(b.platforms.map((p) => networkKey(p)).filter((k): k is string => Boolean(k)))];
  if (!keys.length) throw new AppError(400, "Pick at least one network to adapt for");
  const ent = await prisma.entitlement.findUnique({ where: { workspaceId: req.workspaceId! }, select: { maxPostChars: true } });
  const variants: { platform: string; text: string; maxChars: number }[] = [];
  let stopped: string | null = null;
  for (const key of keys) {
    const max = maxCharsFor(key, ent?.maxPostChars ?? null);
    try {
      const out = await generateText({ workspaceId: req.workspaceId!, userId: req.userId!, system: ADAPT_SYSTEM, prompt: adaptPrompt(key, b.text, b.tone, max), tier: b.tier });
      variants.push({ platform: key, text: fitToLimit(out.text || "", max), maxChars: max });
    } catch (e: any) {
      if (!variants.length) throw e; // nothing done yet: let the client show the usual message (402 = upgrade)
      stopped = e?.message || "AI stopped partway";
      break;
    }
  }
  res.json({ variants, stopped });
});

// --- Write a post from a website link ---
// Reads the page on the server (public addresses only, see lib/safeFetch), then
// writes one post through the same metered AI text path as /text.
const fromUrlSchema = z.object({
  url: z.string().trim().min(1).max(2048),
  network: z.string().max(40).optional(),
  tone: z.string().max(30).optional(),
  tier: z.enum(["economy", "premium"]).optional(),
  maxChars: z.number().int().min(50).max(10000).optional(),
  includeLink: z.boolean().optional(),
  notes: z.string().max(300).optional(),
});

aiRouter.post("/from-url", aiLimiter, validate(fromUrlSchema), async (req, res) => {
  const b = req.body as z.infer<typeof fromUrlSchema>;
  res.json(await postFromUrl({ workspaceId: req.workspaceId!, userId: req.userId!, ...b }));
});

// The page's own image (og:image), fetched safely and handed back as a data URL
// so the composer can compress and attach it like any uploaded image. No AI is used.
const linkImageSchema = z.object({ url: z.string().trim().min(1).max(2048) });
aiRouter.post("/link-image", aiLimiter, validate(linkImageSchema), async (req, res) => {
  res.json(await linkImage((req.body as z.infer<typeof linkImageSchema>).url));
});
