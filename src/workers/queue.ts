import { Queue } from "bullmq";
import { Redis } from "ioredis";
import { env } from "../config/env";

export const queueConnection = new Redis(env.redisUrl, { maxRetriesPerRequest: null });

// One job per destination. Retries with exponential backoff for hard failures.
export const publishQueue = new Queue("publish", {
  connection: queueConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: "exponential", delay: 15_000 },
    removeOnComplete: 1000,
    removeOnFail: 5000,
  },
});

export async function enqueueDestination(destId: string, delayMs = 0) {
  await publishQueue.add("publish-destination", { destId }, { delay: delayMs, jobId: `dest-${destId}` });
}
