import { Router, type Response } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma";
import { burnPasswordCheck, hashPassword, signToken, verifyPassword } from "../../lib/auth";
import { randomToken } from "../../lib/crypto";
import { validate } from "../../middleware/validate";
import { authGuard } from "../../middleware/auth";
import { authLimiter, codeLimiter, loginPerAccountLimiter, verifyEmailLimiter } from "../../middleware/rateLimit";
import { AppError } from "../../middleware/error";
import { sendPasswordReset, sendVerification, sendWelcome } from "../../lib/email";
import { logger } from "../../lib/logger";
import { passwordProblem } from "../../lib/passwordPolicy";
import { createAccount, sessionBody } from "./account.service";
import { CODE_TTL_MS, checkCode, cleanCode, issueCode } from "./emailCode";
import { findUserByEmail } from "./emailLookup";

export const authRouter = Router();

const appUrl = () => process.env.APP_URL || "http://localhost:4000";
const include = { memberships: { include: { workspace: true } } } as const;

// Email addresses are matched without regard to case or surrounding spaces, so
// "Ana@Example.com" and "ana@example.com" are one account.
const emailField = z.string().trim().toLowerCase().pipe(z.string().email("Enter a valid email address.").max(254));

function fail(res: Response, status: number, code: string, error: string, extra: Record<string, unknown> = {}) {
  return res.status(status).json({ error, code, ...extra });
}

// Sent with every "check your email for a code" answer.
function codeStep(email: string, r: { sent: boolean; resendIn: number }) {
  return { verificationRequired: true, email, emailSent: r.sent, resendIn: r.resendIn, expiresInMinutes: CODE_TTL_MS / 60_000 };
}

const registerSchema = z.object({
  email: emailField,
  password: z.string().max(500),
  name: z.string().trim().min(1, "Please enter your name.").max(120),
  workspaceName: z.string().trim().max(120).optional(),
});

// Register: makes the account and emails a 6-digit code. Nobody is signed in until
// the code is entered. An email that already has an account gets a clear answer
// (code EMAIL_TAKEN) so the app can send the person to the log-in screen; it never
// signs anyone in.
authRouter.post("/register", authLimiter, async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, 422, "INVALID", parsed.error.issues[0]?.message || "Check the form and try again.", { details: parsed.error.flatten() });
  const { email, password, name } = parsed.data;
  const problem = passwordProblem(password, email);
  if (problem) return fail(res, 422, "WEAK_PASSWORD", problem, { field: "password" });

  if (await findUserByEmail(email)) {
    return fail(res, 409, "EMAIL_TAKEN", "An account with this email already exists. Log in instead, or reset your password if you've forgotten it.", { email });
  }

  let user;
  try {
    user = await createAccount({ email, passwordHash: await hashPassword(password), name, workspaceName: parsed.data.workspaceName || "My workspace" });
  } catch (err: any) {
    // Two sign-ups for the same email at once: the database keeps the first.
    if (err?.code === "P2002") return fail(res, 409, "EMAIL_TAKEN", "An account with this email already exists. Log in instead.", { email });
    throw err;
  }
  const sent = await issueCode(user, { force: true });
  res.status(201).json(codeStep(email, sent));
});

const verifyCodeSchema = z.object({ email: emailField, code: z.string().max(20) });

// Enter the emailed code: confirms the address and signs the person in.
authRouter.post("/verify-code", codeLimiter, validate(verifyCodeSchema), async (req, res) => {
  const { email } = req.body as z.infer<typeof verifyCodeSchema>;
  const code = cleanCode((req.body as { code: string }).code);
  const user = await findUserByEmail(email, include);
  if (!user) return fail(res, 400, "CODE_WRONG", "That code isn't right. Check the latest email from SocioPost.");
  if (user.emailVerified) return fail(res, 409, "ALREADY_VERIFIED", "This email is already confirmed. Log in with your password.", { email });

  const result = await checkCode(user.id, code);
  if (!result.ok) {
    if (result.reason === "wrong") return fail(res, 400, "CODE_WRONG", `That code isn't right. ${result.triesLeft} ${result.triesLeft === 1 ? "try" : "tries"} left.`, { triesLeft: result.triesLeft });
    if (result.reason === "expired") return fail(res, 400, "CODE_EXPIRED", "That code has expired. Send a new one.");
    if (result.reason === "locked") return fail(res, 429, "CODE_LOCKED", "Too many wrong codes. Send a new code, or wait an hour if this keeps happening.");
    return fail(res, 400, "CODE_NONE", "That code is no longer valid. Send a new one.");
  }
  const verified = await prisma.user.update({ where: { id: user.id }, data: { emailVerified: true }, include });
  sendWelcome(verified.email, verified.name ?? undefined, appUrl()).catch(() => {});
  res.json({ ...sessionBody(signToken({ sub: verified.id, role: verified.role, sv: verified.sessionVersion }), verified), verifiedNow: true });
});

