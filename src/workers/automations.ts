import Parser from "rss-parser";
import { prisma } from "../lib/prisma";
import { logger } from "../lib/logger";
import { enqueueDestination } from "./queue";

const rss = new Parser();

/**
 * Runs enabled automations. Kept deliberately simple and idempotent:
 *  - rss/blog: pull a feed, create a draft/scheduled post for new items (deduped by link in config.seen).
 *  - evergreen: re-queue a past top post on a rotation.
 *  - recurring: handled by scheduledAt on destinations; here we just advance the next run.
 */
export async function runAutomations() {
  const autos = await prisma.automation.findMany({ where: { enabled: true }, take: 100 });
  for (const a of autos) {
    try {
      if (a.kind === "rss" || a.kind === "blog") await runFeed(a);
      if (a.kind === "evergreen") await runEvergreen(a);
      await prisma.automation.update({ where: { id: a.id }, data: { runs: { increment: 1 }, lastRunAt: new Date() } });
    } catch (e: any) {
      logger.warn({ automation: a.id, err: e?.message }, "automation run failed");
    }
  }
}

async function runFeed(a: any) {
  const cfg = a.config as { feedUrl?: string; accountIds?: string[]; seen?: string[] };
  if (!cfg.feedUrl || !cfg.accountIds?.length) return;
  const feed = await rss.parseURL(cfg.feedUrl);
  const seen = new Set(cfg.seen ?? []);
  const fresh = (feed.items ?? []).filter((i) => i.link && !seen.has(i.link)).slice(0, 3);
  for (const item of fresh) {
    const text = `${item.title}\n\n${item.link}`;
    const post = await prisma.post.create({
      data: {
        workspaceId: a.workspaceId,
        sharedText: text,
        status: "scheduled",
        destinations: { create: cfg.accountIds!.map((id) => ({ socialAccountId: id, status: "SCHEDULED", scheduledAt: new Date(Date.now() + 5 * 60_000) })) },
      },
      include: { destinations: true },
    });
    for (const d of post.destinations) await enqueueDestination(d.id, 5 * 60_000);
    seen.add(item.link!);
  }
  await prisma.automation.update({ where: { id: a.id }, data: { config: { ...cfg, seen: Array.from(seen).slice(-200) } } });
}

async function runEvergreen(a: any) {
  const cfg = a.config as { accountIds?: string[] };
  if (!cfg.accountIds?.length) return;
  const top = await prisma.post.findFirst({ where: { workspaceId: a.workspaceId, status: "done" }, orderBy: { createdAt: "desc" } });
  if (!top) return;
  const post = await prisma.post.create({
    data: {
      workspaceId: a.workspaceId,
      sharedText: top.sharedText,
      status: "scheduled",
      destinations: { create: cfg.accountIds.map((id) => ({ socialAccountId: id, status: "SCHEDULED", scheduledAt: new Date(Date.now() + 10 * 60_000) })) },
    },
    include: { destinations: true },
  });
  for (const d of post.destinations) await enqueueDestination(d.id, 10 * 60_000);
}
