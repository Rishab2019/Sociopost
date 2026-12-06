import "../config/env";
import { logger } from "../lib/logger";
import { publisher } from "./publisher";
import { startScheduler } from "./scheduler";

// Entry point for the background worker process (run separately from the API).
logger.info("Postly worker starting…");
startScheduler();

process.on("SIGTERM", async () => {
  await publisher.close();
  process.exit(0);
});