const resendSchema = z.object({ email: emailField });

// Send another code. Same answer whether or not the email has an unconfirmed
// account, apart from the wait time, which only applies to real accounts.
authRouter.post("/resend-code", verifyEmailLimiter, validate(resendSchema), async (req, res) => {
  const { email } = req.body as z.infer<typeof resendSchema>;
  const user = await findUserByEmail(email);
  if (!user || user.emailVerified) return res.json(codeStep(email, { sent: true, resendIn: 60 }));
  const r = await issueCode(user);
  if (!r.sent && r.resendIn > 0) return fail(res, 429, "RESEND_WAIT", `You can ask for another code in ${r.resendIn} seconds.`, { resendIn: r.resendIn });
  res.json(codeStep(email, r));
});

const loginSchema = z.object({ email: emailField, password: z.string().max(500) });

/** Test logins for payment reviewers that skip the emailed code. Only addresses on sociopostai.com count. */
export function isReviewerLogin(email: string, env: NodeJS.ProcessEnv = process.env): boolean {
  const list = (env.REVIEWER_LOGIN_EMAILS ?? "razorpay-review@sociopostai.com").toLowerCase().split(",").map((e) => e.trim()).filter((e) => e.endsWith("@sociopostai.com"));
  return list.includes(email.trim().toLowerCase());
}

// authLimiter caps tries per network address; loginPerAccountLimiter caps wrong
// passwords per email, so one account can't be guessed at from many addresses.
authRouter.post("/login", authLimiter, validate(loginSchema), loginPerAccountLimiter, async (req, res) => {
  const { email, password } = req.body as z.infer<typeof loginSchema>;
  const user = await findUserByEmail(email, include);
  // An unknown email still runs one password check, so the answer takes as long
  // and nobody can tell from the timing which emails have accounts.
  const ok = user ? await verifyPassword(password, user.passwordHash) : await burnPasswordCheck(password);
  if (!user || !ok) return fail(res, 401, "BAD_CREDENTIALS", "Wrong email or password.");
  // Right password, but the address was never confirmed: send a code instead of
  // signing in. (Accounts made with Google are confirmed by Google.)
  if (!user.emailVerified && !user.googleId && isReviewerLogin(user.email)) {
    // The payment reviewer's test login (REVIEWER_LOGIN_EMAILS) signs in with its
    // password alone; its email is marked confirmed on the first right password.
    await prisma.user.update({ where: { id: user.id }, data: { emailVerified: true } });
    user.emailVerified = true;
    logger.info({ userId: user.id }, "reviewer test login confirmed without a code");
  }
  if (!user.emailVerified && !user.googleId) {
    const r = await issueCode(user);
    return res.status(403).json({ error: "Confirm your email to finish signing in. We've sent you a code.", code: "EMAIL_NOT_VERIFIED", ...codeStep(user.email, r) });
  }
  res.json(sessionBody(signToken({ sub: user.id, role: user.role, sv: user.sessionVersion }), user));
});

authRouter.get("/me", authGuard, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.userId }, include });
  if (!user) throw new AppError(404, "User not found");
  res.json({
    user: { id: user.id, email: user.email, name: user.name, role: user.role, emailVerified: user.emailVerified, google: !!user.googleId },
    workspaces: user.memberships.map((m) => ({ id: m.workspaceId, name: m.workspace.name, role: m.memberRole })),
  });
});

// Change the name shown in the app and in emails.
authRouter.patch("/me", authGuard, validate(z.object({ name: z.string().trim().min(1, "Please enter your name.").max(120) })), async (req, res) => {
  const user = await prisma.user.update({ where: { id: req.userId }, data: { name: (req.body as { name: string }).name } });
  res.json({ ok: true, name: user.name });
});

// Change password while signed in: needs the current password. Every other device
// is signed out; this one gets a fresh token and stays signed in.
const changePwSchema = z.object({ currentPassword: z.string().max(500), newPassword: z.string().max(500) });
authRouter.post("/change-password", authLimiter, authGuard, validate(changePwSchema), async (req, res) => {
  const { currentPassword, newPassword } = req.body as z.infer<typeof changePwSchema>;
  const user = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!user) throw new AppError(404, "User not found");
  if (!(await verifyPassword(currentPassword, user.passwordHash))) return fail(res, 400, "BAD_CURRENT", "Your current password isn't right.", { field: "currentPassword" });
  const problem = passwordProblem(newPassword, user.email);
  if (problem) return fail(res, 422, "WEAK_PASSWORD", problem, { field: "newPassword" });
  if (currentPassword === newPassword) return fail(res, 422, "SAME_PASSWORD", "Pick a password that's different from your current one.", { field: "newPassword" });
  const updated = await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(newPassword), sessionVersion: { increment: 1 } } });
  res.json({ ok: true, token: signToken({ sub: updated.id, role: updated.role, sv: updated.sessionVersion }) });
});

