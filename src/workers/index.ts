import "../config/env";
import { logger } from "../lib/logger";
import { publisher } from "./publisher";
import { startScheduler } from "./scheduler";
import { cleanupTransientMedia, resetAllowances } from "./maintenance";
import { runAutomations } from "./automations";
import { syncAnalytics } from "./analytics";

// Entry point for the background worker process (run separately from the API).
logger.info("SocioPost worker starting…");

startScheduler(); // enqueues due post destinations

function every(ms: number, fn: () => Promise<void>, label: string) {
  const run = () => fn().catch((e) => logger.error(e, `${label} failed`));
  setInterval(run, ms);
}

every(5 * 60_000, runAutomations, "automations"); // RSS / evergreen / recurring
every(60 * 60_000, resetAllowances, "allowance-reset"); // hourly check; resets at ~30d
every(60 * 60_000, cleanupTransientMedia, "media-cleanup");
every(6 * 60 * 60_000, syncAnalytics, "analytics-sync");

logger.info("worker schedules armed");

process.on("SIGTERM", async () => {
  await publisher.close();
  process.exit(0);
});
