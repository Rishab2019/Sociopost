import { Redis } from "ioredis";
import { env } from "../config/env";

// Shared connection options for BullMQ (requires maxRetriesPerRequest: null).
export const redisConnection = { url: env.redisUrl, maxRetriesPerRequest: null as null };

export const redis = new Redis(env.redisUrl, { maxRetriesPerRequest: null });
