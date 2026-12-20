import Parser from "rss-parser";
import { prisma } from "../lib/prisma";
import { logger } from "../lib/logger";
import { enqueueDestination } from "./queue";
import { safeFetch, SafeFetchError } from "../lib/safeFetch";
import { consumeAdaptive } from "../modules/credits/credits.service";
import { isFreePlan } from "../lib/freePlan";
import { evergreenDays, evergreenDue, feedPostText, newFeedItems, nextEvergreen } from "./automationRules";

const rss = new Parser();

/**
 * Runs enabled automations every few minutes. Each run is safe to repeat:
 *  - rss/blog: read the feed and post items that are new since the automation
 *    started (old articles are never posted).
 *  - evergreen: every N days (7 by default), re-share one of the workspace's
 *    published posts, rotating through them before any repeats.
 * Each post uses one AI post from the plan, like a post made by hand, goes only
 * to connected accounts of the automation's own workspace, and the outcome (or
 * the reason nothing went out) is saved for the Automations page.
 */
export async function runAutomations() {
  const autos = await prisma.automation.findMany({ where: { enabled: true, kind: { in: ["rss", "blog", "evergreen"] } }, take: 100 });
  for (const a of autos) {
    try {
      if (await isFreePlan(a.workspaceId)) {
        await saveOutcome(a, { lastError: "Paused: automations come with paid plans." });
        continue;
      }
      if (a.kind === "rss" || a.kind === "blog") await runFeed(a);
      else await runEvergreen(a);
      await prisma.automation.update({ where: { id: a.id }, data: { runs: { increment: 1 }, lastRunAt: new Date() } });
    } catch (e: any) {
      logger.warn({ automation: a.id, err: e?.message }, "automation run failed");
      await saveOutcome(a, { lastError: friendlyError(e) }).catch(() => undefined);
      await prisma.automation.update({ where: { id: a.id }, data: { lastRunAt: new Date() } }).catch(() => undefined);
    }
  }
}

function friendlyError(e: any): string {
  if (e?.status === 402) return "Paused: no AI posts left this month on your plan.";
  // Safe-fetch errors are already written for people ("We couldn't find that website…").
  if (e instanceof SafeFetchError) return e.message;
  const m = String(e?.message || "");
  if (/feed|xml|parse|Non-whitespace|Unexpected/i.test(m)) return "Couldn't read that feed. Check the address.";
  return "Couldn't run this time. It will try again.";
}

async function saveOutcome(a: { id: string; config: unknown }, patch: Record<string, unknown>) {
  const fresh = await prisma.automation.findUnique({ where: { id: a.id }, select: { config: true } });
  const cfg = { ...((fresh?.config as Record<string, unknown>) ?? {}), ...patch };
  await prisma.automation.update({ where: { id: a.id }, data: { config: cfg as any } });
}

// Only connected accounts that belong to the automation's own workspace are
// posted to, whatever the saved settings say.
async function liveAccounts(workspaceId: string, ids: unknown): Promise<string[]> {
  if (!Array.isArray(ids) || !ids.length) return [];
  const rows = await prisma.socialAccount.findMany({ where: { id: { in: ids.filter((i) => typeof i === "string") }, workspaceId, status: "connected" }, select: { id: true } });
  return rows.map((r: { id: string }) => r.id);
}

async function schedulePost(workspaceId: string, text: string, accountIds: string[], delayMs: number) {
  await consumeAdaptive(workspaceId, "automation");
  const post = await prisma.post.create({
    data: {
      workspaceId,
      sharedText: text,
      status: "scheduled",
      destinations: { create: accountIds.map((id) => ({ socialAccountId: id, status: "SCHEDULED", scheduledAt: new Date(Date.now() + delayMs) })) },
    },
    include: { destinations: true },
  });
  for (const d of post.destinations) await enqueueDestination(d.id, delayMs);
}

// The feed address is typed by the customer, so it's read through safeFetch:
// public addresses only, every redirect checked, a size and time limit.
const FEED_TYPES = ["application/rss+xml", "application/atom+xml", "application/xml", "text/xml", "application/rdf+xml", "text/plain", "text/html"];

async function runFeed(a: any) {
  const cfg = (a.config ?? {}) as { feedUrl?: string; accountIds?: string[]; seen?: string[] };
  if (!cfg.feedUrl) return saveOutcome(a, { lastError: "Add a feed address." });
  const accountIds = await liveAccounts(a.workspaceId, cfg.accountIds);
  if (!accountIds.length) return saveOutcome(a, { lastError: "No connected accounts to post to. Pick or reconnect one." });
  const res = await safeFetch(cfg.feedUrl, { accept: FEED_TYPES, maxBytes: 2_000_000, timeoutMs: 15_000, acceptHeader: "application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.8, */*;q=0.1" });
  const feed = await rss.parseString(res.body.toString("utf8"));
  const { post, seen } = newFeedItems(feed.items ?? [], cfg.seen);
  let posted = 0;
  try {
    for (const item of post) {
      await schedulePost(a.workspaceId, feedPostText(item), accountIds, 5 * 60_000);
      posted++;
    }
  } finally {
    // Remember only what actually went out (plus everything on a first read), so
    // an item skipped for lack of AI posts is tried again next time.
    const remembered = cfg.seen ? [...cfg.seen, ...post.slice(0, posted).map((i) => i.link!)].slice(-200) : seen;
    await saveOutcome(a, { seen: remembered, lastError: null, ...(posted ? { lastPostAt: new Date().toISOString() } : {}) });
  }
}

async function runEvergreen(a: any) {
  const cfg = (a.config ?? {}) as { accountIds?: string[]; intervalDays?: number; lastPostAt?: string; reshared?: string[] };
  if (!evergreenDue(cfg.lastPostAt, evergreenDays(cfg.intervalDays))) return;
  const accountIds = await liveAccounts(a.workspaceId, cfg.accountIds);
  if (!accountIds.length) return saveOutcome(a, { lastError: "No connected accounts to post to. Pick or reconnect one." });
  const published = await prisma.post.findMany({ where: { workspaceId: a.workspaceId, status: "done", sharedText: { not: "" } }, orderBy: { createdAt: "asc" }, select: { id: true, sharedText: true }, take: 500 });
  const { id, reshared } = nextEvergreen(published.map((p) => p.id), cfg.reshared);
  if (!id) return saveOutcome(a, { lastError: "Nothing to re-share yet. Publish a post first." });
  const text = published.find((p) => p.id === id)!.sharedText;
  await schedulePost(a.workspaceId, text, accountIds, 10 * 60_000);
  await saveOutcome(a, { reshared, lastPostAt: new Date().toISOString(), lastError: null });
}
