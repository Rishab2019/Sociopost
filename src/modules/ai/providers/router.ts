import { env } from "../../../config/env";
import { prisma } from "../../../lib/prisma";
import { AnthropicTextProvider } from "./anthropic";
import { GeminiTextProvider } from "./gemini";
import { GeminiImageProvider } from "./geminiImage";
import { MockImageProvider, MockTextProvider } from "./mock";
import { OpenAITextProvider } from "./openai";
import { OpenAIImageProvider } from "./openaiImage";
import { ImageProvider, TextProvider } from "./types";

export type ByokKeys = { anthropic?: string; openai?: string; google?: string };

// Models used when a workspace brings its own key. The user pays their own
// provider, so these bypass the admin-priced DB model rows. All are current,
// supported models (checked against each provider's model and deprecation pages
// in Dec 2026). An Anthropic (Claude) key can only write text: Claude has no
// image model, so images need an OpenAI or Google key.
export const BYOK_TEXT_MODELS = {
  anthropic: { economy: "claude-haiku-5-5", premium: "claude-sonnet-5-5" },
  openai: { economy: "gpt-6-luna", premium: "gpt-5.4-mini" },
  google: { economy: "gemini-3.5-flash-lite", premium: "gemini-3.6-flash" },
};
export const BYOK_IMAGE_MODELS = { openai: "gpt-image-2.5-sunburst", google: "gemini-nano-banana-2.1" };

// Which connected key wins when several are present (shared with getBalances so
// the UI badge names the same active provider).
export function activeByokText(byok?: ByokKeys): "anthropic" | "openai" | "google" | null {
  if (byok?.anthropic) return "anthropic";
  if (byok?.openai) return "openai";
  if (byok?.google) return "google";
  return null;
}
export function activeByokImage(byok?: ByokKeys): "openai" | "google" | null {
  if (byok?.openai) return "openai";
  if (byok?.google) return "google";
  return null;
}

/**
 * Provider-independent routing. Two sources of AI, used in this order by
 * ai.service:
 *  1. SocioPost's own AI, drawn from the plan's included monthly allowance.
 *     "premium" is only used when the plan includes it (keeps margins >50%).
 *  2. The workspace's own key (Claude, ChatGPT or Gemini), once the allowance
 *     runs out, or straight away for premium when the plan doesn't include it.
 *     Unlimited and unmetered: the user pays their provider.
 * Keys belong to the workspace, so one key covers every brand in it.
 */

export interface ResolvedModel {
  modelKey: string;
  providerKey: string;
  inPerMTokUsd: number;
  outPerMTokUsd: number;
  perImageUsd: number;
}

function textProvider(providerKey: string, modelKey: string, apiKey?: string): TextProvider | null {
  if (!apiKey) return null;
  if (providerKey === "anthropic") return new AnthropicTextProvider(modelKey, apiKey);
  if (providerKey === "openai") return new OpenAITextProvider(modelKey, apiKey);
  if (providerKey === "google") return new GeminiTextProvider(modelKey, apiKey);
  return null;
}

function imageProvider(providerKey: string, modelKey: string, quality: "low" | "medium" | "high", apiKey?: string): ImageProvider | null {
  if (!apiKey) return null;
  if (providerKey === "openai") return new OpenAIImageProvider(modelKey, quality, apiKey);
  if (providerKey === "google") return new GeminiImageProvider(modelKey, apiKey);
  return null;
}

/**
 * The workspace's own text key, if one is connected. The tier here is what the
 * request asked for: on their own key the user pays the provider, so a premium
 * request gets that provider's better model even without premium on their plan.
 */
export function resolveByokText(
  tier: "economy" | "premium",
  byok?: ByokKeys
): { provider: TextProvider; model: ResolvedModel } | null {
  const pick = activeByokText(byok);
  if (!pick) return null;
  const modelKey = BYOK_TEXT_MODELS[pick][tier];
  const provider = textProvider(pick, modelKey, byok![pick]);
  if (!provider) return null;
  return { provider, model: { modelKey, providerKey: pick, inPerMTokUsd: 0, outPerMTokUsd: 0, perImageUsd: 0 } };
}

/**
 * SocioPost's own AI (platform keys, metered against the plan's included
 * allowance). Picks the cheapest enabled DB model row for the tier so rates are
 * admin-editable. isMock is true when no platform key is set for that provider.
 */
export async function resolvePlatformText(
  tier: "economy" | "premium"
): Promise<{ provider: TextProvider; model: ResolvedModel; isMock: boolean }> {
  const row = await prisma.aIModel.findFirst({
    where: { kind: "text", tier, enabled: true },
    include: { provider: true },
    orderBy: { inPerMTokUsd: "asc" },
  });
  const model: ResolvedModel = row
    ? { modelKey: row.key, providerKey: row.provider.key, inPerMTokUsd: row.inPerMTokUsd, outPerMTokUsd: row.outPerMTokUsd, perImageUsd: row.perImageUsd }
    : { modelKey: env.ai.economyModel, providerKey: "mock", inPerMTokUsd: 0.15, outPerMTokUsd: 0.6, perImageUsd: 0 };
  const platformKey =
    model.providerKey === "anthropic" ? env.ai.anthropicKey
    : model.providerKey === "openai" ? env.ai.openaiKey
    : model.providerKey === "google" ? env.ai.googleKey
    : "";
  const real = textProvider(model.providerKey, model.modelKey, platformKey);
  return { provider: real ?? new MockTextProvider(), model, isMock: !real };
}

// Advanced plans render at higher quality; economy plans at low cost.
function imageQuality(tier: "economy" | "advanced"): "low" | "medium" | "high" {
  return tier === "advanced" ? "high" : "low";
}

/** The workspace's own image key (OpenAI or Google), if one is connected. */
export function resolveByokImage(
  tier: "economy" | "advanced",
  byok?: ByokKeys
): { provider: ImageProvider; model: ResolvedModel } | null {
  const pick = activeByokImage(byok);
  if (!pick) return null;
  const modelKey = BYOK_IMAGE_MODELS[pick];
  const provider = imageProvider(pick, modelKey, imageQuality(tier), byok![pick]);
  if (!provider) return null;
  return { provider, model: { modelKey, providerKey: pick, inPerMTokUsd: 0, outPerMTokUsd: 0, perImageUsd: 0 } };
}

/** SocioPost's own image model, metered against the plan's included images. */
export async function resolvePlatformImage(
  tier: "economy" | "advanced"
): Promise<{ provider: ImageProvider; model: ResolvedModel; isMock: boolean }> {
  const row = await prisma.aIModel.findFirst({
    where: { kind: "image", tier: tier === "advanced" ? "advanced_image" : "economy", enabled: true },
    include: { provider: true },
    orderBy: { perImageUsd: "asc" },
  });
  const model: ResolvedModel = row
    ? { modelKey: row.key, providerKey: row.provider.key, inPerMTokUsd: 0, outPerMTokUsd: 0, perImageUsd: row.perImageUsd }
    : { modelKey: "mock-image", providerKey: "mock", inPerMTokUsd: 0, outPerMTokUsd: 0, perImageUsd: tier === "advanced" ? 0.06 : 0.03 };
  const platformKey = model.providerKey === "openai" ? env.ai.openaiKey : model.providerKey === "google" ? env.ai.googleKey : "";
  const real = imageProvider(model.providerKey, model.modelKey, imageQuality(tier), platformKey);
  return { provider: real ?? new MockImageProvider(), model, isMock: !real };
}
