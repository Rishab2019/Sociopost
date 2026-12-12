import { prisma } from "../../lib/prisma";
import * as credits from "../credits/credits.service";
import { getWorkspaceKeys } from "./byok.service";
import { resolveImageModel, resolveTextModel } from "./providers/router";
import { estimateTokens } from "./providers/types";

/**
 * Generate text with full credit accounting:
 *   estimate -> reserve -> call provider -> finalize(actual) -> log.
 * On failure the reservation is released so a failed call never costs the user.
 */
export async function generateText(params: {
  workspaceId: string;
  userId: string;
  prompt: string;
  system?: string;
  tier?: "economy" | "premium";
}) {
  const { workspaceId, userId, prompt, system } = params;

  const ent = await prisma.entitlement.findUnique({ where: { workspaceId } });
  const premiumAllowed = !!ent?.premiumModels;
  // The effective tier is what the user actually gets: premium only if their plan
  // allows it. Credits are then drawn from the matching budget.
  const effTier: "economy" | "premium" = params.tier === "premium" && premiumAllowed ? "premium" : "economy";
  const byok = await getWorkspaceKeys(workspaceId);
  const { provider, model, usedByok } = await resolveTextModel(effTier, premiumAllowed, byok);

  // Bring-your-own-key: the workspace's own key powers this generation, so no
  // platform credits are reserved or consumed (the user pays their provider).
  if (usedByok) {
    const result = await provider.generateText({ prompt, system, maxTokens: 800 });
    const inT = result.inTokens || estimateTokens(prompt) + (system ? estimateTokens(system) : 0);
    const outT = result.outTokens || estimateTokens(result.text);
    await prisma.aIUsageLog.create({
      data: { workspaceId, userId, providerKey: model.providerKey, modelKey: model.modelKey, kind: "text", inTokens: inT, outTokens: outT, providerCostUsd: 0, providerReqId: result.providerReqId, status: "ok" },
    });
    return { text: result.text, usage: { inTokens: inT, outTokens: outT }, model: model.modelKey, byok: true };
  }

  // Reserve a conservative estimate up front, from the effective tier's budget.
  const est = { textIn: BigInt(estimateTokens(prompt) + (system ? estimateTokens(system) : 0) + 40), textOut: 800n };
  const { reservationId } = await credits.reserveText(workspaceId, est, userId, effTier);

  try {
    const result = await provider.generateText({ prompt, system, maxTokens: 800 });
    const actual = { textIn: BigInt(result.inTokens || Number(est.textIn)), textOut: BigInt(result.outTokens || estimateTokens(result.text)) };
    await credits.finalizeText(reservationId, est, actual, userId);

    const providerCostUsd =
      (Number(actual.textIn) / 1_000_000) * model.inPerMTokUsd +
      (Number(actual.textOut) / 1_000_000) * model.outPerMTokUsd;

    await prisma.aIUsageLog.create({
      data: {
        workspaceId, userId, providerKey: model.providerKey, modelKey: model.modelKey, kind: "text",
        inTokens: Number(actual.textIn), outTokens: Number(actual.textOut), providerCostUsd,
        providerReqId: result.providerReqId, status: "ok",
      },
    });
    return { text: result.text, usage: { inTokens: Number(actual.textIn), outTokens: Number(actual.textOut) }, model: model.modelKey };
  } catch (err) {
    await credits.releaseText(reservationId, est, userId);
    await prisma.aIUsageLog.create({
      data: { workspaceId, userId, providerKey: model.providerKey, modelKey: model.modelKey, kind: "text", status: "failed" },
    });
    throw err;
  }
}

export async function generateImage(params: {
  workspaceId: string;
  userId: string;
  prompt: string;
  tier?: "economy" | "advanced";
}) {
  const { workspaceId, userId, prompt } = params;
  const tier = params.tier ?? "economy";
  const byok = await getWorkspaceKeys(workspaceId);
  const { provider, model, usedByok } = await resolveImageModel(tier, byok);

  // Bring-your-own-key: no platform image credit consumed (the user pays OpenAI).
  if (usedByok) {
    const result = await provider.generateImage({ prompt });
    await prisma.aIUsageLog.create({
      data: { workspaceId, userId, providerKey: model.providerKey, modelKey: model.modelKey, kind: "image", images: 1, providerCostUsd: 0, providerReqId: result.providerReqId, status: "ok" },
    });
    return { url: result.url, model: model.modelKey, byok: true };
  }

  // Consume the image credit first; if it throws 402 the caller surfaces the upgrade flow.
  await credits.consumeImage(workspaceId, tier, 1, userId);
  try {
    const result = await provider.generateImage({ prompt });
    await prisma.aIUsageLog.create({
      data: { workspaceId, userId, providerKey: model.providerKey, modelKey: model.modelKey, kind: "image", images: 1, providerCostUsd: model.perImageUsd, providerReqId: result.providerReqId, status: "ok" },
    });
    return { url: result.url, model: model.modelKey };
  } catch (err) {
    // Refund the image credit since no billable image was produced.
    await credits.grant(workspaceId, tier === "advanced" ? { advancedImages: 1 } : { economyImages: 1 }, "grant", "system:refund");
    throw err;
  }
}
