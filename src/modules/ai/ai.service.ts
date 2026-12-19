import { prisma } from "../../lib/prisma";
import { isAdminWorkspace, isFreePlan } from "../../lib/freePlan";
import { AppError } from "../../middleware/error";
import * as credits from "../credits/credits.service";
import { getWorkspaceKeys } from "./byok.service";
import {
  resolveByokImage,
  resolveByokText,
  resolvePlatformImage,
  resolvePlatformText,
  ResolvedModel,
} from "./providers/router";
import { ImageProvider, TextProvider, estimateTokens } from "./providers/types";

// Every plan includes a monthly allowance of SocioPost's own AI (text and images).
// A workspace can also connect its own Claude, ChatGPT or Gemini key. The
// included allowance is used first; once it runs out, the workspace's own key
// takes over, unlimited and billed by their provider. One key covers every brand
// in the workspace.

function outOfCredit(err: unknown): boolean {
  return err instanceof AppError && err.status === 402;
}

async function runByokText(
  ctx: { workspaceId: string; userId: string; prompt: string; system?: string },
  r: { provider: TextProvider; model: ResolvedModel }
) {
  const { workspaceId, userId, prompt, system } = ctx;
  const result = await r.provider.generateText({ prompt, system, maxTokens: 800 });
  const inT = result.inTokens || estimateTokens(prompt) + (system ? estimateTokens(system) : 0);
  const outT = result.outTokens || estimateTokens(result.text);
  await prisma.aIUsageLog.create({
    data: { workspaceId, userId, providerKey: r.model.providerKey, modelKey: r.model.modelKey, kind: "text", inTokens: inT, outTokens: outT, providerCostUsd: 0, providerReqId: result.providerReqId, status: "ok" },
  });
  return { text: result.text, usage: { inTokens: inT, outTokens: outT }, model: r.model.modelKey, byok: true };
}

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
  const ctx = { workspaceId, userId, prompt, system };

  const ent = await prisma.entitlement.findUnique({ where: { workspaceId } });
  // Admins get premium AI too, free.
  const premiumAllowed = !!ent?.premiumModels || (await isAdminWorkspace(workspaceId));
  const wantPremium = params.tier === "premium";
  // The tier drawn from the included allowance: premium only if the plan has it.
  const effTier: "economy" | "premium" = wantPremium && premiumAllowed ? "premium" : "economy";
  const byok = resolveByokText(wantPremium ? "premium" : "economy", await getWorkspaceKeys(workspaceId));

  // Premium asked for but not on the plan: the user's own key can give it.
  if (wantPremium && !premiumAllowed && byok) return runByokText(ctx, byok);

  const { provider, model, isMock } = await resolvePlatformText(effTier);
  // No platform key configured (dev / self-hosted): a connected key is better than placeholder text.
  if (isMock && byok) return runByokText(ctx, byok);

  // Reserve a conservative estimate up front, from the effective tier's budget.
  const est = { textIn: BigInt(estimateTokens(prompt) + (system ? estimateTokens(system) : 0) + 40), textOut: 800n };
  let reservationId: string;
  try {
    ({ reservationId } = await credits.reserveText(workspaceId, est, userId, effTier));
  } catch (err) {
    // Included allowance used up: carry on with the user's own key if they have one.
    if (outOfCredit(err) && byok) return runByokText(ctx, byok);
    if (outOfCredit(err) && (await isFreePlan(workspaceId))) {
      throw new AppError(402, "AI writing comes with paid plans. Upgrade to write posts with AI, or connect your own Claude, ChatGPT or Gemini key. You can still write and publish your own posts.");
    }
    if (outOfCredit(err)) {
      throw new AppError(402, `${(err as Error).message}. Add AI posts, or connect your own Claude, ChatGPT or Gemini key for unlimited writing.`);
    }
    throw err;
  }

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

async function runByokImage(
  ctx: { workspaceId: string; userId: string; prompt: string },
  r: { provider: ImageProvider; model: ResolvedModel }
) {
  const { workspaceId, userId, prompt } = ctx;
  const result = await r.provider.generateImage({ prompt });
  await prisma.aIUsageLog.create({
    data: { workspaceId, userId, providerKey: r.model.providerKey, modelKey: r.model.modelKey, kind: "image", images: 1, providerCostUsd: 0, providerReqId: result.providerReqId, status: "ok" },
  });
  return { url: result.url, model: r.model.modelKey, byok: true };
}

/** Free = the "free" plan, or no plan and no lifetime tier. */

export async function generateImage(params: {
  workspaceId: string;
  userId: string;
  prompt: string;
  tier?: "economy" | "advanced";
}) {
  const { workspaceId, userId, prompt } = params;
  const ctx = { workspaceId, userId, prompt };
  const tier = params.tier ?? "economy";
  // Only an OpenAI or Google key can make images; a Claude key is text only.
  const byok = resolveByokImage(tier, await getWorkspaceKeys(workspaceId));

  const { provider, model, isMock } = await resolvePlatformImage(tier);
  if (isMock && byok) return runByokImage(ctx, byok);

  // Use an included image first; if they're used up, fall back to the user's own key.
  try {
    await credits.consumeImage(workspaceId, tier, 1, userId);
  } catch (err) {
    if (outOfCredit(err) && byok) return runByokImage(ctx, byok);
    if (outOfCredit(err) && (await isFreePlan(workspaceId))) {
      throw new AppError(402, "AI images come with paid plans. Upgrade to make images, or connect your own ChatGPT (OpenAI) or Gemini key. You can still upload your own images to any post.");
    }
    if (outOfCredit(err)) {
      throw new AppError(402, "You've used this month's included images. Add an image pack, or connect your own ChatGPT (OpenAI) or Gemini key for unlimited images. A Claude key can only write text.");
    }
    throw err;
  }
  try {
    const result = await provider.generateImage({ prompt });
    await prisma.aIUsageLog.create({
      data: { workspaceId, userId, providerKey: model.providerKey, modelKey: model.modelKey, kind: "image", images: 1, providerCostUsd: model.perImageUsd, providerReqId: result.providerReqId, status: "ok" },
    });
    return { url: result.url, model: model.modelKey };
  } catch (err) {
    // Refund the image credit since no billable image was produced (admins spent none).
    if (!(await isAdminWorkspace(workspaceId))) await credits.grant(workspaceId, tier === "advanced" ? { advancedImages: 1 } : { economyImages: 1 }, "grant", "system:refund");
    throw err;
  }
}
