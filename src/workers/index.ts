import "../config/env";
import { logger } from "../lib/logger";
import { startWorkers } from "./start";

// Standalone worker process entry (`npm run worker`).
logger.info("SocioPost worker starting…");
startWorkers();
