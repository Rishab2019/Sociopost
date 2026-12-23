// What each signed-in person does in SocioPost, for the Admin > Analytics tab:
// a people list, one person's timeline, a signup-to-paid funnel, active users
// and weekly returning users. Site admins are never counted.
import { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { activeUsersIn, dailyActive, describeDevice, funnelSteps, retentionTable } from "./userAnalyticsMath";

const DAY = 86_400_000;

// Payments made by a customer (not plans the team set by hand or AppSumo codes).
const PAID_PROVIDERS = { notIn: ["admin", "appsumo"] };

/** Ids of site admins, and the visitor ids their browsers used (to leave out). */
export async function adminExclusions(): Promise<{ adminIds: string[]; adminSessions: string[] }> {
  const admins = await prisma.user.findMany({ where: { role: "ADMIN" }, select: { id: true } });
  const adminIds = admins.map((a) => a.id);
  if (!adminIds.length) return { adminIds, adminSessions: [] };
  const rows = await prisma.analyticsEvent.findMany({
    where: { userId: { in: adminIds }, sessionId: { not: null } },
    select: { sessionId: true },
    distinct: ["sessionId"],
  });
  return { adminIds, adminSessions: rows.map((r) => r.sessionId!).filter(Boolean) };
}

/** Prisma filter that leaves admin rows out of AnalyticsEvent (keeps rows with no user or visitor id). */
export function notAdminEvent(ex: { adminIds: string[]; adminSessions: string[] }): Prisma.AnalyticsEventWhereInput {
  return {
    AND: [
      { OR: [{ userId: null }, { userId: { notIn: ex.adminIds } }] },
      { OR: [{ sessionId: null }, { sessionId: { notIn: ex.adminSessions } }] },
    ],
  };
}

/** Signed-in activity of non-admin users since a date: visits and posts made. */
async function activitySince(since: Date): Promise<{ userId: string; at: Date }[]> {
  const [events, posts] = await Promise.all([
    prisma.$queryRaw<{ userId: string; d: Date }[]>`
      SELECT e."userId" AS "userId", date_trunc('day', e."createdAt") AS d
      FROM "AnalyticsEvent" e JOIN "User" u ON u.id = e."userId"
      WHERE e."createdAt" >= ${since} AND u.role <> 'ADMIN'
      GROUP BY 1, 2`,
    prisma.$queryRaw<{ userId: string; d: Date }[]>`
      SELECT p."createdById" AS "userId", date_trunc('day', p."createdAt") AS d
      FROM "Post" p JOIN "User" u ON u.id = p."createdById"
      WHERE p."createdAt" >= ${since} AND u.role <> 'ADMIN'
      GROUP BY 1, 2`,
  ]);
  return [...events, ...posts].map((r) => ({ userId: r.userId, at: new Date(r.d) }));
}

/** Workspace ids per user (non-admins only). */
async function workspacesByUser(userIds: string[]): Promise<Map<string, string[]>> {
  const rows = await prisma.workspaceMember.findMany({ where: { userId: { in: userIds } }, select: { userId: true, workspaceId: true } });
  const m = new Map<string, string[]>();
  for (const r of rows) m.set(r.userId, [...(m.get(r.userId) || []), r.workspaceId]);
  return m;
}

// ---- Funnel: of the people who signed up in the period, how far each got ----
export async function funnel(days: number) {
  const since = new Date(Date.now() - days * DAY);
  const ex = await adminExclusions();
  const visitorsRow = await prisma.analyticsEvent.findMany({
    where: { createdAt: { gte: since }, sessionId: { not: null }, ...notAdminEvent(ex) },
    select: { sessionId: true },
    distinct: ["sessionId"],
  });
  const users = await prisma.user.findMany({
    where: { createdAt: { gte: since }, role: { not: "ADMIN" } },
    select: { id: true, emailVerified: true, googleId: true },
  });
  const ids = users.map((u) => u.id);
  const wsBy = await workspacesByUser(ids);
  const allWs = [...new Set([...wsBy.values()].flat())];
  const [accounts, posts, published, paid] = await Promise.all([
    prisma.socialAccount.findMany({ where: { workspaceId: { in: allWs } }, select: { workspaceId: true }, distinct: ["workspaceId"] }),
    prisma.post.findMany({ where: { workspaceId: { in: allWs } }, select: { workspaceId: true }, distinct: ["workspaceId"] }),
    prisma.post.findMany({ where: { workspaceId: { in: allWs }, destinations: { some: { status: "PUBLISHED" } } }, select: { workspaceId: true }, distinct: ["workspaceId"] }),
    prisma.purchase.findMany({ where: { workspaceId: { in: allWs }, amount: { gt: 0 }, provider: PAID_PROVIDERS }, select: { workspaceId: true }, distinct: ["workspaceId"] }),
  ]);
  const has = (set: Set<string>) => users.filter((u) => (wsBy.get(u.id) || []).some((w) => set.has(w))).length;
  const toSet = (rows: { workspaceId: string }[]) => new Set(rows.map((r) => r.workspaceId));
  return {
    days,
    steps: funnelSteps([
      { key: "visitors", label: "Visited the site", count: visitorsRow.length },
      { key: "signups", label: "Signed up", count: users.length },
      { key: "confirmed", label: "Confirmed their email", count: users.filter((u) => u.emailVerified || u.googleId).length },
      { key: "connected", label: "Connected a network", count: has(toSet(accounts)) },
      { key: "posted", label: "Made a post", count: has(toSet(posts)) },
      { key: "published", label: "Published a post", count: has(toSet(published)) },
      { key: "paid", label: "Paid", count: has(toSet(paid)) },
    ]),
  };
}

// ---- Active users and weekly returning users ----
export async function engagement() {
  const now = new Date();
  const activity = await activitySince(new Date(now.getTime() - 120 * DAY));
  const users = await prisma.user.findMany({
    where: { role: { not: "ADMIN" }, createdAt: { gte: new Date(now.getTime() - 63 * DAY) } },
    select: { id: true, createdAt: true },
  });
  return {
    active: { today: activeUsersIn(activity, now, 1), week: activeUsersIn(activity, now, 7), month: activeUsersIn(activity, now, 30) },
    daily: dailyActive(activity, now, 30),
    retention: retentionTable(users, activity, now, 8, 6),
  };
}

// ---- People list ----
export async function people(q?: string) {
  const users = await prisma.user.findMany({
    where: {
      role: { not: "ADMIN" },
      ...(q ? { OR: [{ email: { contains: q, mode: "insensitive" } }, { name: { contains: q, mode: "insensitive" } }] } : {}),
    },
    select: {
      id: true,
      email: true,
      name: true,
      createdAt: true,
      emailVerified: true,
      googleId: true,
      memberships: { select: { workspace: { select: { id: true, plan: { select: { name: true, key: true } }, ltdTier: { select: { name: true } } } } } },
    },
    orderBy: { createdAt: "desc" },
    take: 500,
  });
  const ids = users.map((u) => u.id);
  const wsIds = [...new Set(users.flatMap((u) => u.memberships.map((m) => m.workspace.id)))];
  const since30 = new Date(Date.now() - 30 * DAY);
  const [lastSeen, views, activeDays, accounts, posts, published, paid] = await Promise.all([
    prisma.analyticsEvent.groupBy({ by: ["userId"], where: { userId: { in: ids } }, _max: { createdAt: true } }),
    prisma.analyticsEvent.groupBy({ by: ["userId"], where: { userId: { in: ids }, type: "pageview" }, _count: { _all: true } }),
    ids.length
      ? prisma.$queryRaw<{ userId: string; n: number }[]>`SELECT "userId", COUNT(DISTINCT date_trunc('day', "createdAt"))::int AS n FROM "AnalyticsEvent" WHERE "userId" = ANY(${ids}::text[]) AND "createdAt" >= ${since30} GROUP BY 1`
      : Promise.resolve([] as { userId: string; n: number }[]),
    prisma.socialAccount.groupBy({ by: ["workspaceId"], where: { workspaceId: { in: wsIds } }, _count: { _all: true } }),
    prisma.post.groupBy({ by: ["workspaceId"], where: { workspaceId: { in: wsIds } }, _count: { _all: true }, _max: { createdAt: true } }),
    prisma.postDestination.findMany({ where: { status: "PUBLISHED", post: { workspaceId: { in: wsIds } } }, select: { post: { select: { workspaceId: true } } } }),
    prisma.purchase.findMany({ where: { workspaceId: { in: wsIds }, amount: { gt: 0 }, provider: PAID_PROVIDERS }, select: { workspaceId: true } }),
  ]);
  const byUser = <T extends { userId: string | null }>(rows: T[]) => new Map(rows.map((r) => [r.userId as string, r]));
  const seen = byUser(lastSeen);
  const pv = byUser(views);
  const ad = new Map(activeDays.map((r) => [r.userId, Number(r.n)]));
  const acc = new Map(accounts.map((r) => [r.workspaceId, r._count._all]));
  const pst = new Map(posts.map((r) => [r.workspaceId, r]));
  const pub = new Map<string, number>();
  for (const d of published) pub.set(d.post.workspaceId, (pub.get(d.post.workspaceId) || 0) + 1);
  const paidWs = new Set(paid.map((p) => p.workspaceId));

  return users
    .map((u) => {
      const ws = u.memberships.map((m) => m.workspace);
      const sum = (m: Map<string, number>) => ws.reduce((s, w) => s + (m.get(w.id) || 0), 0);
      const lastPost = ws.map((w) => pst.get(w.id)?._max.createdAt).filter(Boolean) as Date[];
      const candidates = [seen.get(u.id)?._max.createdAt, ...lastPost].filter(Boolean) as Date[];
      const last = candidates.length ? new Date(Math.max(...candidates.map((d) => d.getTime()))) : null;
      const plan = ws.map((w) => w.ltdTier?.name || (w.plan && w.plan.key !== "free" ? w.plan.name : null)).find(Boolean) || "Free";
      return {
        id: u.id,
        email: u.email,
        name: u.name,
        joined: u.createdAt,
        confirmed: !!(u.emailVerified || u.googleId),
        plan,
        paid: ws.some((w) => paidWs.has(w.id)),
        lastSeen: last,
        activeDays30: ad.get(u.id) || 0,
        pageviews: pv.get(u.id)?._count._all || 0,
        networks: sum(acc),
        posts: ws.reduce((s, w) => s + (pst.get(w.id)?._count._all || 0), 0),
        published: sum(pub),
      };
    })
    .sort((a, b) => (b.lastSeen?.getTime() || 0) - (a.lastSeen?.getTime() || 0) || b.joined.getTime() - a.joined.getTime());
}

// ---- One person: milestones, where they came from, device and timeline ----
export async function person(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      createdAt: true,
      emailVerified: true,
      googleId: true,
      memberships: { select: { workspace: { select: { id: true, name: true, paidUntil: true, plan: { select: { name: true, key: true } }, ltdTier: { select: { name: true } } } } } },
    },
  });
  if (!user || user.role === "ADMIN") return null;
  const wsIds = user.memberships.map((m) => m.workspace.id);
  const [events, firstNet, networks, firstPost, postCount, firstPublished, publishedCount, purchases] = await Promise.all([
    prisma.analyticsEvent.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 300,
      select: { type: true, area: true, path: true, label: true, ref: true, ua: true, sessionId: true, createdAt: true },
    }),
    prisma.socialAccount.findFirst({ where: { workspaceId: { in: wsIds } }, orderBy: { createdAt: "asc" }, select: { createdAt: true, platform: { select: { name: true } } } }),
    prisma.socialAccount.findMany({ where: { workspaceId: { in: wsIds } }, select: { handle: true, status: true, platform: { select: { name: true } } } }),
    prisma.post.findFirst({ where: { workspaceId: { in: wsIds } }, orderBy: { createdAt: "asc" }, select: { createdAt: true } }),
    prisma.post.count({ where: { workspaceId: { in: wsIds } } }),
    prisma.postDestination.findFirst({ where: { status: "PUBLISHED", post: { workspaceId: { in: wsIds } } }, orderBy: { publishedAt: "asc" }, select: { publishedAt: true, updatedAt: true } }),
    prisma.postDestination.count({ where: { status: "PUBLISHED", post: { workspaceId: { in: wsIds } } } }),
    prisma.purchase.findMany({ where: { workspaceId: { in: wsIds }, amount: { gt: 0 }, provider: PAID_PROVIDERS }, orderBy: { createdAt: "asc" }, select: { createdAt: true, amount: true, currency: true, planKey: true, kind: true, status: true } }),
  ]);

  // Where they first came from: the earliest visit of any browser they used.
  const sessions = [...new Set(events.map((e) => e.sessionId).filter(Boolean) as string[])];
  const firstVisit = sessions.length
    ? await prisma.analyticsEvent.findFirst({ where: { sessionId: { in: sessions } }, orderBy: { createdAt: "asc" }, select: { createdAt: true, ref: true, path: true } })
    : null;
  const latestUa = events.find((e) => e.ua)?.ua;
  const activeDays = new Set(events.map((e) => e.createdAt.toISOString().slice(0, 10))).size;

  const milestones = [
    { key: "first_visit", label: "First visit", at: firstVisit?.createdAt ?? null },
    { key: "signed_up", label: "Signed up", at: user.createdAt },
    { key: "connected", label: firstNet ? `Connected ${firstNet.platform.name}` : "Connected a network", at: firstNet?.createdAt ?? null },
    { key: "posted", label: "Made a first post", at: firstPost?.createdAt ?? null },
    { key: "published", label: "Published a first post", at: firstPublished ? firstPublished.publishedAt ?? firstPublished.updatedAt : null },
    { key: "paid", label: "First payment", at: purchases[0]?.createdAt ?? null },
  ];

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      joined: user.createdAt,
      confirmed: !!(user.emailVerified || user.googleId),
      google: !!user.googleId,
      workspaces: user.memberships.map((m) => ({
        name: m.workspace.name,
        plan: m.workspace.ltdTier?.name || m.workspace.plan?.name || "Free",
        paidUntil: m.workspace.paidUntil,
      })),
    },
    acquisition: { firstVisit: firstVisit?.createdAt ?? null, referrer: firstVisit?.ref ?? null, landingPage: firstVisit?.path ?? null },
    device: describeDevice(latestUa),
    stats: {
      lastSeen: events[0]?.createdAt ?? null,
      activeDays,
      pageviews: events.filter((e) => e.type === "pageview").length,
      clicks: events.filter((e) => e.type === "click").length,
      posts: postCount,
      published: publishedCount,
      networks: networks.length,
    },
    networks: networks.map((n) => ({ platform: n.platform.name, handle: n.handle, status: n.status })),
    payments: purchases.map((p) => ({ at: p.createdAt, amount: p.amount, currency: p.currency || "USD", plan: p.planKey, kind: p.kind, status: p.status })),
    milestones,
    timeline: events.slice(0, 200).map((e) => ({ at: e.createdAt, type: e.type, area: e.area, path: e.path, label: e.label })),
  };
}
