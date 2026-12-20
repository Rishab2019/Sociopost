import dotenv from "dotenv";
dotenv.config();

function req(name: string, fallback?: string): string {
  const v = process.env[name] ?? fallback;
  if (v === undefined) throw new Error(`Missing required env var: ${name}`);
  return v;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: parseInt(process.env.PORT ?? "4000", 10),
  corsOrigins: (process.env.CORS_ORIGIN ?? "http://localhost:5173").split(",").map((s) => s.trim()),
  databaseUrl: req("DATABASE_URL", "postgresql://sociopost:sociopost@localhost:5432/sociopost?schema=public"),
  redisUrl: process.env.REDIS_URL ?? "redis://localhost:6379",
  jwtSecret: req("JWT_SECRET", "dev-insecure-secret-change-me"),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "7d",
  tokenEncKey: process.env.TOKEN_ENC_KEY ?? "0".repeat(64),
  ai: {
    economyModel: process.env.AI_ECONOMY_MODEL ?? "mock-economy",
    premiumModel: process.env.AI_PREMIUM_MODEL ?? "mock-premium",
    openaiKey: process.env.OPENAI_API_KEY ?? "",
    anthropicKey: process.env.ANTHROPIC_API_KEY ?? "",
    googleKey: process.env.GOOGLE_API_KEY ?? "",
  },
  // Optional relay for Discord webhooks. Discord (behind Cloudflare) rate-limits
  // posts from shared datacenter IPs; routing through a Cloudflare Worker avoids it.
  discordRelayUrl: process.env.DISCORD_RELAY_URL ?? "",
  discordRelaySecret: process.env.DISCORD_RELAY_SECRET ?? "",
  infraCostPerUser: parseFloat(process.env.INFRA_COST_PER_USER ?? "0.08"),
  isProd: process.env.NODE_ENV === "production",
};

const DEV_JWT_SECRET = "dev-insecure-secret-change-me";
const DEV_TOKEN_KEY = "0".repeat(64);

/**
 * Secrets that still hold their public development defaults. With the default
 * JWT secret anyone could sign themselves in as any account, admin included; with
 * the default token key the saved social-network tokens are readable by anyone
 * who sees the database.
 */
export function insecureSecrets(e: Record<string, string | undefined> = process.env): { fatal: string[]; warn: string[] } {
  const fatal: string[] = [];
  const warn: string[] = [];
  const jwtSecret = e.JWT_SECRET ?? DEV_JWT_SECRET;
  if (!jwtSecret.trim() || jwtSecret === DEV_JWT_SECRET) fatal.push("JWT_SECRET is not set (the public development value would let anyone sign in as any account)");
  else if (jwtSecret.length < 32) warn.push("JWT_SECRET is shorter than 32 characters; use a long random value (openssl rand -hex 32)");
  // Changing this key makes saved social sign-ins unreadable, so it only warns:
  // switching it means every network has to be connected again.
  if ((e.TOKEN_ENC_KEY ?? DEV_TOKEN_KEY) === DEV_TOKEN_KEY) warn.push("TOKEN_ENC_KEY is the public development value; saved social sign-ins are not really encrypted");
  return { fatal, warn };
}

/** In production, refuse to start on a fatal default and log the rest loudly. */
export function checkProductionSecrets(log: { error: (msg: string) => void }, e: Record<string, string | undefined> = process.env): void {
  if (e.NODE_ENV !== "production") return;
  const { fatal, warn } = insecureSecrets(e);
  for (const w of warn) log.error(`SECURITY: ${w}`);
  if (fatal.length) throw new Error(`Refusing to start in production: ${fatal.join("; ")}`);
}
