import { isAdminWorkspace, isFreePlan } from "../../lib/freePlan";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../middleware/error";
import { draftRetentionDays } from "../../lib/draftRetention";

/**
 * Credit accounting engine.
 *
 * Rules enforced:
 *  - Separate balances for text-in, text-out, economy images, advanced images, units.
 *  - Reserve BEFORE a provider call, finalize on success (keep actual, refund the rest),
 *    release on failure (full refund) so a failed call never costs the customer.
 *  - Append-only ledger; never mutate ledger rows.
 *  - No negative balances; all moves happen inside a transaction.
 *  - Manual actions (write/upload/import/schedule/publish) never call this — only AI does.
 */

type TextResources = { textIn: bigint; textOut: bigint };
type TextTier = "economy" | "premium";

// Which wallet columns / ledger labels a routing tier draws from. Premium text
// has its own smaller budget so a user can't spend the whole plan on premium
// tokens (which cost ~13x economy) and sink the margin below target.
function textFields(tier: TextTier) {
  return tier === "premium"
    ? { inRem: "premiumTextInRemaining", outRem: "premiumTextOutRemaining", res: "ptext", resIn: "ptext_in", resOut: "ptext_out", msg: "AI premium text limit reached" }
    : { inRem: "textInRemaining", outRem: "textOutRemaining", res: "text", resIn: "text_in", resOut: "text_out", msg: "AI text limit reached" };
}
const tierFromResource = (res: string): TextTier => (res === "ptext" ? "premium" : "economy");

async function walletFor(workspaceId: string, tx: any = prisma) {
  const w = await tx.creditWallet.findUnique({ where: { workspaceId } });
  if (!w) throw new AppError(404, "No credit wallet for workspace");
  return w;
}

// Site admins use everything free and unmetered: no allowance is checked or
// spent for an admin workspace, so nothing ever hits a limit or an upgrade prompt.
const ADMIN_RESERVATION = "admin-unmetered";

export async function getBalances(workspaceId: string) {
  const w = await walletFor(workspaceId);
  const admin = await isAdminWorkspace(workspaceId);
  const ent = await prisma.entitlement.findUnique({ where: { workspaceId }, select: { maxPostChars: true, maxAccountsPerPost: true } });
  const keyRows = await prisma.aiKey.findMany({ where: { workspaceId }, select: { provider: true } });
  const ws = await prisma.workspace.findUnique({ where: { id: workspaceId }, select: { plan: { select: { key: true } }, ltdTier: { select: { key: true } } } });
  const byok = {
    anthropic: keyRows.some((k) => k.provider === "anthropic"),
    openai: keyRows.some((k) => k.provider === "openai"),
    google: keyRows.some((k) => k.provider === "google"),
  };
  // Which connected key actually powers each kind (priority must match the router).
  const activeText = byok.anthropic ? "anthropic" : byok.openai ? "openai" : byok.google ? "google" : null;
  const activeImage = byok.openai ? "openai" : byok.google ? "google" : null;
  return {
    // True for a site admin's workspace: everything is free and unlimited.
    unlimited: admin,
    maxPostChars: admin ? 0 : ent?.maxPostChars ?? 0,
    // Social accounts one post can go to at once on this plan.
    maxAccountsPerPost: admin ? 100000 : ent?.maxAccountsPerPost ?? 20,
    // Plan key ("free", "solo", ...) or the lifetime tier key; null when neither is set.
    planKey: ws?.plan?.key ?? ws?.ltdTier?.key ?? null,
    // Free publishes now only (no AI, scheduling or library). Same check the API uses.
    isFree: await isFreePlan(workspaceId),
    // Days a draft is kept after its last save on this plan; null = until the user deletes it.
    draftRetentionDays: admin ? null : draftRetentionDays(ws?.plan?.key, ws?.ltdTier?.key),
    // When a provider's own key is connected, it takes over (unmetered) once the
    // included allowance for that kind runs out.
    byok,
    byokText: byok.anthropic || byok.openai || byok.google,
    byokImage: byok.openai || byok.google,
    byokActiveText: activeText,
    byokActiveImage: activeImage,
    textInRemaining: w.textInRemaining.toString(),
    textOutRemaining: w.textOutRemaining.toString(),
    premiumTextInRemaining: w.premiumTextInRemaining.toString(),
    premiumTextOutRemaining: w.premiumTextOutRemaining.toString(),
    economyImages: w.economyImages,
    advancedImages: w.advancedImages,
    unitsRemaining: w.unitsRemaining,
    adaptiveRemaining: w.adaptiveRemaining,
    periodStart: w.periodStart,
  };
}

