import { env } from "../../../config/env";
import { prisma } from "../../../lib/prisma";
import { MockImageProvider, MockTextProvider } from "./mock";
import { OpenAITextProvider } from "./openai";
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

export async function resolveTextModel(tier: "economy" | "premium", premiumAllowed: boolean): Promise<{ provider: TextProvider; model: ResolvedModel }> {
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
  if (model.providerKey === "openai" && env.ai.openaiKey) provider = new OpenAITextProvider(model.modelKey);
  else provider = new MockTextProvider();
  return { provider, model };
}

export async function resolveImageModel(tier: "economy" | "advanced"): Promise<{ provider: ImageProvider; model: ResolvedModel }> {
  const row = await prisma.aIModel.findFirst({
    where: { kind: "image", tier: tier === "advanced" ? "advanced_image" : "economy", enabled: true },
    include: { provider: true },
    orderBy: { perImageUsd: "asc" },
  });
  const model: ResolvedModel = row
    ? { modelKey: row.key, providerKey: row.provider.key, inPerMTokUsd: 0, outPerMTokUsd: 0, perImageUsd: row.perImageUsd }
    : { modelKey: "mock-image", providerKey: "mock", inPerMTokUsd: 0, outPerMTokUsd: 0, perImageUsd: tier === "advanced" ? 0.06 : 0.03 };
  // Only the mock image provider ships here; real ones (FLUX/Ideogram/Imagen) slot in the same way.
  return { provider: new MockImageProvider(), model };
}