// Sign out everywhere else: every other session token stops working. This device
// gets a fresh token so it stays signed in.
authRouter.post("/logout-all", authLimiter, authGuard, async (req, res) => {
  const user = await prisma.user.update({ where: { id: req.userId }, data: { sessionVersion: { increment: 1 } } });
  res.json({ ok: true, token: signToken({ sub: user.id, role: user.role, sv: user.sessionVersion }) });
});

// Send the "confirm your email" link again (signed in, unverified accounts only;
// these are accounts made before sign-up codes existed).
authRouter.post("/resend-verification", verifyEmailLimiter, authGuard, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!user) throw new AppError(404, "User not found");
  if (user.emailVerified) return res.json({ ok: true, alreadyVerified: true });
  const t = await prisma.verificationToken.create({ data: { userId: user.id, token: randomToken(), kind: "email_verify", expiresAt: new Date(Date.now() + 864e5) } });
  await sendVerification(user.email, t.token, appUrl(), user.name ?? undefined);
  res.json({ ok: true });
});

// ---- Email verification link (older emails) ----
authRouter.get("/verify", authLimiter, async (req, res) => {
  const token = typeof req.query.token === "string" ? req.query.token : "";
  const row = token ? await prisma.verificationToken.findUnique({ where: { token } }) : null;
  // A link from an email always lands in the app, with a message, never on raw JSON.
  if (!row || row.kind !== "email_verify" || row.usedAt || row.expiresAt < new Date()) return res.redirect(`${appUrl()}/app?verify_error=1`);
  const [user] = await prisma.$transaction([
    prisma.user.update({ where: { id: row.userId }, data: { emailVerified: true } }),
    prisma.verificationToken.update({ where: { id: row.id }, data: { usedAt: new Date() } }),
  ]);
  sendWelcome(user.email, user.name ?? undefined, appUrl()).catch(() => {});
  res.redirect(`${appUrl()}/app?verified=1`);
});

// ---- Password reset ----
const forgotSchema = z.object({ email: emailField });
authRouter.post("/forgot-password", authLimiter, validate(forgotSchema), async (req, res) => {
  const { email } = req.body as z.infer<typeof forgotSchema>;
  const user = await findUserByEmail(email);
  // Always the same answer: never reveal whether an email has an account.
  if (user) {
    const t = await prisma.verificationToken.create({ data: { userId: user.id, token: randomToken(), kind: "password_reset", expiresAt: new Date(Date.now() + 36e5) } });
    try {
      await sendPasswordReset(user.email, t.token, appUrl(), user.name ?? undefined);
    } catch (err) {
      logger.error({ err: String(err) }, "could not send the password reset email");
    }
  }
  res.json({ ok: true });
});

async function liveResetToken(token: string) {
  const row = token ? await prisma.verificationToken.findUnique({ where: { token } }) : null;
  return row && row.kind === "password_reset" && !row.usedAt && row.expiresAt >= new Date() ? row : null;
}

// Lets the reset screen say straight away that a link is old, before anyone types.
authRouter.post("/reset-password/check", authLimiter, validate(z.object({ token: z.string().max(200) })), async (req, res) => {
  res.json({ valid: !!(await liveResetToken((req.body as { token: string }).token)) });
});

const resetSchema = z.object({ token: z.string().max(200), password: z.string().max(500) });
authRouter.post("/reset-password", authLimiter, validate(resetSchema), async (req, res) => {
  const { token, password } = req.body as z.infer<typeof resetSchema>;
  const row = await liveResetToken(token);
  if (!row) return fail(res, 400, "RESET_EXPIRED", "This reset link has expired or was already used. Ask for a new one.");
  const owner = await prisma.user.findUnique({ where: { id: row.userId } });
  const problem = passwordProblem(password, owner?.email);
  if (problem) return fail(res, 422, "WEAK_PASSWORD", problem, { field: "password" });
  await prisma.$transaction([
    // A new password also ends every session signed in with the old one. Using the
    // emailed link proves the person reads that inbox, so the address is confirmed.
    prisma.user.update({ where: { id: row.userId }, data: { passwordHash: await hashPassword(password), sessionVersion: { increment: 1 }, emailVerified: true } }),
    prisma.verificationToken.update({ where: { id: row.id }, data: { usedAt: new Date() } }),
  ]);
  res.json({ ok: true, email: owner?.email });
});
