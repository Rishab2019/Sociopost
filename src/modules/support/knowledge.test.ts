import { describe, expect, it } from "vitest";
import { aiPosts, buildKnowledge, formatAddOns, formatLtds, formatNetworks, formatPlans, parseReply, REFUND_SIGNED_IN, refundVisitor, SIGNED_IN_NOTE, staticFacts, VISITOR_NOTE, visitorSignIn, wantsHuman, wantsRefund, type PlanRow } from "./knowledge";

const M = 1_000_000;
const plan = (o: Partial<PlanRow> & { key: string; name: string }): PlanRow => ({
  monthlyPrice: 0, annualPrice: 0, maxAccounts: 20, maxWorkspaces: 1, maxUsers: 1, maxAccountsPerPost: 20,
  adaptivePosts: 30, maxPostChars: 2400, textInTokens: 0, textOutTokens: 0, economyImages: 0, advancedImages: 0,
  storageMb: 0, premiumModels: false, features: {}, ...o,
});

const site = { supportEmail: "support@sociopostai.com", legalName: "SociopostAI", country: "India", paymentsEnabled: false, upiEnabled: false };

describe("aiPosts", () => {
  it("matches the landing page: the scarcer of input/2000 and output/800", () => {
    expect(aiPosts({ textInTokens: 3 * M, textOutTokens: 1 * M })).toBe(1250);
    expect(aiPosts({ textInTokens: "600000", textOutTokens: BigInt(400000) })).toBe(300);
    expect(aiPosts({})).toBe(0);
  });
});

describe("formatPlans", () => {
  it("describes free, paid and custom plans with real numbers", () => {
    const text = formatPlans([
      plan({ key: "free", name: "Free", maxAccounts: 1, adaptivePosts: 2, maxPostChars: 1800 }),
      plan({ key: "growth", name: "Growth", monthlyPrice: 3900, annualPrice: 39000, maxWorkspaces: 10, maxUsers: 5, maxAccountsPerPost: 15, adaptivePosts: 1200, textInTokens: 3 * M, textOutTokens: 1 * M, economyImages: 40, advancedImages: 6, storageMb: 40000, maxPostChars: 5000 }),
      plan({ key: "enterprise", name: "Business", maxWorkspaces: 1000, features: { custom: true, fromPrice: 19900 } }),
    ]);
    expect(text).toContain("Free: $0 forever. 1 account");
    expect(text).toContain("2 posts/month published right away (no scheduling)");
    expect(text).toContain("Growth: $39/month, or $33/month billed yearly ($390/year, 2 months free)");
    expect(text).toContain("20 accounts (15 per post), 10 brands, 1,200 posts/month, 1,250 AI posts/month, 46 AI images/month, 5 seats, 40 GB storage");
    expect(text).toContain("Business: custom price, from $199/month");
  });
});

describe("formatLtds", () => {
  it("lists lifetime tiers and hides test tiers", () => {
    const text = formatLtds([
      { key: "ltd_starter", name: "LTD Starter", oneTimePrice: 13900, maxAccounts: 10, maxWorkspaces: 3, maxUsers: 1, maxAccountsPerPost: 5, adaptivePosts: 60, textInTokens: 60000, textOutTokens: 24000, economyImages: 0 },
      { key: "ltd_dollar_test", name: "$1 Live Test", oneTimePrice: 100, maxAccounts: 1, maxWorkspaces: 1, maxUsers: 1, adaptivePosts: 1, economyImages: 0 },
    ]);
    expect(text).toContain("Starter lifetime: $139 once. 10 accounts (5 per post), 3 brands, 60 posts/month, 30 AI posts/month included");
    expect(text).not.toContain("Live Test");
  });
});

describe("formatAddOns", () => {
  it("says what each add-on adds", () => {
    const text = formatAddOns([
      { key: "growth_pack", name: "Growth Pack", price: 1999, textInTokens: 1 * M, textOutTokens: 0.4 * M, advancedImages: 17, adaptivePosts: 15, extraAccounts: 5, extraWorkspaces: 2 },
      { key: "image_pack", name: "Image Pack", price: 900, economyImages: 10, storageMb: 50, storedMedia: 100 },
    ]);
    expect(text).toContain("Growth Pack: $19.99. about 500 extra AI posts, 17 AI images, 15 extra adaptive posts, 5 extra accounts, 2 extra brands.");
    expect(text).toContain("Image Pack: $9. 10 AI images, 50 MB more storage, 100 more saved media.");
  });
});

