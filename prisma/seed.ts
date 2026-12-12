import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();
const M = 1_000_000; // token million helper

async function main() {
  // Admin credentials come from env so the real password is never in the (public)
  // repo. Set ADMIN_PASSWORD in the host's environment; the fallback is for local
  // dev only. This runs on every deploy, so it also rotates the password to match.
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@sociopostai.com").toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || "admin1234";
  const adminHash = await bcrypt.hash(adminPassword, 10);
  const admin = await db.user.upsert({
    where: { email: adminEmail },
    update: { passwordHash: adminHash, role: Role.ADMIN },
    create: { email: adminEmail, passwordHash: adminHash, name: "Super Admin", role: Role.ADMIN, emailVerified: true },
  });

  // Admin = unlimited: bump every workspace the admin owns to huge allowances so
  // nothing is ever gated or charged for them. Runs each deploy (idempotent).
  const BIG = 1_000_000;
  const adminWs = await db.workspaceMember.findMany({ where: { userId: admin.id }, select: { workspaceId: true } });
  for (const m of adminWs) {
    await db.entitlement.updateMany({
      where: { workspaceId: m.workspaceId },
      data: {
        maxAccounts: 100000, maxWorkspaces: 100000, maxUsers: 100000, monthlyUnits: BIG,
        textInTokens: BigInt(1000 * M), textOutTokens: BigInt(1000 * M),
        premiumTextInTokens: BigInt(1000 * M), premiumTextOutTokens: BigInt(1000 * M),
        economyImages: BIG, advancedImages: BIG, adaptivePosts: BIG, storedMedia: BIG,
        premiumModels: true, storageMb: BIG,
      },
    });
    await db.creditWallet.updateMany({
      where: { workspaceId: m.workspaceId },
      data: {
        unitsRemaining: BIG, adaptiveRemaining: BIG, economyImages: BIG, advancedImages: BIG,
        textInRemaining: BigInt(1000 * M), textOutRemaining: BigInt(1000 * M),
        premiumTextInRemaining: BigInt(1000 * M), premiumTextOutRemaining: BigInt(1000 * M),
      },
    });
  }

  // Config tables below are all idempotent upserts, so they SYNC on every deploy
  // (new plans, AI models, addons, platforms take effect without a reset). The only
  // one-time data — the demo workspace — has its own `if (!existing)` guard, and the
  // AppSumo codes use upsert, so running this every deploy is safe.
  // ---- Social platforms (free-first registry) ----
  const platforms: Array<any> = [
    { key: "ig", name: "Instagram", authMethod: "oauth2", apiCost: "free", needsApproval: true },
    { key: "fb", name: "Facebook", authMethod: "oauth2", apiCost: "free", needsApproval: true },
    { key: "li", name: "LinkedIn", authMethod: "oauth2", apiCost: "free" },
    { key: "tw", name: "X", authMethod: "oauth2", apiCost: "paid", minPlanKey: "growth", byoKeys: true },
    { key: "tk", name: "TikTok", authMethod: "oauth2", apiCost: "free", needsApproval: true },
    { key: "yt", name: "YouTube", authMethod: "oauth2", apiCost: "quota", freeQuota: "10k units/day" },
    { key: "pi", name: "Pinterest", authMethod: "oauth2", apiCost: "free" },
    { key: "th", name: "Threads", authMethod: "oauth2", apiCost: "free", needsApproval: true },
    { key: "rd", name: "Reddit", authMethod: "oauth2", apiCost: "free" },
    { key: "tg", name: "Telegram", authMethod: "bot_token", apiCost: "free" },
    { key: "bs", name: "Bluesky", authMethod: "oauth2", apiCost: "free" },
    { key: "ms", name: "Mastodon", authMethod: "oauth2", apiCost: "free" },
    { key: "gb", name: "Google Business", authMethod: "oauth2", apiCost: "free" },
    { key: "tu", name: "Tumblr", authMethod: "oauth2", apiCost: "free" },
    { key: "sn", name: "Snapchat", authMethod: "oauth2", apiCost: "paid", needsApproval: true },
    { key: "dc", name: "Discord", authMethod: "bot_token", apiCost: "free" },
    { key: "vk", name: "VK", authMethod: "oauth2", apiCost: "free" },
    { key: "ln", name: "LINE", authMethod: "api_key", apiCost: "quota" },
    { key: "md", name: "Medium", authMethod: "oauth2", apiCost: "free" },
    { key: "wp", name: "WordPress", authMethod: "oauth2", apiCost: "free" },
  ];
  for (const p of platforms) {
    await db.socialPlatform.upsert({ where: { key: p.key }, update: p, create: p });
  }

  // ---- Subscription plans ----
  const plans = [
    { key: "free", name: "Free", monthlyPrice: 0, annualPrice: 0, maxAccounts: 1, maxWorkspaces: 1, maxUsers: 1, monthlyUnits: 10, textInTokens: 0n, textOutTokens: 0n, economyImages: 0, advancedImages: 0, adaptivePosts: 15, maxPostChars: 1800, storedMedia: 0, premiumModels: false, storageMb: 100, displayOrder: 0 },
    // Solo: post to ONE account, with real AI. Full-use cost ~ $1.10 at $5 (text 0.3M/0.12M Haiku + 8 eco images + infra) => ~78% margin.
    { key: "solo", name: "Solo", monthlyPrice: 500, annualPrice: 5000, maxAccounts: 1, maxWorkspaces: 1, maxUsers: 1, monthlyUnits: 200, textInTokens: BigInt(0.3 * M), textOutTokens: BigInt(0.12 * M), economyImages: 8, advancedImages: 0, adaptivePosts: 150, maxPostChars: 2400, storedMedia: 5, premiumModels: false, storageMb: 500, displayOrder: 1 },
    { key: "starter", name: "Starter", monthlyPrice: 900, annualPrice: 9000, maxAccounts: 5, maxWorkspaces: 2, maxUsers: 1, monthlyUnits: 500, textInTokens: BigInt(0.5 * M), textOutTokens: BigInt(0.2 * M), economyImages: 20, advancedImages: 0, adaptivePosts: 400, maxPostChars: 2700, storedMedia: 10, premiumModels: false, storageMb: 1000, displayOrder: 2 },
    { key: "creator", name: "Creator", monthlyPrice: 1900, annualPrice: 19000, maxAccounts: 15, maxWorkspaces: 5, maxUsers: 2, monthlyUnits: 2000, textInTokens: BigInt(1.5 * M), textOutTokens: BigInt(0.6 * M), premiumTextInTokens: BigInt(0.375 * M), premiumTextOutTokens: BigInt(0.15 * M), economyImages: 60, advancedImages: 0, adaptivePosts: 1000, maxPostChars: 3000, storedMedia: 50, premiumModels: true, storageMb: 5000, displayOrder: 3 },
    { key: "growth", name: "Growth", monthlyPrice: 3900, annualPrice: 39000, maxAccounts: 40, maxWorkspaces: 10, maxUsers: 5, monthlyUnits: 6000, textInTokens: BigInt(3 * M), textOutTokens: BigInt(1 * M), premiumTextInTokens: BigInt(0.75 * M), premiumTextOutTokens: BigInt(0.25 * M), economyImages: 120, advancedImages: 30, adaptivePosts: 3000, maxPostChars: 5000, storedMedia: 200, premiumModels: true, storageMb: 20000, displayOrder: 4 },
    { key: "agency", name: "Agency", monthlyPrice: 7900, annualPrice: 79000, maxAccounts: 100, maxWorkspaces: 30, maxUsers: 10, monthlyUnits: 15000, textInTokens: BigInt(6 * M), textOutTokens: BigInt(2 * M), premiumTextInTokens: BigInt(1.5 * M), premiumTextOutTokens: BigInt(0.5 * M), economyImages: 200, advancedImages: 75, adaptivePosts: 10000, maxPostChars: 10000, storedMedia: 1000, premiumModels: true, storageMb: 100000, displayOrder: 5 },
    // Business/Enterprise: custom-priced (contact sales). Unlimited STANDARD posting
    // (monthlyUnits is effectively uncapped — publishing via the free APIs costs ~0),
    // while AI generation + adaptive posts stay on a large but metered allowance to
    // protect margin. features.custom drives a "Custom" label in the UI.
    { key: "enterprise", name: "Business", monthlyPrice: 0, annualPrice: 0, maxAccounts: 1000, maxWorkspaces: 1000, maxUsers: 25, monthlyUnits: 1000000, textInTokens: BigInt(10 * M), textOutTokens: BigInt(4 * M), premiumTextInTokens: BigInt(2.5 * M), premiumTextOutTokens: BigInt(1 * M), economyImages: 1000, advancedImages: 300, adaptivePosts: 1000000, maxPostChars: 20000, storedMedia: 5000, premiumModels: true, storageMb: 500000, features: { custom: true, unlimitedPosting: true } as any, displayOrder: 6 },
  ];
  for (const p of plans) {
    await db.plan.upsert({ where: { key: p.key }, update: p, create: p });
  }

  // ---- AppSumo lifetime tiers (economy text, no included images) ----
  const ltds = [
    { key: "ltd_starter", name: "LTD Starter", oneTimePrice: 4900, maxAccounts: 5, maxWorkspaces: 2, maxUsers: 1, monthlyUnits: 300, textInTokens: BigInt(0.15 * M), textOutTokens: BigInt(0.06 * M), adaptivePosts: 300, maxPostChars: 1500, storedMedia: 25, displayOrder: 0 },
    { key: "ltd_pro", name: "LTD Professional", oneTimePrice: 8900, maxAccounts: 15, maxWorkspaces: 5, maxUsers: 2, monthlyUnits: 1000, textInTokens: BigInt(0.3 * M), textOutTokens: BigInt(0.12 * M), adaptivePosts: 1000, maxPostChars: 3000, storedMedia: 100, displayOrder: 1 },
    { key: "ltd_agency", name: "LTD Agency", oneTimePrice: 14900, maxAccounts: 40, maxWorkspaces: 15, maxUsers: 5, monthlyUnits: 2000, textInTokens: BigInt(0.6 * M), textOutTokens: BigInt(0.24 * M), adaptivePosts: 3000, maxPostChars: 5000, storedMedia: 500, displayOrder: 2 },
  ];
  for (const l of ltds) {
    await db.ltdTier.upsert({ where: { key: l.key }, update: l, create: l });
  }

  // ---- Add-on bundles (allowances tuned for >50% margin even on premium routing) ----
  const addons = [
    { key: "mini_boost", name: "Mini Boost", price: 299, textInTokens: BigInt(0.2 * M), textOutTokens: BigInt(0.06 * M), economyImages: 8, adaptivePosts: 2, displayOrder: 0 },
    { key: "creator_boost", name: "Creator Boost", price: 499, textInTokens: BigInt(0.35 * M), textOutTokens: BigInt(0.1 * M), economyImages: 12, adaptivePosts: 4, displayOrder: 1 },
    { key: "creator_plus", name: "Creator Plus", price: 999, textInTokens: BigInt(0.5 * M), textOutTokens: BigInt(0.2 * M), advancedImages: 18, adaptivePosts: 8, premiumModels: true, displayOrder: 2 },
    { key: "growth_pack", name: "Growth Pack", price: 1999, textInTokens: BigInt(1 * M), textOutTokens: BigInt(0.4 * M), advancedImages: 30, adaptivePosts: 15, extraAccounts: 5, extraWorkspaces: 2, displayOrder: 3 },
    { key: "pro_pack", name: "Professional Pack", price: 3999, textInTokens: BigInt(2 * M), textOutTokens: BigInt(0.8 * M), advancedImages: 70, adaptivePosts: 40, extraAccounts: 10, extraUsers: 3, premiumModels: true, displayOrder: 4 },
    { key: "agency_pack", name: "Agency Pack", price: 6999, textInTokens: BigInt(4 * M), textOutTokens: BigInt(1.5 * M), advancedImages: 120, adaptivePosts: 100, extraAccounts: 20, extraUsers: 5, premiumModels: true, displayOrder: 5 },
  ];
  for (const a of addons) {
    await db.addOnBundle.upsert({ where: { key: a.key }, update: a, create: a });
  }

  // ---- AI providers & models (provider-independent; real rates editable in admin) ----
  const mock = await db.aIProvider.upsert({ where: { key: "mock" }, update: { name: "Mock (no key)" }, create: { key: "mock", name: "Mock (no key)" } });
  const openai = await db.aIProvider.upsert({ where: { key: "openai" }, update: { name: "OpenAI" }, create: { key: "openai", name: "OpenAI" } });
  const anthropic = await db.aIProvider.upsert({ where: { key: "anthropic" }, update: { name: "Anthropic" }, create: { key: "anthropic", name: "Anthropic" } });
  // Live text = Claude Haiku (economy) / Claude Sonnet (premium). Live images = gpt-image-1.
  // The mock + legacy OpenAI-text rows are disabled so the router always selects the real
  // model; with no API key set, each provider degrades to mock output at runtime (app still runs).
  const models = [
    // Mock + legacy rows kept but disabled (fallback only).
    { providerId: mock.id, key: "mock-economy", kind: "text", tier: "economy", inPerMTokUsd: 0.15, outPerMTokUsd: 0.6, enabled: false },
    { providerId: mock.id, key: "mock-premium", kind: "text", tier: "premium", inPerMTokUsd: 2, outPerMTokUsd: 10, enabled: false },
    { providerId: mock.id, key: "mock-image-eco", kind: "image", tier: "economy", perImageUsd: 0.03, enabled: false },
    { providerId: mock.id, key: "mock-image-adv", kind: "image", tier: "advanced_image", perImageUsd: 0.06, enabled: false },
    { providerId: openai.id, key: "gpt-4o-mini", kind: "text", tier: "economy", inPerMTokUsd: 0.15, outPerMTokUsd: 0.6, enabled: false },
    { providerId: openai.id, key: "gpt-premium", kind: "text", tier: "premium", inPerMTokUsd: 2, outPerMTokUsd: 10, enabled: false },
    // Live text models (Anthropic Claude).
    { providerId: anthropic.id, key: "claude-3-5-haiku-latest", kind: "text", tier: "economy", inPerMTokUsd: 0.8, outPerMTokUsd: 4, enabled: true },
    { providerId: anthropic.id, key: "claude-3-5-sonnet-latest", kind: "text", tier: "premium", inPerMTokUsd: 3, outPerMTokUsd: 15, enabled: true },
    // Live image model (OpenAI gpt-image-1), split by plan tier via render quality.
    { providerId: openai.id, key: "gpt-image-1-eco", kind: "image", tier: "economy", perImageUsd: 0.011, enabled: true },
    { providerId: openai.id, key: "gpt-image-1-adv", kind: "image", tier: "advanced_image", perImageUsd: 0.04, enabled: true },
  ];
  for (const m of models) {
    await db.aIModel.upsert({ where: { key: m.key }, update: m, create: m });
  }

  // ---- Demo workspace on the Creator plan (uses the admin user created above) ----
  const creator = await db.plan.findUniqueOrThrow({ where: { key: "creator" } });
  const existing = await db.workspace.findFirst({ where: { name: "Demo Brand" } });
  if (!existing) {
    const ws = await db.workspace.create({
      data: {
        name: "Demo Brand",
        planId: creator.id,
        members: { create: { userId: admin.id, memberRole: "OWNER" } },
        entitlement: {
          create: {
            maxAccounts: creator.maxAccounts, maxWorkspaces: creator.maxWorkspaces, maxUsers: creator.maxUsers,
            monthlyUnits: creator.monthlyUnits, textInTokens: creator.textInTokens, textOutTokens: creator.textOutTokens,
            economyImages: creator.economyImages, advancedImages: creator.advancedImages, adaptivePosts: creator.adaptivePosts, maxPostChars: creator.maxPostChars, storedMedia: creator.storedMedia, premiumModels: creator.premiumModels,
            storageMb: creator.storageMb,
          },
        },
        wallet: {
          create: {
            textInRemaining: creator.textInTokens, textOutRemaining: creator.textOutTokens,
            economyImages: creator.economyImages, advancedImages: creator.advancedImages, unitsRemaining: creator.monthlyUnits,
            adaptiveRemaining: creator.adaptivePosts,
          },
        },
      },
    });
    console.log("Demo workspace:", ws.id);
  }

  // ---- A few AppSumo codes ----
  const starterTier = await db.ltdTier.findUniqueOrThrow({ where: { key: "ltd_starter" } });
  const proTier = await db.ltdTier.findUniqueOrThrow({ where: { key: "ltd_pro" } });
  const codes = [
    { code: "AS-SOCIOPOST-DEMO01", ltdTierId: starterTier.id },
    { code: "AS-SOCIOPOST-DEMO02", ltdTierId: proTier.id },
  ];
  for (const c of codes) {
    await db.appSumoCode.upsert({ where: { code: c.code }, update: {}, create: c });
  }

  console.log("Seed complete. Admin:", adminEmail);
}

main()
  .then(() => db.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await db.$disconnect();
    process.exit(1);
  });
