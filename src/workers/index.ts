import { checkProductionSecrets } from "../config/env";
import { logger } from "../lib/logger";
import { startWorkers } from "./start";

// Standalone worker process entry (`npm run worker`).
checkProductionSecrets({ error: (m) => logger.error(m) });
logger.info("SocioPost worker starting…");
startWorkers();