describe("formatNetworks", () => {
  it("splits networks by how they connect and whether they're switched on", () => {
    const text = formatNetworks([
      { key: "bs", name: "Bluesky", connect: "manual", ready: true },
      { key: "tw", name: "X", connect: "manual", ready: true },
      { key: "li", name: "LinkedIn", connect: "oauth", ready: true },
      { key: "ig", name: "Instagram", connect: "oauth", ready: false, soonReason: "meta_review" },
      { key: "pi", name: "Pinterest", connect: "oauth", ready: false, soonReason: "keys" },
      { key: "sn", name: "Snapchat", connect: "assisted", ready: false },
    ]);
    expect(text).toContain("own key or token (works today): Bluesky, X.");
    expect(text).toContain("(switched on today): LinkedIn.");
    expect(text).toContain("waiting on Meta's approval");
    expect(text).toMatch(/Meta approves SocioPost, with no date promised\): Instagram\./);
    expect(text).toContain("Other sign-in networks coming soon (they show \"Coming soon\" in Accounts and can't be connected yet): Pinterest.");
    expect(text).toContain("Not available for posting yet: Snapchat.");
  });
});

describe("staticFacts", () => {
  it("says payments aren't open when they aren't", () => {
    expect(staticFacts(site)).toContain("Payments are not open yet");
    expect(staticFacts({ ...site, paymentsEnabled: true, upiEnabled: true })).toContain("Buyers in India can instead pay in rupees with Razorpay");
  });
  it("is honest about features still being built and about X", () => {
    const t = staticFacts(site);
    expect(t).toContain("Link in bio is not available yet");
    expect(t).toContain("Automations (paid plans)");
    expect(t).toContain("SocioPost does not provide X access");
    expect(t).toContain("support@sociopostai.com");
  });
});

describe("buildKnowledge", () => {
  it("puts the rules first and every section after them", () => {
    const k = buildKnowledge({ site, plans: [], ltds: [], addons: [], networks: [] });
    expect(k.startsWith("You are SocioPost's support assistant")).toBe(true);
    for (const h of ["SOCIOPOST FACTS", "MONTHLY PLANS", "LIFETIME DEALS", "ADD-ONS", "NETWORKS RIGHT NOW"]) expect(k).toContain(h);
    expect(k).toContain("[[HANDOFF]]");
  });
});

describe("parseReply", () => {
  it("strips the handoff token and flags it", () => {
    expect(parseReply("I'm not sure about that. I can pass this to the team.\n[[HANDOFF]]")).toEqual({ text: "I'm not sure about that. I can pass this to the team.", handoff: true, refund: false });
    expect(parseReply("Growth is $39 a month.")).toEqual({ text: "Growth is $39 a month.", handoff: false, refund: false });
    expect(parseReply("ok [[ handoff ]]").handoff).toBe(true);
  });
});

describe("wantsHuman", () => {
  it("catches plain requests for a person", () => {
    for (const t of ["Can I talk to a human?", "real person please", "I want to speak to support", "contact the team", "agent"]) expect(wantsHuman(t)).toBe(true);
  });
  it("leaves ordinary questions to the assistant", () => {
    for (const t of ["How much is Growth?", "Does it post to Instagram?", "What is a brand?", ""]) expect(wantsHuman(t)).toBe(false);
  });
});