/** Consume one adaptive (multi-platform) campaign. Throws 402 when the plan's
 *  monthly adaptive-post allowance is spent — the "upgrade for more" trigger. */
export async function consumeAdaptive(workspaceId: string, actor: string) {
  if (await isAdminWorkspace(workspaceId)) return;
  return prisma.$transaction(async (tx) => {
    const w = await walletFor(workspaceId, tx);
    if (w.adaptiveRemaining < 1) throw new AppError(402, "Adaptive post limit reached");
    const updated = await tx.creditWallet.update({ where: { id: w.id }, data: { adaptiveRemaining: { decrement: 1 } } });
    await tx.creditLedger.create({
      data: { walletId: w.id, kind: "deduct", resource: "adaptive", amount: BigInt(-1), balanceAfter: BigInt(updated.adaptiveRemaining), actor },
    });
  });
}

/** Reserve estimated text tokens from the economy or premium budget.
 *  Throws 402 if that tier's allowance is exhausted. */
export async function reserveText(workspaceId: string, est: TextResources, actor: string, tier: TextTier = "economy") {
  const F = textFields(tier);
  // Admin: nothing is held, so finalize/release find no reservation and do nothing.
  if (await isAdminWorkspace(workspaceId)) return { reservationId: ADMIN_RESERVATION, walletId: "" };
  return prisma.$transaction(async (tx) => {
    const w = await walletFor(workspaceId, tx);
    if ((w as any)[F.inRem] < est.textIn || (w as any)[F.outRem] < est.textOut) {
      throw new AppError(402, F.msg); // triggers the upgrade flow client-side
    }
    const updated = await tx.creditWallet.update({
      where: { id: w.id },
      data: { [F.inRem]: { decrement: est.textIn }, [F.outRem]: { decrement: est.textOut } },
    });
    const reservation = await tx.creditReservation.create({
      data: { walletId: w.id, resource: F.res, amount: est.textIn + est.textOut, status: "held" },
    });
    await tx.creditLedger.createMany({
      data: [
        { walletId: w.id, kind: "reserve", resource: F.resIn, amount: -est.textIn, balanceAfter: (updated as any)[F.inRem], actor, reason: `reservation:${reservation.id}` },
        { walletId: w.id, kind: "reserve", resource: F.resOut, amount: -est.textOut, balanceAfter: (updated as any)[F.outRem], actor, reason: `reservation:${reservation.id}` },
      ],
    });
    return { reservationId: reservation.id, walletId: w.id };
  });
}

/** Finalize a text reservation with actual usage; refund the over-reservation. */
export async function finalizeText(
  reservationId: string,
  est: TextResources,
  actual: TextResources,
  actor: string,
) {
  return prisma.$transaction(async (tx) => {
    const r = await tx.creditReservation.findUnique({ where: { id: reservationId } });
    if (!r || r.status !== "held") return; // idempotent: already resolved
    const F = textFields(tierFromResource(r.resource));
    const refundIn = est.textIn - actual.textIn > 0n ? est.textIn - actual.textIn : 0n;
    const refundOut = est.textOut - actual.textOut > 0n ? est.textOut - actual.textOut : 0n;
    const w = await tx.creditWallet.update({
      where: { id: r.walletId },
      data: { [F.inRem]: { increment: refundIn }, [F.outRem]: { increment: refundOut } },
    });
    await tx.creditReservation.update({ where: { id: r.id }, data: { status: "finalized", resolvedAt: new Date() } });
    await tx.creditLedger.createMany({
      data: [
        { walletId: r.walletId, kind: "finalize", resource: F.resIn, amount: refundIn, balanceAfter: (w as any)[F.inRem], actor, reason: `reservation:${r.id}` },
        { walletId: r.walletId, kind: "finalize", resource: F.resOut, amount: refundOut, balanceAfter: (w as any)[F.outRem], actor, reason: `reservation:${r.id}` },
      ],
    });
  });
}

