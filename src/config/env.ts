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
