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

  // Extra admins: ADMIN_EMAILS (comma-separated) in the host's environment lists
  // existing accounts to make admins. Only the role changes; their own password,
  // plan and workspaces stay as they are. Accounts that don't exist yet are skipped,
  // so sign up first and the next deploy promotes the account.
  const extraAdmins = (process.env.ADMIN_EMAILS || "")
    .split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  if (extraAdmins.length) {
    const promoted = await db.user.updateMany({
      where: { email: { in: extraAdmins, mode: "insensitive" } },
      data: { role: Role.ADMIN },
    });
    console.log(`Extra admins: ${promoted.count} of ${extraAdmins.length} listed accounts found and set to admin.`);
  }

  // Admin = unlimited: bump every workspace the admin owns to huge allowances so
  // nothing is ever gated or charged for them. Runs each deploy (idempotent).
  const BIG = 1_000_000;
  // Every site admin's workspaces (the main admin and anyone in ADMIN_EMAILS).
  const adminWs = await db.workspaceMember.findMany({ where: { user: { role: Role.ADMIN } }, select: { workspaceId: true } });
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
    // Google Business was removed (Dec 2026). The row is kept, switched off, so old posts still load.
    { key: "gb", name: "Google Business", authMethod: "oauth2", apiCost: "free", enabled: false },
    // Added Dec 2026 in place of Google Business. Open to every plan (no minPlanKey).
    { key: "px", name: "Pixelfed", authMethod: "api_key", apiCost: "free" },
    { key: "lm", name: "Lemmy", authMethod: "api_key", apiCost: "free" },
    { key: "ns", name: "Nostr", authMethod: "api_key", apiCost: "free" },
    { key: "tu", name: "Tumblr", authMethod: "oauth2", apiCost: "free" },
    // Snapchat posts through Snap's Public Profile API once Snap allow-lists the app.
    { key: "sn", name: "Snapchat", authMethod: "oauth2", apiCost: "free", needsApproval: true },
    { key: "dc", name: "Discord", authMethod: "bot_token", apiCost: "free" },
    { key: "vk", name: "VK", authMethod: "oauth2", apiCost: "free" },
    { key: "ln", name: "LINE", authMethod: "api_key", apiCost: "quota" },
    { key: "md", name: "Medium", authMethod: "oauth2", apiCost: "free" },
    { key: "wp", name: "WordPress", authMethod: "oauth2", apiCost: "free" },
    // Added Dec 2026. All connect with the customer's own token or webhook, except
    // Blogger (sign in with Google). Open to every plan.
    { key: "mk", name: "Misskey", authMethod: "api_key", apiCost: "free" },
    { key: "sl", name: "Slack", authMethod: "webhook", apiCost: "free" },
    { key: "mx", name: "Matrix", authMethod: "api_key", apiCost: "free" },
    { key: "mm", name: "Mattermost", authMethod: "webhook", apiCost: "free" },
    { key: "mt", name: "Microsoft Teams", authMethod: "webhook", apiCost: "free" },
    { key: "gh", name: "Ghost", authMethod: "api_key", apiCost: "free" },
    { key: "dv", name: "DEV", authMethod: "api_key", apiCost: "free" },
    { key: "hn", name: "Hashnode", authMethod: "api_key", apiCost: "free" },
    { key: "wf", name: "Write.as", authMethod: "api_key", apiCost: "free" },
    { key: "bg", name: "Blogger", authMethod: "oauth2", apiCost: "free" },
  ];
  for (const p of platforms) {
    await db.socialPlatform.upsert({ where: { key: p.key }, update: p, create: p });
  }

  // ---- Subscription plans ----
  // Limits follow the final pricing decisions (Dec 2026): accounts, workspaces, seats,
  // AI text and images per plan. Premium-model text comes only from add-on packs.
  // Allowances are sized so gross margin stays above 50% (monthly and annual) even if a customer
  // uses ALL of it, on Claude Haiku 5.5 / Sonnet 5.5 text rates and Google's listed 1K image
  // prices plus 18% GST (about $0.04 Nano Banana 2 Lite, $0.08 Nano Banana 2). One "AI post" ~ 2,000 input + 800 output tokens.
  // Publishing runs on the platforms' free APIs, so posts a month sets the plan, not cost
  // (X still needs the workspace's own keys). AI text, images and storage are metered.
  // Plans differ by posts a month (one post to any of your accounts counts once).
  // No plan connects more than 20 social accounts.
  const MAX_ACC = 20;
  const UNL_POSTS = 100000; // adaptivePosts >= this renders as "Unlimited scheduling"
  const UNL_UNITS = 1000000;
  const tok = (aiPosts: number) => ({ i: BigInt(aiPosts * 2000), o: BigInt(aiPosts * 800) });
  // tin/tout set the economy text allowance in tokens directly, for plans whose
  // input/output split differs from the 2,000/800 per-post estimate.
  const plan = (o: { key: string; name: string; price: number; acc: number; ws: number; users: number; ai: number; prem: number; eco: number; adv: number; gb: number; chars: number; media: number; posts: number; units: number; perPost: number; order: number; tin?: number; tout?: number; features?: any }) => {
    const base = tok(o.ai - o.prem), pr = tok(o.prem);
    const e = o.tin != null && o.tout != null ? { i: BigInt(o.tin), o: BigInt(o.tout) } : base;
    return {
      key: o.key, name: o.name, monthlyPrice: o.price, annualPrice: o.price * 10, // annual = 2 months free
      maxAccounts: o.acc, maxWorkspaces: o.ws, maxUsers: o.users, monthlyUnits: o.units, adaptivePosts: o.posts,
      textInTokens: e.i, textOutTokens: e.o, premiumTextInTokens: pr.i, premiumTextOutTokens: pr.o,
      economyImages: o.eco, advancedImages: o.adv, premiumModels: o.prem > 0, storageMb: o.gb * 1000,
      maxPostChars: o.chars, maxAccountsPerPost: o.perPost, storedMedia: o.media, displayOrder: o.order, ...(o.features ? { features: o.features } : {}),
    };
  };
  // Image counts set 16 Dec for 50% margin on yearly plans at full use, at the real cost
  // Google billing shows (about 19 rupees an image, advanced taken as twice that).
  // Business gets 200 cheap images and no advanced ones, the split that keeps it at 50%.
  const plans = [
    plan({ key: "free", name: "Free", price: 0, acc: 1, ws: 1, users: 1, ai: 0, prem: 0, eco: 0, adv: 0, gb: 0, chars: 1800, media: 0, posts: 2, units: 2, perPost: 2, order: 0 }),
    plan({ key: "solo", name: "Solo", price: 700, acc: 20, ws: 1, users: 1, ai: 150, prem: 0, eco: 6, adv: 0, gb: 4, chars: 2400, media: 50, posts: 30, units: 30 * MAX_ACC, perPost: 5, order: 1 }),
    plan({ key: "starter", name: "Starter", price: 1200, acc: 20, ws: 2, users: 1, ai: 250, prem: 0, eco: 12, adv: 0, gb: 10, chars: 2700, media: 200, posts: 100, units: 100 * MAX_ACC, perPost: 10, order: 2 }),
    plan({ key: "creator", name: "Creator", price: 2900, acc: 20, ws: 5, users: 2, ai: 750, prem: 0, eco: 25, adv: 0, gb: 20, chars: 3000, media: 500, posts: 400, units: 400 * MAX_ACC, perPost: 15, order: 3 }),
    plan({ key: "growth", name: "Growth", price: 5900, acc: 20, ws: 10, users: 5, ai: 1500, prem: 0, tin: 3 * M, tout: 1 * M, eco: 40, adv: 6, gb: 40, chars: 5000, media: 2000, posts: 1200, units: 1200 * MAX_ACC, perPost: 20, order: 4 }),
    plan({ key: "agency", name: "Agency", price: 11900, acc: 20, ws: 20, users: 10, ai: 3000, prem: 0, tin: 6 * M, tout: 2 * M, eco: 80, adv: 13, gb: 80, chars: 10000, media: 5000, posts: 3000, units: 3000 * MAX_ACC, perPost: 20, order: 5 }),
    // Business/Enterprise: custom-priced (contact sales), quoted from $199/mo. features.custom drives
    // the "Custom" label in the UI; these are the default limits a $199 deal starts from.
    { ...plan({ key: "enterprise", name: "Business", price: 0, acc: 20, ws: 1000, users: 1000, ai: 6000, prem: 1000, eco: 200, adv: 0, gb: 200, chars: 20000, media: 20000, posts: UNL_POSTS, units: UNL_UNITS, perPost: 20, order: 6, features: { custom: true, unlimitedPosting: true, fromPrice: 19900 } as any }), annualPrice: 0 },
  ];
  for (const p of plans) {
    // Price is set only when a plan is first created. On later deploys we sync
    // everything EXCEPT price/annualPrice, so a price changed in the admin panel is
    // preserved and never silently reverts on the next deploy.
    const { monthlyPrice, annualPrice, ...syncable } = p;
    await db.plan.upsert({ where: { key: p.key }, update: syncable, create: p });
  }
  // One-time roll-out of the Dec 2026 price update: only move plans still sitting at
  // the previous default price, so any price customised in the admin panel is left
  // alone. Idempotent — a no-op once prices are at the new values.
  const priceMoves: Array<[string, number, number]> = [
    ["solo", 500, 700], ["starter", 900, 1200], ["creator", 1900, 2900],
    ["growth", 3900, 5900], ["agency", 7900, 11900],
  ];
  for (const [key, oldP, newP] of priceMoves) {
    await db.plan.updateMany({ where: { key, monthlyPrice: oldP }, data: { monthlyPrice: newP, annualPrice: newP * 10 } });
  }
  // Hidden $1-a-month plan for testing PayPal auto-renew with real money. Not
  // listed anywhere (active: false); bought only from /app?buy=test_dollar.
  // Free's limits, so it gives nothing extra. Kept, not deleted, because a
  // workspace may still point at it.
  const testPlan = { ...plan({ key: "test_dollar", name: "Test ($1)", price: 100, acc: 1, ws: 1, users: 1, ai: 0, prem: 0, eco: 0, adv: 0, gb: 0, chars: 1800, media: 0, posts: 2, units: 2, perPost: 1, order: 0 }), annualPrice: 0, active: false };
  await db.plan.upsert({ where: { key: testPlan.key }, update: testPlan, create: testPlan });
  // Free publishes now only: no AI writing, no AI images, no media library and no
  // storage quota (manual uploads still work, kept only for the post). Workspaces
  // copied their allowance at signup, so sync existing Free ones too. Only the
  // monthly allowance changes; anything already in a wallet (including a bought
  // pack) stays until used, and the next monthly reset refills to 0.
  // Admin workspaces keep their unlimited allowance from above.
  const free = plans.find((p) => p.key === "free")!;
  await db.entitlement.updateMany({
    where: { workspace: { plan: { key: "free" }, ltdTierId: null }, workspaceId: { notIn: adminWs.map((m) => m.workspaceId) } },
    data: {
      maxAccounts: free.maxAccounts, maxWorkspaces: free.maxWorkspaces, maxUsers: free.maxUsers,
      monthlyUnits: free.monthlyUnits, adaptivePosts: free.adaptivePosts, maxPostChars: free.maxPostChars, maxAccountsPerPost: free.maxAccountsPerPost,
      textInTokens: 0n, textOutTokens: 0n, premiumTextInTokens: 0n, premiumTextOutTokens: 0n,
      economyImages: 0, advancedImages: 0, storedMedia: 0, storageMb: 0, premiumModels: false,
    },
  });

  // ---- Lifetime tiers (direct pre-order + AppSumo). Economy text only; images via add-ons.
  // Net payout covers 3 years of full use with >50% margin on Haiku 5.5 rates (direct ~70%,
  // AppSumo at a 65% payout ~55%). Neither competitor sells a lifetime plan.
  const ltd = (o: { key: string; name: string; price: number; acc: number; ws: number; users: number; ai: number; img: number; mb: number; chars: number; media: number; posts: number; units: number; perPost: number; order: number }) => {
    const t = tok(o.ai);
    return { key: o.key, name: o.name, oneTimePrice: o.price, maxAccounts: o.acc, maxWorkspaces: o.ws, maxUsers: o.users, monthlyUnits: o.units, textInTokens: t.i, textOutTokens: t.o, adaptivePosts: o.posts, maxPostChars: o.chars, maxAccountsPerPost: o.perPost, storedMedia: o.media, storageMb: o.mb, economyImages: o.img, displayOrder: o.order };
  };
  // Images are shrunk in the browser to 1600px WebP before upload (~0.2-0.4 MB each),
  // so each deal gets about 0.5 MB per saved image: enough for its images, nothing more.
  const ltds = [
    ltd({ key: "ltd_starter", name: "LTD Starter", price: 13900, acc: 10, ws: 3, users: 1, ai: 30, img: 0, mb: 50, chars: 2700, media: 100, posts: 60, units: 60 * MAX_ACC, perPost: 5, order: 0 }),
    ltd({ key: "ltd_pro", name: "LTD Professional", price: 26900, acc: 20, ws: 8, users: 2, ai: 60, img: 0, mb: 150, chars: 3000, media: 300, posts: 200, units: 200 * MAX_ACC, perPost: 10, order: 1 }),
    ltd({ key: "ltd_agency", name: "LTD Agency", price: 44900, acc: 20, ws: 20, users: 3, ai: 100, img: 0, mb: 500, chars: 5000, media: 1000, posts: 400, units: 400 * MAX_ACC, perPost: 20, order: 2 }),
  ];
  for (const l of ltds) {
    await db.ltdTier.upsert({ where: { key: l.key }, update: l, create: l });
  }

  // ---- Temporary $1 live-payment test tier (toggled by ENABLE_DOLLAR_TEST) ----
  // When the flag is on, create a $1 one-time tier for verifying the real
  // capture -> webhook -> entitlement flow cheaply. When off, remove it so it
  // never appears in production. Safe to delete: it owns no workspaces/codes.
  const DOLLAR_TEST_KEY = "ltd_test_dollar";
  if (process.env.ENABLE_DOLLAR_TEST === "true") {
    const testTier = ltd({ key: DOLLAR_TEST_KEY, name: "$1 Live Test", price: 100, acc: 1, ws: 1, users: 1, ai: 1, img: 0, mb: 0, chars: 2000, media: 0, posts: 1, units: 1, perPost: 1, order: 99 });
    await db.ltdTier.upsert({ where: { key: DOLLAR_TEST_KEY }, update: testTier, create: testTier });
  } else {
    await db.ltdTier.deleteMany({ where: { key: DOLLAR_TEST_KEY } });
  }

  // ---- Add-on bundles (allowances tuned for >50% margin even on premium routing) ----
  const addons = [
    { key: "mini_boost", name: "Mini Boost", price: 299, textInTokens: BigInt(0.2 * M), textOutTokens: BigInt(0.06 * M), economyImages: 3, adaptivePosts: 2, displayOrder: 0 },
    { key: "creator_boost", name: "Creator Boost", price: 499, textInTokens: BigInt(0.35 * M), textOutTokens: BigInt(0.1 * M), economyImages: 7, adaptivePosts: 4, displayOrder: 1 },
    { key: "creator_plus", name: "Creator Plus", price: 999, textInTokens: BigInt(0.5 * M), textOutTokens: BigInt(0.2 * M), advancedImages: 8, adaptivePosts: 8, premiumModels: true, displayOrder: 2 },
    { key: "growth_pack", name: "Growth Pack", price: 1999, textInTokens: BigInt(1 * M), textOutTokens: BigInt(0.4 * M), advancedImages: 17, adaptivePosts: 15, extraAccounts: 5, extraWorkspaces: 2, displayOrder: 3 },
    { key: "pro_pack", name: "Professional Pack", price: 3999, textInTokens: BigInt(2 * M), textOutTokens: BigInt(0.8 * M), advancedImages: 35, adaptivePosts: 40, extraAccounts: 10, extraUsers: 3, premiumModels: true, displayOrder: 4 },
    { key: "agency_pack", name: "Agency Pack", price: 6999, textInTokens: BigInt(4 * M), textOutTokens: BigInt(1.5 * M), advancedImages: 63, adaptivePosts: 100, extraAccounts: 20, extraUsers: 5, premiumModels: true, displayOrder: 5 },
    // Also 50 MB / 100 saved images, so a full image library can grow (about $0.001 a month).
    // 10 images for $9. About 84% margin at Google's listed $0.04 an image (Nano Banana 2 Lite at 1K plus GST),
    // and still about 64% if an image really costs about 19 rupees ($0.22).
    { key: "image_pack", name: "Image Pack", price: 900, economyImages: 10, storageMb: 50, storedMedia: 100, displayOrder: 6 },
  ];
  for (const a of addons) {
    await db.addOnBundle.upsert({ where: { key: a.key }, update: a, create: a });
  }

  // ---- AI providers & models (provider-independent; real rates editable in admin) ----
  const mock = await db.aIProvider.upsert({ where: { key: "mock" }, update: { name: "Mock (no key)" }, create: { key: "mock", name: "Mock (no key)" } });
  const openai = await db.aIProvider.upsert({ where: { key: "openai" }, update: { name: "OpenAI" }, create: { key: "openai", name: "OpenAI" } });
  const anthropic = await db.aIProvider.upsert({ where: { key: "anthropic" }, update: { name: "Anthropic" }, create: { key: "anthropic", name: "Anthropic" } });
  const google = await db.aIProvider.upsert({ where: { key: "google" }, update: { name: "Google" }, create: { key: "google", name: "Google" } });
  // Live text = Claude Haiku 5.5 (economy) / Claude Sonnet 5.5 (premium). Live images =
  // gpt-image-2.5-sunburst (low quality for economy, high for advanced). The retired
  // Claude 3.5 and gpt-image-1 rows stay listed but disabled, so existing databases
  // switch over on the next seed.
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
    // Retired models (Claude 3.5, gpt-image-1), kept so existing rows get switched off.
    { providerId: anthropic.id, key: "claude-3-5-haiku-latest", kind: "text", tier: "economy", inPerMTokUsd: 0.8, outPerMTokUsd: 4, enabled: false },
    { providerId: anthropic.id, key: "claude-3-5-sonnet-latest", kind: "text", tier: "premium", inPerMTokUsd: 3, outPerMTokUsd: 15, enabled: false },
    { providerId: openai.id, key: "gpt-image-1-eco", kind: "image", tier: "economy", perImageUsd: 0.011, enabled: false },
    { providerId: openai.id, key: "gpt-image-1-adv", kind: "image", tier: "advanced_image", perImageUsd: 0.04, enabled: false },
    // Live text models (Anthropic Claude 5.5), prices per million tokens.
    { providerId: anthropic.id, key: "claude-haiku-5-5", kind: "text", tier: "economy", inPerMTokUsd: 0.1, outPerMTokUsd: 0.5, enabled: true },
    { providerId: anthropic.id, key: "claude-sonnet-5-5", kind: "text", tier: "premium", inPerMTokUsd: 2, outPerMTokUsd: 10, enabled: true },
    // OpenAI image rows kept but DISABLED (not using OpenAI for now, per product choice).
    { providerId: openai.id, key: "gpt-image-2.5-sunburst-eco", kind: "image", tier: "economy", perImageUsd: 0.006, enabled: false },
    { providerId: openai.id, key: "gpt-image-2.5-sunburst-adv", kind: "image", tier: "advanced_image", perImageUsd: 0.053, enabled: false },
    // Live image models (Google), tiered by plan:
    //   economy (cheap plans) = Nano Banana 2 Lite (gemini-3.1-flash-lite-image) — fastest/cheapest.
    //   advanced (premium plans) = Nano Banana 2 (gemini-3.1-flash-image) — the full workhorse.
    { providerId: google.id, key: "gemini-3.1-flash-lite-image-eco", kind: "image", tier: "economy", perImageUsd: 0.04, enabled: true },
    { providerId: google.id, key: "gemini-3.1-flash-image-adv", kind: "image", tier: "advanced_image", perImageUsd: 0.08, enabled: true },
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