/** Release a text reservation entirely (call failed → no billable operation). */
export async function releaseText(reservationId: string, est: TextResources, actor: string) {
  return prisma.$transaction(async (tx) => {
    const r = await tx.creditReservation.findUnique({ where: { id: reservationId } });
    if (!r || r.status !== "held") return;
    const F = textFields(tierFromResource(r.resource));
    const w = await tx.creditWallet.update({
      where: { id: r.walletId },
      data: { [F.inRem]: { increment: est.textIn }, [F.outRem]: { increment: est.textOut } },
    });
    await tx.creditReservation.update({ where: { id: r.id }, data: { status: "released", resolvedAt: new Date() } });
    await tx.creditLedger.createMany({
      data: [
        { walletId: r.walletId, kind: "refund", resource: F.resIn, amount: est.textIn, balanceAfter: (w as any)[F.inRem], actor, reason: `released:${r.id}` },
        { walletId: r.walletId, kind: "refund", resource: F.resOut, amount: est.textOut, balanceAfter: (w as any)[F.outRem], actor, reason: `released:${r.id}` },
      ],
    });
  });
}

/** Consume image credits (economy or advanced). Throws 402 when exhausted. */
export async function consumeImage(workspaceId: string, tier: "economy" | "advanced", count: number, actor: string) {
  if (await isAdminWorkspace(workspaceId)) return;
  return prisma.$transaction(async (tx) => {
    const w = await walletFor(workspaceId, tx);
    const field = tier === "advanced" ? "advancedImages" : "economyImages";
    if ((w as any)[field] < count) throw new AppError(402, "Image limit reached");
    const updated = await tx.creditWallet.update({ where: { id: w.id }, data: { [field]: { decrement: count } } as any });
    await tx.creditLedger.create({
      data: { walletId: w.id, kind: "deduct", resource: tier === "advanced" ? "advanced_image" : "economy_image", amount: BigInt(-count), balanceAfter: BigInt((updated as any)[field]), actor },
    });
  });
}

/** Consume publishing destination units (one per account in a campaign). */
export async function consumeUnits(workspaceId: string, count: number, actor: string) {
  if (await isAdminWorkspace(workspaceId)) return;
  return prisma.$transaction(async (tx) => {
    const w = await walletFor(workspaceId, tx);
    if (w.unitsRemaining < count) throw new AppError(402, "Monthly publishing limit reached");
    const updated = await tx.creditWallet.update({ where: { id: w.id }, data: { unitsRemaining: { decrement: count } } });
    await tx.creditLedger.create({
      data: { walletId: w.id, kind: "deduct", resource: "units", amount: BigInt(-count), balanceAfter: BigInt(updated.unitsRemaining), actor },
    });
  });
}

/** Top up balances (monthly allocation, add-on purchase, or admin grant). */
export async function grant(
  workspaceId: string,
  g: { textIn?: bigint; textOut?: bigint; economyImages?: number; advancedImages?: number; units?: number; adaptive?: number },
  kind: "allocation" | "grant",
  actor: string,
) {
  return prisma.$transaction(async (tx) => {
    const w = await walletFor(workspaceId, tx);
    const updated = await tx.creditWallet.update({
      where: { id: w.id },
      data: {
        textInRemaining: { increment: g.textIn ?? 0n },
        textOutRemaining: { increment: g.textOut ?? 0n },
        economyImages: { increment: g.economyImages ?? 0 },
        advancedImages: { increment: g.advancedImages ?? 0 },
        unitsRemaining: { increment: g.units ?? 0 },
        adaptiveRemaining: { increment: g.adaptive ?? 0 },
      },
    });
    const entries = [] as any[];
    if (g.textIn) entries.push({ walletId: w.id, kind, resource: "text_in", amount: g.textIn, balanceAfter: updated.textInRemaining, actor });
    if (g.textOut) entries.push({ walletId: w.id, kind, resource: "text_out", amount: g.textOut, balanceAfter: updated.textOutRemaining, actor });
    if (g.economyImages) entries.push({ walletId: w.id, kind, resource: "economy_image", amount: BigInt(g.economyImages), balanceAfter: BigInt(updated.economyImages), actor });
    if (g.advancedImages) entries.push({ walletId: w.id, kind, resource: "advanced_image", amount: BigInt(g.advancedImages), balanceAfter: BigInt(updated.advancedImages), actor });
    if (g.units) entries.push({ walletId: w.id, kind, resource: "units", amount: BigInt(g.units), balanceAfter: BigInt(updated.unitsRemaining), actor });
    if (g.adaptive) entries.push({ walletId: w.id, kind, resource: "adaptive", amount: BigInt(g.adaptive), balanceAfter: BigInt(updated.adaptiveRemaining), actor });
    if (entries.length) await tx.creditLedger.createMany({ data: entries });
    return updated;
  });
}
