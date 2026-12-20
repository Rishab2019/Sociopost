import { logger } from "../lib/logger";
import { publisher } from "./publisher";
import { startScheduler } from "./scheduler";
import { cleanupOAuthLeftovers, cleanupTransientMedia, expireDrafts, resetAllowances } from "./maintenance";
import { runAutomations } from "./automations";
import { expirePaidPlans, remindPrepaidRenewals, syncDueRenewals } from "../modules/billing/subscriptions";
import { syncAnalytics } from "./analytics";
import { runWeeklyBrandDrafts } from "./brandWeekly";

function every(ms: number, fn: () => Promise<void>, label: string) {
  const run = () => fn().catch((e) => logger.error(e, `${label} failed`));
  setInterval(run, ms);
}

let started = false;

/**
 * Start all background work: publisher queue, scheduler, and periodic jobs.
 * Used by the standalone worker process AND, when RUN_WORKERS_INLINE=true, from
 * inside the web process so a single instance runs everything. Idempotent.
 * This module has no side effects until startWorkers() is called... except that
 * importing ./publisher constructs the BullMQ Worker, so it is only imported
 * (dynamically) by the web process when inline mode is on.
 */
export function startWorkers() {
  if (started) return;
  started = true;
  startScheduler();
  every(5 * 60_000, runAutomations, "automations");
  every(60 * 60_000, () => syncDueRenewals(), "renewal-sync");
  every(60 * 60_000, () => expirePaidPlans(), "plan-expiry");
  every(60 * 60_000, () => remindPrepaidRenewals(), "renewal-reminder");
  every(60 * 60_000, resetAllowances, "allowance-reset");
  every(60 * 60_000, expireDrafts, "draft-expiry");
  every(60 * 60_000, cleanupTransientMedia, "media-cleanup");
  every(30 * 60_000, cleanupOAuthLeftovers, "oauth-cleanup");
  every(6 * 60 * 60_000, syncAnalytics, "analytics-sync");
  every(60 * 60_000, runWeeklyBrandDrafts, "brand-weekly");
  logger.info("worker schedules armed");

  process.on("SIGTERM", async () => {
    await publisher.close();
    process.exit(0);
  });
}
