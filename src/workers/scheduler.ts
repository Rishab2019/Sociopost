import { prisma } from "../lib/prisma";
import { logger } from "../lib/logger";
import { enqueueDestination } from "./queue";

/**
 * Polls for destinations whose scheduled time has arrived and enqueues them.
 * Runs on an interval; marks each QUEUED atomically so it's enqueued once.
 */
export async function tickScheduler() {
  const due = await prisma.postDestination.findMany({
    where: { status: "SCHEDULED", scheduledAt: { lte: new Date() } },
    select: { id: true },
    take: 200,
  });
  for (const d of due) {
    const updated = await prisma.postDestination.updateMany({
      where: { id: d.id, status: "SCHEDULED" },
      data: { status: "QUEUED" },
    });
    if (updated.count === 1) await enqueueDestination(d.id);
  }
  if (due.length) logger.info({ count: due.length }, "scheduler enqueued due destinations");
}

export function startScheduler(intervalMs = 30_000) {
  setInterval(() => {
    tickScheduler().catch((e) => logger.error(e, "scheduler tick failed"));
  }, intervalMs);
  logger.info("scheduler started");
}
