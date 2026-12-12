import { env } from "../../../config/env";
import { prisma } from "../../../lib/prisma";
import { AnthropicTextProvider } from "./anthropic";
import { MockImageProvider, MockTextProvider } from "./mock";
import { OpenAITextProvider } from "./openai";
import { OpenAIImageProvider } from "./openaiImage";
import { ImageProvider, TextProvider } from "./types";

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
  byok?: { anthropic?: string; openai?: string }
): Promise<{ provider: TextProvider; model: ResolvedModel; usedByok: boolean }> {
  const effectiveTier = tier === "premium" && premiumAllowed ? "premium" : "economy";
  const row = await prisma.aIModel.findFirst({
    where: { kind: "text", tier: effectiveTier, enabled: true },
    include: { provider: true },
    orderBy: { inPerMTokUsd: "asc" },
  });
  const model: ResolvedModel = row
    ? { modelKey: row.key, providerKey: row.provider.key, inPerMTokUsd: row.inPerMTokUsd, outPerMTokUsd: row.outPerMTokUsd, perImageUsd: row.perImageUsd }
    : { modelKey: env.ai.economyModel, providerKey: "mock", inPerMTokUsd: 0.15, outPerMTokUsd: 0.6, perImageUsd: 0 };

  let provider: TextProvider;
  let usedByok = false;
  if (model.providerKey === "anthropic" && (byok?.anthropic || env.ai.anthropicKey)) {
    provider = new AnthropicTextProvider(model.modelKey, byok?.anthropic || env.ai.anthropicKey);
    usedByok = !!byok?.anthropic;
  } else if (model.providerKey === "openai" && (byok?.openai || env.ai.openaiKey)) {
    provider = new OpenAITextProvider(model.modelKey, byok?.openai || env.ai.openaiKey);
    usedByok = !!byok?.openai;
  } else {
    provider = new MockTextProvider();
  }
  return { provider, model, usedByok };
}

export async function resolveImageModel(
  tier: "economy" | "advanced",
  byok?: { openai?: string }
): Promise<{ provider: ImageProvider; model: ResolvedModel; usedByok: boolean }> {
  const row = await prisma.aIModel.findFirst({
    where: { kind: "image", tier: tier === "advanced" ? "advanced_image" : "economy", enabled: true },
    include: { provider: true },
    orderBy: { perImageUsd: "asc" },
  });
  const model: ResolvedModel = row
    ? { modelKey: row.key, providerKey: row.provider.key, inPerMTokUsd: 0, outPerMTokUsd: 0, perImageUsd: row.perImageUsd }
    : { modelKey: "mock-image", providerKey: "mock", inPerMTokUsd: 0, outPerMTokUsd: 0, perImageUsd: tier === "advanced" ? 0.06 : 0.03 };
  // Advanced plans render at higher quality; economy plans at low cost.
  const quality: "low" | "medium" | "high" = tier === "advanced" ? "high" : "low";
  let provider: ImageProvider;
  let usedByok = false;
  if (model.providerKey === "openai" && (byok?.openai || env.ai.openaiKey)) {
    provider = new OpenAIImageProvider(model.modelKey, quality, byok?.openai || env.ai.openaiKey);
    usedByok = !!byok?.openai;
  } else {
    provider = new MockImageProvider();
  }
  return { provider, model, usedByok };
}
