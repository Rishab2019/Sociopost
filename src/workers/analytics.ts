import { prisma } from "../lib/prisma";
import { logger } from "../lib/logger";

/**
 * Analytics sync. In production this calls each network's official insights API
 * (where available — see the capability matrix) and writes a snapshot per account.
 *
 * No metrics are fabricated: without a platform metrics adapter we skip the account,
 * so the dashboard only ever shows real, API-sourced numbers.
 */
type MetricsFetcher = (accessToken: string, externalId: string | null) => Promise<Partial<{ followers: number; reach: number; impressions: number; engagements: number; likes: number; comments: number; shares: number; clicks: number }>>;

// Register real fetchers here as each platform's insights API is implemented.
const fetchers: Record<string, MetricsFetcher> = {};

export async function syncAnalytics() {
  const accounts = await prisma.socialAccount.findMany({
    where: { status: "connected" },
    include: { platform: { select: { key: true } } },
    take: 500,
  });
  let written = 0;
  for (const a of accounts) {
    const fetcher = fetchers[a.platform.key];
    if (!fetcher) continue; // no live metrics source yet — never invent numbers
    try {
      const m = await fetcher("", a.externalId); // token decryption omitted in this stub
      await prisma.analyticsSnapshot.create({ data: { socialAccountId: a.id, ...m } });
      written++;
    } catch (e: any) {
      logger.warn({ account: a.id, err: e?.message }, "analytics fetch failed");
    }
  }
  if (written) logger.info({ written }, "analytics snapshots written");
}
