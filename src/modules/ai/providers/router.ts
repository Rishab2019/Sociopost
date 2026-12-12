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

// Default models used when a workspace brings its own key (user pays their own
// provider, so these bypass the admin-priced DB model rows). Admin-overridable
// via env where set.
const BYOK_TEXT_MODELS = {
  anthropic: { economy: "claude-3-5-haiku-latest", premium: "claude-3-5-sonnet-latest" },
  openai: { economy: "gpt-4o-mini", premium: "gpt-4o" },
  google: { economy: "gemini-2.0-flash", premium: "gemini-2.0-flash" },
};
const BYOK_IMAGE_MODELS = { openai: "gpt-image-1", google: "imagen-3.0-generate-002" };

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
 * Provider-independent routing.
 *  - "economy" is the default for ordinary generation.
 *  - "premium" is only chosen when the workspace is entitled (plan/add-on), else it
 *    degrades to economy. This is the guardrail that keeps bundle margins >50%.
 *  - Picks a model row from the DB (so rates/availability are admin-editable), then
 *    instantiates the matching provider. No key -> mock provider (app still runs).
 */

export interface ResolvedModel {
  modelKey: string;
  providerKey: string;
  inPerMTokUsd: number;
  outPerMTokUsd: number;
  perImageUsd: number;
}

// byok: a workspace's own provider keys. When present for the chosen model's
// provider, it is used instead of the platform key and usedByok is reported true
// (so the caller can skip credit metering — the user pays their provider directly).
export async function resolveTextModel(
  tier: "economy" | "premium",
  premiumAllowed: boolean,
  byok?: ByokKeys
): Promise<{ provider: TextProvider; model: ResolvedModel; usedByok: boolean }> {
  const effectiveTier = tier === "premium" && premiumAllowed ? "premium" : "economy";

  // Bring-your-own-key wins: the user pays their own provider, so we route to the
  // connected provider directly (its own default model) and skip the priced DB rows.
  const pick = activeByokText(byok);
  if (pick) {
    const modelKey = BYOK_TEXT_MODELS[pick][effectiveTier];
    const model: ResolvedModel = { modelKey, providerKey: pick, inPerMTokUsd: 0, outPerMTokUsd: 0, perImageUsd: 0 };
    const provider: TextProvider =
      pick === "anthropic" ? new AnthropicTextProvider(modelKey, byok!.anthropic)
      : pick === "openai" ? new OpenAITextProvider(modelKey, byok!.openai)
      : new GeminiTextProvider(modelKey, byok!.google);
    return { provider, model, usedByok: true };
  }

  const row = await prisma.aIModel.findFirst({
    where: { kind: "text", tier: effectiveTier, enabled: true },
    include: { provider: true },
    orderBy: { inPerMTokUsd: "asc" },
  });
  const model: ResolvedModel = row
    ? { modelKey: row.key, providerKey: row.provider.key, inPerMTokUsd: row.inPerMTokUsd, outPerMTokUsd: row.outPerMTokUsd, perImageUsd: row.perImageUsd }
    : { modelKey: env.ai.economyModel, providerKey: "mock", inPerMTokUsd: 0.15, outPerMTokUsd: 0.6, perImageUsd: 0 };

  let provider: TextProvider;
  if (model.providerKey === "anthropic" && env.ai.anthropicKey) {
    provider = new AnthropicTextProvider(model.modelKey, env.ai.anthropicKey);
  } else if (model.providerKey === "openai" && env.ai.openaiKey) {
    provider = new OpenAITextProvider(model.modelKey, env.ai.openaiKey);
  } else if (model.providerKey === "google" && env.ai.googleKey) {
    provider = new GeminiTextProvider(model.modelKey, env.ai.googleKey);
  } else {
    provider = new MockTextProvider();
  }
  return { provider, model, usedByok: false };
}

export async function resolveImageModel(
  tier: "economy" | "advanced",
  byok?: ByokKeys
): Promise<{ provider: ImageProvider; model: ResolvedModel; usedByok: boolean }> {
  // Advanced plans render at higher quality; economy plans at low cost.
  const quality: "low" | "medium" | "high" = tier === "advanced" ? "high" : "low";

  // Bring-your-own-key wins: route to the connected image provider directly.
  const pick = activeByokImage(byok);
  if (pick) {
    const modelKey = BYOK_IMAGE_MODELS[pick];
    const model: ResolvedModel = { modelKey, providerKey: pick, inPerMTokUsd: 0, outPerMTokUsd: 0, perImageUsd: 0 };
    const provider: ImageProvider =
      pick === "openai" ? new OpenAIImageProvider(modelKey, quality, byok!.openai) : new GeminiImageProvider(modelKey, byok!.google);
    return { provider, model, usedByok: true };
  }

  const row = await prisma.aIModel.findFirst({
    where: { kind: "image", tier: tier === "advanced" ? "advanced_image" : "economy", enabled: true },
    include: { provider: true },
    orderBy: { perImageUsd: "asc" },
  });
  const model: ResolvedModel = row
    ? { modelKey: row.key, providerKey: row.provider.key, inPerMTokUsd: 0, outPerMTokUsd: 0, perImageUsd: row.perImageUsd }
    : { modelKey: "mock-image", providerKey: "mock", inPerMTokUsd: 0, outPerMTokUsd: 0, perImageUsd: tier === "advanced" ? 0.06 : 0.03 };
  let provider: ImageProvider;
  if (model.providerKey === "openai" && env.ai.openaiKey) {
    provider = new OpenAIImageProvider(model.modelKey, quality, env.ai.openaiKey);
  } else if (model.providerKey === "google" && env.ai.googleKey) {
    provider = new GeminiImageProvider(model.modelKey, env.ai.googleKey);
  } else {
    provider = new MockImageProvider();
  }
  return { provider, model, usedByok: false };
}
