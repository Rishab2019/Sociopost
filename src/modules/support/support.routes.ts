import { Router, type Request } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { prisma } from "../../lib/prisma";
import { verifyToken } from "../../lib/auth";
import { honeypot, strictLimiter } from "../../middleware/rateLimit";
import { validate } from "../../middleware/validate";
import { answer, cleanHistory, createTicket, visitorSignInLine } from "./support.service";
import { REFUND_SIGNED_IN, refundVisitor, wantsHuman, wantsRefund } from "./knowledge";
import { listRefundable, requestRefund } from "../billing/refund";

export const supportRouter = Router();

// Public chat: a per-IP cap per minute and per day keeps one visitor from running up the AI bill.
const chatPerMinute = rateLimit({ windowMs: 60_000, max: 12, standardHeaders: true, legacyHeaders: false, message: { error: "You're sending messages very fast. Please wait a moment." } });
const chatPerDay = rateLimit({ windowMs: 24 * 60 * 60_000, max: 150, standardHeaders: true, legacyHeaders: false, message: { error: "That's the chat limit for today. Email us and we'll help." } });
const handoffPerDay = rateLimit({ windowMs: 24 * 60 * 60_000, max: 10, standardHeaders: true, legacyHeaders: false, message: { error: "We already have your requests. The team will reply by email." } });

const message = z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(4000) });

const chatSchema = z.object({
  messages: z.array(message).min(1).max(60),
  page: z.string().max(200).optional(),
  company_site: z.string().optional(),
});

const ASK_FOR_DETAILS = "Of course. I'll pass this to the SocioPost team. Add any details below and they'll reply to your account email.";

// The signed-in user, if any. Visitors who aren't signed in get general answers only;
// handing a question to the team is for signed-in customers.
async function optionalUser(req: Request): Promise<{ id: string; email: string } | null> {
  const h = req.headers.authorization;
  if (!h?.startsWith("Bearer ")) return null;
  try {
    const { sub } = verifyToken(h.slice(7));
    return await prisma.user.findUnique({ where: { id: sub }, select: { id: true, email: true } });
  } catch {
    return null;
  }
}


supportRouter.post("/chat", chatPerMinute, chatPerDay, honeypot(), validate(chatSchema), async (req, res) => {
  const history = cleanHistory(req.body.messages);
  const last = history[history.length - 1];
  if (!last || last.role !== "user") return res.status(422).json({ error: "Send a question to get an answer." });
  const signedIn = !!(await optionalUser(req));
  // A plain "talk to a person" needs no AI call.
  if (wantsHuman(last.content)) {
    return res.json(signedIn ? { reply: ASK_FOR_DETAILS, handoff: true, reason: "asked", signedIn } : { reply: visitorSignInLine(), handoff: false, signedIn });
  }
  // A refund request needs no AI call: the policy is stated the same way every
  // time and the chat shows the customer's own payments.
  if (wantsRefund(last.content)) {
    return res.json(signedIn ? { reply: REFUND_SIGNED_IN, handoff: false, refund: true, signedIn } : { reply: refundVisitor(), handoff: false, signedIn });
  }
  const a = await answer(history, fetch, { signedIn });
  res.json({ reply: a.reply, handoff: a.handoff, reason: a.handoff ? "unanswered" : undefined, refund: signedIn && a.refund ? true : undefined, signedIn });
});

// ---- 7-day refunds, asked for in the chat ----
// Every rule (7 days, once per payment, once per account, never more than was
// paid, owner only) is checked on the server in billing/refund.ts.
const refundPerDay = rateLimit({ windowMs: 24 * 60 * 60_000, max: 20, standardHeaders: true, legacyHeaders: false, message: { error: "Too many refund requests today. Use \"Talk to a person\" and the team will help." } });

supportRouter.get("/refund", strictLimiter, async (req, res) => {
  const user = await optionalUser(req);
  if (!user) return res.status(401).json({ error: "Please sign in to your SocioPost account to see your payments." });
  res.json(await listRefundable(user));
});

// ref is "plan:<id>" or "ltd:<id>", as GET /refund lists it.
const refundSchema = z.object({ ref: z.string().min(5).max(80), confirm: z.literal(true) });

supportRouter.post("/refund", strictLimiter, refundPerDay, validate(refundSchema), async (req, res) => {
  const user = await optionalUser(req);
  if (!user) return res.status(401).json({ error: "Please sign in to your SocioPost account to ask for a refund." });
  const out = await requestRefund(user, req.body.ref, {
    // PayPal wouldn't take it: the team gets it in Admin > Support and by email.
    onFail: async (f) => {
      await createTicket({
        email: f.email,
        userId: f.userId,
        question: `7-day refund for ${f.item} (${f.amountLabel}) didn't go through at PayPal: ${f.problem}. Please refund it by hand in PayPal and reply to the customer. It's listed in Admin > Refunds as failed.`,
        reason: "asked",
        page: "refund",
        transcript: [],
      });
    },
  });
  res.json(out);
});

const handoffSchema = z.object({
  name: z.string().trim().max(120).optional(),
  question: z.string().trim().max(4000).optional(),
  reason: z.enum(["asked", "unanswered"]).optional(),
  messages: z.array(message).max(60).optional(),
  page: z.string().max(200).optional(),
  company_site: z.string().optional(),
});

supportRouter.post("/handoff", strictLimiter, handoffPerDay, honeypot(), validate(handoffSchema), async (req, res) => {
  const transcript = cleanHistory(req.body.messages || []);
  const lastUser = [...transcript].reverse().find((m) => m.role === "user");
  const question = (req.body.question || lastUser?.content || "").trim();
  if (!question) return res.status(422).json({ error: "Tell us what you need help with." });
  const user = await optionalUser(req);
  if (!user) return res.status(401).json({ error: "Please sign in to your SocioPost account to contact the team." });
  await createTicket({
    // The team replies to the account's own email, so nobody can file a ticket in someone else's name.
    email: user.email,
    name: req.body.name || undefined,
    userId: user.id,
    question: question.slice(0, 4000),
    reason: req.body.reason,
    page: req.body.page,
    transcript,
  });
  res.json({ ok: true });
});
