import { Worker } from "bullmq";
import { env } from "../config/env";
import { Redis } from "ioredis";
import { logger } from "../lib/logger";
import { publishDestination } from "../modules/posts/publish.service";

const connection = new Redis(env.redisUrl, { maxRetriesPerRequest: null });

// Processes one destination per job. Throwing marks the job failed so BullMQ
// retries with backoff (up to the queue's attempt limit) — a dead-letter after that.
export const publisher = new Worker(
  "publish",
  async (job) => {
    const { destId } = job.data as { destId: string };
    logger.info({ destId, attempt: job.attemptsMade + 1 }, "publishing destination");
    await publishDestination(destId);
  },
  { connection, concurrency: 5 },
);

publisher.on("failed", (job, err) => logger.warn({ jobId: job?.id, err: err.message }, "publish job failed"));
publisher.on("completed", (job) => logger.debug({ jobId: job.id }, "publish job done"));
