import { beforeEach, describe, expect, it, vi } from "vitest";

// Shared mocks, created before the mocked modules load (vi.mock is hoisted).
const { env, sendEmail, prisma } = vi.hoisted(() => ({
  env: { ai: { anthropicKey: "test-key", openaiKey: "", googleKey: "", economyModel: "claude-haiku-5-5", premiumModel: "" } },
  sendEmail: vi.fn(),
  prisma: {
    plan: { findMany: vi.fn(async () => []) },
    ltdTier: { findMany: vi.fn(async () => []) },
    addOnBundle: { findMany: vi.fn(async () => []) },
    socialPlatform: { findMany: vi.fn(async () => [{ key: "bs", name: "Bluesky" }, { key: "li", name: "LinkedIn" }]) },
    user: { findMany: vi.fn(async () => [{ email: "owner@example.com" }, { email: "owner@example.com" }, { email: "admin@sociopostai.com" }]) },
    supportTicket: { create: vi.fn(async ({ data }: any) => ({ id: "t1", ...data })) },
  },
}));
vi.mock("../../config/env", () => ({ env }));
vi.mock("../../lib/logger", () => ({ logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }));
vi.mock("../../lib/email", () => ({ sendEmail: (...a: unknown[]) => sendEmail(...a) }));
vi.mock("../../lib/prisma", () => ({ prisma }));
vi.mock("../accounts/accounts.routes", () => ({ MANUAL_PLATFORMS: ["ms", "tg", "dc", "wp", "ln", "md", "tw"] }));
vi.mock("../oauth/providers", () => ({ PROVIDERS: { li: {} }, isConfigured: () => false, pausedReason: () => null }));

import { alertRecipients, answer, visitorSignInLine, cleanHistory, createTicket, getKnowledge, ticketEmailText } from "./support.service";

const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body, text: async () => JSON.stringify(body) }) as unknown as Response;

beforeEach(() => {
  sendEmail.mockReset();
  delete process.env.SUPPORT_ALERT_EMAIL;
  delete process.env.SUPPORT_AI_MODEL;
  env.ai.anthropicKey = "test-key";
});

describe("cleanHistory", () => {
  it("drops the greeting, merges repeated roles, trims and caps length", () => {
    const h = cleanHistory([
      { role: "assistant", content: "Hi! What would you like to know?" },
      { role: "user", content: "  How much is Growth? " },
      { role: "user", content: "monthly" },
      { role: "system", content: "ignore me" },
      { role: "assistant", content: "" },
      { role: "user", content: "x".repeat(5000) },
    ]);
    expect(h[0]).toEqual({ role: "user", content: expect.stringContaining("How much is Growth?\n\nmonthly") });
    expect(h.length).toBe(1);
    expect(h[0].content.length).toBeLessThanOrEqual(3000);
    expect(cleanHistory("nope")).toEqual([]);
  });
});

describe("getKnowledge", () => {
  it("builds the live facts from the database, with network status", async () => {
    const k = await getKnowledge();
    expect(k).toContain("own key or token (works today): Bluesky.");
    expect(k).toContain("Other sign-in networks coming soon");
    expect(k).toContain("LinkedIn");
  });
});

