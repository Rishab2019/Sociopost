import { prisma } from "../lib/prisma";
import { decrypt } from "../lib/crypto";
import { logger } from "../lib/logger";

/**
 * Analytics sync. For each connected account with a registered fetcher, pull real
 * metrics from the network's official API and write a snapshot. No metrics are ever
 * fabricated — accounts without a fetcher are skipped, so the dashboard only shows
 * real, API-sourced numbers.
 */
type Metrics = Partial<{ followers: number; reach: number; impressions: number; engagements: number; likes: number; comments: number; shares: number; clicks: number }>;
type MetricsFetcher = (accessToken: string, externalId: string | null) => Promise<Metrics>;

// Reference fetcher: Facebook Page basic metrics. Others register here the same way.
const fetchFacebook: MetricsFetcher = async (accessToken, pageId) => {
  if (!pageId) return {};
  const res = await fetch(`https://graph.facebook.com/v21.0/${pageId}?fields=followers_count,fan_count&access_token=${encodeURIComponent(accessToken)}`);
  if (!res.ok) throw new Error(`FB insights ${res.status}`);
  const d: any = await res.json();
  return { followers: d.followers_count ?? d.fan_count ?? 0 };
};

const fetchers: Record<string, MetricsFetcher> = {
  fb: fetchFacebook,
  // ig, li, tw, pi, yt ... register their insights fetchers here.
};

export async function syncAnalytics() {
  const accounts = await prisma.socialAccount.findMany({
    where: { status: "connected" },
    include: { platform: { select: { key: true } }, token: true },
    take: 500,
  });
  let written = 0;
  for (const a of accounts) {
    const fetcher = fetchers[a.platform.key];
    if (!fetcher) continue;
    try {
      const accessToken = a.token?.accessEnc ? decrypt(a.token.accessEnc) : "";
      const m = await fetcher(accessToken, a.externalId);
      await prisma.analyticsSnapshot.create({ data: { socialAccountId: a.id, ...m } });
      written++;
    } catch (e: any) {
      logger.warn({ account: a.id, err: e?.message }, "analytics fetch failed");
    }
  }
  if (written) logger.info({ written }, "analytics snapshots written");
}
