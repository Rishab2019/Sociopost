import { prisma } from "../lib/prisma";
import { logger } from "../lib/logger";
import { freshAccessToken } from "../modules/oauth/refresh";
import { META_GRAPH } from "../lib/networkHosts";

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
  const res = await fetch(`${META_GRAPH}/${pageId}?fields=followers_count,fan_count&access_token=${encodeURIComponent(accessToken)}`);
  if (!res.ok) throw new Error(`FB insights ${res.status}`);
  const d: any = await res.json();
  return { followers: d.followers_count ?? d.fan_count ?? 0 };
};

// Instagram Business/Creator account basic metrics (via Graph API).
const fetchInstagram: MetricsFetcher = async (accessToken, igUserId) => {
  if (!igUserId) return {};
  const res = await fetch(`${META_GRAPH}/${igUserId}?fields=followers_count,media_count&access_token=${encodeURIComponent(accessToken)}`);
  if (!res.ok) throw new Error(`IG insights ${res.status}`);
  const d: any = await res.json();
  return { followers: d.followers_count ?? 0 };
};

// X (Twitter) public metrics for the authed user.
const fetchTwitter: MetricsFetcher = async (accessToken, userId) => {
  const url = userId
    ? `https://api.x.com/2/users/${userId}?user.fields=public_metrics`
    : `https://api.x.com/2/users/me?user.fields=public_metrics`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (!res.ok) throw new Error(`X metrics ${res.status}`);
  const d: any = await res.json();
  const pm = d.data?.public_metrics || {};
  return { followers: pm.followers_count ?? 0 };
};

// YouTube channel statistics.
const fetchYouTube: MetricsFetcher = async (accessToken, channelId) => {
  const url = channelId
    ? `https://www.googleapis.com/youtube/v3/channels?part=statistics&id=${channelId}`
    : `https://www.googleapis.com/youtube/v3/channels?part=statistics&mine=true`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (!res.ok) throw new Error(`YouTube stats ${res.status}`);
  const d: any = await res.json();
  const s = d.items?.[0]?.statistics || {};
  return { followers: Number(s.subscriberCount ?? 0), impressions: Number(s.viewCount ?? 0) };
};

// Pinterest user account follower count (v5).
const fetchPinterest: MetricsFetcher = async (accessToken) => {
  const res = await fetch("https://api.pinterest.com/v5/user_account", { headers: { Authorization: `Bearer ${accessToken}` } });
  if (!res.ok) throw new Error(`Pinterest account ${res.status}`);
  const d: any = await res.json();
  return { followers: d.follower_count ?? 0 };
};

const fetchers: Record<string, MetricsFetcher> = {
  fb: fetchFacebook,
  ig: fetchInstagram,
  tw: fetchTwitter,
  yt: fetchYouTube,
  pi: fetchPinterest,
  // li, tk, etc. register their insights fetchers here as apps are approved.
};

/** Networks whose follower counts SocioPost reads today. */
export const ANALYTICS_NETWORKS: readonly string[] = Object.keys(fetchers);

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
      const accessToken = await freshAccessToken(a.platform.key, a.token, a);
      const m = await fetcher(accessToken, a.externalId);
      await prisma.analyticsSnapshot.create({ data: { socialAccountId: a.id, ...m } });
      written++;
    } catch (e: any) {
      logger.warn({ account: a.id, err: e?.message }, "analytics fetch failed");
    }
  }
  if (written) logger.info({ written }, "analytics snapshots written");
}
