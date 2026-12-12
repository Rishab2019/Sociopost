import { prisma } from "../lib/prisma";
import { logger } from "../lib/logger";
import { generateWeek } from "../modules/brand/brand.service";

const WEEK_MS = 7 * 864e5;

/**
 * Autonomous weekly drafts: for every workspace that opted in (autoWeekly) and
 * hasn't had drafts generated in the last ~7 days, generate a fresh week of
 * on-brand drafts. Runs hourly; each workspace is picked up at most once a week.
 * Generation is attributed to the workspace's owner/admin member.
 */
export async function runWeeklyBrandDrafts() {
  const cutoff = new Date(Date.now() - WEEK_MS);
  const due = await prisma.brandProfile.findMany({
    where: { autoWeekly: true, OR: [{ lastGeneratedAt: null }, { lastGeneratedAt: { lt: cutoff } }] },
    select: { workspaceId: true },
    take: 100,
  });
  for (const p of due) {
    // Pick a member to attribute the drafts to (prefer an owner/admin member).
    const member = await prisma.workspaceMember.findFirst({
      where: { workspaceId: p.workspaceId },
      orderBy: { memberRole: "asc" },
      select: { userId: true },
    });
    if (!member) continue;
    try {
      const r = await generateWeek(p.workspaceId, member.userId);
      logger.info({ workspaceId: p.workspaceId, count: r.count }, "brand weekly drafts generated");
    } catch (e) {
      logger.error(e, "brand weekly drafts failed");
    }
  }
  if (due.length) logger.info({ workspaces: due.length }, "brand weekly run complete");
}
