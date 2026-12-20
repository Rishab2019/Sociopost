import { Router } from "express";
import { ANALYTICS_NETWORKS } from "../../workers/analytics";
import { prisma } from "../../lib/prisma";
import { authGuard, workspaceGuard } from "../../middleware/auth";

export const analyticsRouter = Router();
analyticsRouter.use(authGuard, workspaceGuard);

// Latest snapshot per connected account + a cross-account rollup.
analyticsRouter.get("/", async (req, res) => {
  const accounts = await prisma.socialAccount.findMany({
    where: { workspaceId: req.workspaceId },
    include: { platform: { select: { key: true, name: true } }, snapshots: { orderBy: { capturedAt: "desc" }, take: 1 } },
  });
  const perAccount = accounts.map((a) => ({
    accountId: a.id, handle: a.handle, name: a.displayName || a.handle, platform: a.platform.key, platformName: a.platform.name,
    status: a.status, reports: ANALYTICS_NETWORKS.includes(a.platform.key), latest: a.snapshots[0] ?? null,
  }));
  const rollup = perAccount.reduce(
    (acc, a) => {
      const s = a.latest;
      if (s) {
        acc.followers += s.followers; acc.reach += s.reach; acc.impressions += s.impressions;
        acc.engagements += s.engagements; acc.likes += s.likes; acc.comments += s.comments; acc.clicks += s.clicks;
      }
      return acc;
    },
    { followers: 0, reach: 0, impressions: 0, engagements: 0, likes: 0, comments: 0, clicks: 0 },
  );
  res.json({ perAccount, rollup });
});

// Published post performance.
analyticsRouter.get("/posts", async (req, res) => {
  const posts = await prisma.post.findMany({
    where: { workspaceId: req.workspaceId, status: "done" },
    include: { destinations: { where: { status: "PUBLISHED" } } },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  res.json(posts);
});