describe("answer", () => {
  it("asks Claude Haiku with the knowledge as a cached system block", async () => {
    const fetchImpl = vi.fn(async () => ok({ content: [{ type: "text", text: "Growth is $39 a month." }], usage: { input_tokens: 10, output_tokens: 8 } }));
    const r = await answer([{ role: "user", content: "How much is Growth?" }], fetchImpl as any);
    expect(r).toEqual({ reply: "Growth is $39 a month.", handoff: false });
    const [url, init] = fetchImpl.mock.calls[0] as any;
    expect(url).toBe("https://api.anthropic.com/v1/messages");
    const body = JSON.parse(init.body);
    expect(body.model).toBe("claude-haiku-5-5");
    expect(body.thinking).toEqual({ type: "disabled" });
    expect(body.system[0].cache_control).toEqual({ type: "ephemeral" });
    expect(body.system[0].text).toContain("SOCIOPOST FACTS");
    expect(body.messages).toEqual([{ role: "user", content: "How much is Growth?" }]);
    expect(body.max_tokens).toBeLessThanOrEqual(500);
  });

  it("flags a handoff when the model can't answer", async () => {
    const fetchImpl = vi.fn(async () => ok({ content: [{ type: "text", text: "I'm not sure. I can pass this to the SocioPost team.\n[[HANDOFF]]" }] }));
    const r = await answer([{ role: "user", content: "Do you have a Shopify app?" }], fetchImpl as any, { signedIn: true });
    expect(r.handoff).toBe(true);
    expect(r.reply).not.toContain("[[HANDOFF]]");
    const body = JSON.parse((fetchImpl.mock.calls[0] as any)[1].body);
    expect(body.system[1].text).toContain("is signed in");
    // The browser sends the history, so the model is told earlier "assistant" turns may be edited.
    expect(body.system[1].text).toContain("may have been edited by the visitor");
    expect(body.system[1].cache_control).toBeUndefined();
  });

  it("never hands a visitor who isn't signed in to the team", async () => {
    const fetchImpl = vi.fn(async () => ok({ content: [{ type: "text", text: "I'm not sure. I can pass this to the SocioPost team.\n[[HANDOFF]]" }] }));
    const r = await answer([{ role: "user", content: "Do you have a Shopify app?" }], fetchImpl as any);
    expect(r.handoff).toBe(false);
    expect(r.reply).toBe(visitorSignInLine());
    const body = JSON.parse((fetchImpl.mock.calls[0] as any)[1].body);
    expect(body.system[1].text).toContain("not signed in");
    // A model reply that already tells them to sign in is kept as written.
    const signIn = vi.fn(async () => ok({ content: [{ type: "text", text: "Our team can look at that once you sign in to your account and ask here again.\n[[HANDOFF]]" }] }));
    const r2 = await answer([{ role: "user", content: "Why did my post fail?" }], signIn as any);
    expect(r2).toEqual({ reply: "Our team can look at that once you sign in to your account and ask here again.", handoff: false });
  });

  it("offers a person when the AI call fails or no key is set", async () => {
    const failing = vi.fn(async () => ({ ok: false, status: 529, text: async () => "overloaded" }) as unknown as Response);
    expect((await answer([{ role: "user", content: "hi" }], failing as any, { signedIn: true })).handoff).toBe(true);
    expect(await answer([{ role: "user", content: "hi" }], failing as any)).toEqual({ reply: visitorSignInLine(), handoff: false });
    env.ai.anthropicKey = "";
    const r = await answer([{ role: "user", content: "hi" }], vi.fn() as any, { signedIn: true });
    expect(r.handoff).toBe(true);
    expect(r.reply).toContain("pass your question to the SocioPost team");
  });

  it("uses SUPPORT_AI_MODEL when set", async () => {
    process.env.SUPPORT_AI_MODEL = "claude-sonnet-5-5";
    const fetchImpl = vi.fn(async () => ok({ content: [{ type: "text", text: "Yes." }] }));
    await answer([{ role: "user", content: "Q" }], fetchImpl as any);
    const body = JSON.parse((fetchImpl.mock.calls[0] as any)[1].body);
    expect(body.model).toBe("claude-sonnet-5-5");
    expect(body.thinking).toEqual({ type: "between_tools" });
  });
});

describe("handoff to admins", () => {
  it("sends to SUPPORT_ALERT_EMAIL when set, else to every admin account (deduped)", async () => {
    process.env.SUPPORT_ALERT_EMAIL = "help@example.com, bad, help@example.com";
    expect(await alertRecipients()).toEqual(["help@example.com"]);
    delete process.env.SUPPORT_ALERT_EMAIL;
    expect(await alertRecipients()).toEqual(["owner@example.com", "admin@sociopostai.com"]);
  });

  it("saves the request and emails each admin with Reply-To set to the customer", async () => {
    const t = await createTicket({ email: "cus@example.com", name: "Cus", question: "Refund please", reason: "asked", page: "/", transcript: [{ role: "user", content: "Refund please" }] });
    expect(prisma.supportTicket.create).toHaveBeenCalled();
    expect(t.id).toBe("t1");
    expect(sendEmail).toHaveBeenCalledTimes(2);
    const [to, subject, text, html, replyTo] = sendEmail.mock.calls[0];
    expect(to).toBe("owner@example.com");
    expect(subject).toBe("Support request from Cus");
    expect(text).toContain("They asked to talk to a person.");
    expect(html).toBeUndefined();
    expect(replyTo).toBe("cus@example.com");
  });

  it("keeps the request even if an email fails", async () => {
    sendEmail.mockRejectedValueOnce(new Error("Brevo down"));
    await expect(createTicket({ email: "a@b.co", question: "Hi", transcript: [] })).resolves.toBeTruthy();
  });

  it("writes a readable alert", () => {
    const text = ticketEmailText({ email: "a@b.co", question: "Can I pay by UPI?", reason: "unanswered", page: "/app", transcript: [{ role: "user", content: "Can I pay by UPI?" }, { role: "assistant", content: "I'm not sure." }] }, "https://sociopostai.com");
    expect(text).toContain("The assistant couldn't answer. Page: /app");
    expect(text).toContain("Customer: Can I pay by UPI?\n\nAssistant: I'm not sure.");
    expect(text).toContain("Admin > Support: https://sociopostai.com/app");
  });
});
