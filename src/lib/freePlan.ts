import { prisma } from "./prisma";

// True when a workspace is on the Free plan (no lifetime deal, no paid plan).
// Free publishes now only: no AI writing, no AI images, no scheduling and no
// media library. Manual image uploads still work, kept only for the post.
export async function isFreePlan(workspaceId: string): Promise<boolean> {
  const ws = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    select: { plan: { select: { key: true } }, ltdTierId: true, members: { where: { user: { role: "ADMIN" } }, select: { userId: true }, take: 1 } },
  });
  // Admin workspaces are unlimited (see prisma/seed.ts), so never gate them.
  if (ws?.members?.length) return false;
  return !ws?.ltdTierId && (!ws?.plan || ws.plan.key === "free");
}