describe("common questions", () => {
  // The facts each common question needs are in what the assistant is given.
  const k = buildKnowledge({
    site: { ...site, paymentsEnabled: true, upiEnabled: true },
    plans: [
      plan({ key: "free", name: "Free", maxAccounts: 1, adaptivePosts: 2, maxPostChars: 1800 }),
      plan({ key: "growth", name: "Growth", monthlyPrice: 3900, annualPrice: 39000, adaptivePosts: 1200, textInTokens: 3 * M, textOutTokens: 1 * M }),
      plan({ key: "enterprise", name: "Business", features: { custom: true, fromPrice: 19900 } }),
    ],
    ltds: [{ key: "ltd_starter", name: "LTD Starter", oneTimePrice: 13900, maxAccounts: 10, maxWorkspaces: 3, maxUsers: 1, adaptivePosts: 60, textInTokens: 60000, textOutTokens: 24000, economyImages: 0 }],
    addons: [{ key: "image_pack", name: "Image Pack", price: 900, economyImages: 10 }],
    networks: [{ key: "ig", name: "Instagram", connect: "oauth", ready: false, soonReason: "meta_review" }, { key: "bs", name: "Bluesky", connect: "manual", ready: true }],
  });
  const cases: Array<[string, string[]]> = [
    ["How much is the Growth plan?", ["Growth: $39/month", "2 months free"]],
    ["Is there a free plan?", ["Free: $0 forever", "no scheduling"]],
    ["Do you have a lifetime deal?", ["Starter lifetime: $139 once", "Redeem a code"]],
    ["Can I pay with UPI?", ["pay in rupees with Razorpay (UPI", "does not renew by itself"]],
    ["Can I post to Instagram?", ["Instagram", "Coming soon", "Meta approves SocioPost"]],
    ["How do I connect Bluesky?", ["App Passwords"]],
    ["Do you provide X/Twitter access?", ["SocioPost does not provide X access", "developer.x.com"]],
    ["Can I use my own ChatGPT key?", ["own Claude, ChatGPT or Gemini key"]],
    ["Do you have RSS automation?", ["Blog to posts", "RSS or Atom feed", "paid plans"]],
    ["Can I get a refund?", ["7-day refund, no questions asked", "within 7 days of paying", "each account can get one refund", "never more", "Free plan", "lifetime deal bought on sociopostai.com", "lifetime code stops working", "[[REFUND]]"]],
    ["How do I delete my account?", ["Delete my SocioPost account", "within 30 days"]],
    ["Do you have an enterprise plan?", ["from $199/month", "Contact us"]],
    ["I forgot my password", ["Forgot password?", "1 hour", "Continue with Google"]],
    ["I didn't get my sign-up code", ["6-digit code", "Send a new code", "spam"]],
    ["Can I buy more AI images?", ["Image Pack: $9", "10 AI images"]],
  ];
  for (const [q, facts] of cases) {
    it(q, () => { for (const f of facts) expect(k).toContain(f); });
  }
});

describe("visitors and signed-in customers", () => {
  it("tells visitors to sign in before the team can help", () => {
    expect(VISITOR_NOTE).toContain("not signed in");
    expect(VISITOR_NOTE).toContain("sociopostai.com/app");
    const line = visitorSignIn("help@example.com");
    expect(line).toContain("Sign in");
    expect(line).toContain("If you can't sign in, email help@example.com");
    expect(line).toContain("Contact us");
  });
  it("lets signed-in customers reach the team at their account email", () => {
    expect(SIGNED_IN_NOTE).toContain("is signed in");
    expect(SIGNED_IN_NOTE).toContain("account email");
  });
});

describe("7-day refunds in the chat", () => {
  it("spots short refund requests, not other questions", () => {
    for (const t of ["I want a refund", "refund please", "Can I get my money back?", "how do refunds work", "I'd like a reimbursement"]) expect(wantsRefund(t)).toBe(true);
    for (const t of ["How much is Growth?", "Can I connect Bluesky?", "", "x".repeat(250) + " refund"]) expect(wantsRefund(t)).toBe(false);
  });
  it("states the policy the same way every time", () => {
    expect(REFUND_SIGNED_IN).toContain("within 7 days");
    expect(REFUND_SIGNED_IN).toContain("no questions asked");
    expect(REFUND_SIGNED_IN).toContain("one refund");
    expect(refundVisitor()).toContain("Sign in");
  });
  it("reads the [[REFUND]] token and strips it from the reply", () => {
    expect(parseReply("You can get a refund within 7 days.\n[[REFUND]]")).toEqual({ text: "You can get a refund within 7 days.", handoff: false, refund: true });
    expect(parseReply("Hi [[HANDOFF]]")).toEqual({ text: "Hi", handoff: true, refund: false });
  });
  it("never lets the assistant claim it made or refused a refund", () => {
    expect(VISITOR_NOTE).toContain("don't use [[REFUND]]");
  });
});
