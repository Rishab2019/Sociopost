import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma";
import { MAX_PASSWORD_LENGTH, burnPasswordCheck, hashPassword, signToken, verifyPassword } from "../../lib/auth";
import { randomToken } from "../../lib/crypto";
import { validate } from "../../middleware/validate";
import { authGuard } from "../../middleware/auth";
import { authLimiter, loginPerAccountLimiter, verifyEmailLimiter } from "../../middleware/rateLimit";
import { AppError } from "../../middleware/error";
import { hashPassword as hashPw } from "../../lib/auth";
import { sendPasswordReset, sendVerification, sendWelcome } from "../../lib/email";
import { createAccount, sessionBody } from "./account.service";

export const authRouter = Router();

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(MAX_PASSWORD_LENGTH),
  name: z.string().min(1).max(120).optional(),
  workspaceName: z.string().min(1).max(120).default("My workspace"),
});

// Register -> creates the user, a Free-plan workspace, its entitlement + wallet.
authRouter.post("/register", authLimiter, validate(registerSchema), async (req, res) => {
  const { email, password, name, workspaceName } = req.body as z.infer<typeof registerSchema>;
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new AppError(409, "Email already registered");

  const verifyToken = randomToken();
  const user = await createAccount({
    email,
    passwordHash: await hashPassword(password),
    name,
    workspaceName,
    tokens: { create: { token: verifyToken, kind: "email_verify", expiresAt: new Date(Date.now() + 864e5) } },
  });

  await sendVerification(email, verifyToken, process.env.APP_URL || "http://localhost:4000", name);
  res.status(201).json(sessionBody(signToken({ sub: user.id, role: user.role, sv: user.sessionVersion }), user));
});

const loginSchema = z.object({ email: z.string().email().max(254), password: z.string().max(200) });

// authLimiter caps tries per network address; loginPerAccountLimiter caps wrong
// passwords per email, so one account can't be guessed at from many addresses.
authRouter.post("/login", authLimiter, validate(loginSchema), loginPerAccountLimiter, async (req, res) => {
  const { email, password } = req.body as z.infer<typeof loginSchema>;
  const user = await prisma.user.findUnique({ where: { email }, include: { memberships: { include: { workspace: true } } } });
  // An unknown email still runs one password check, so the answer takes as long
  // and nobody can tell from the timing which emails have accounts.
  const ok = user ? await verifyPassword(password, user.passwordHash) : await burnPasswordCheck(password);
  if (!user || !ok) throw new AppError(401, "Invalid credentials");
  const token = signToken({ sub: user.id, role: user.role, sv: user.sessionVersion });
  res.json({
    token,
    user: { id: user.id, email: user.email, name: user.name, role: user.role, emailVerified: user.emailVerified },
    workspaces: user.memberships.map((m) => ({ id: m.workspaceId, name: m.workspace.name, role: m.memberRole })),
  });
});

authRouter.get("/me", authGuard, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.userId }, include: { memberships: { include: { workspace: true } } } });
  if (!user) throw new AppError(404, "User not found");
  res.json({
    user: { id: user.id, email: user.email, name: user.name, role: user.role, emailVerified: user.emailVerified },
    workspaces: user.memberships.map((m) => ({ id: m.workspaceId, name: m.workspace.name, role: m.memberRole })),
  });
});

// Sign out everywhere else: every other session token stops working. This device
// gets a fresh token so it stays signed in.
authRouter.post("/logout-all", authLimiter, authGuard, async (req, res) => {
  const user = await prisma.user.update({ where: { id: req.userId }, data: { sessionVersion: { increment: 1 } } });
  res.json({ ok: true, token: signToken({ sub: user.id, role: user.role, sv: user.sessionVersion }) });
});

// Send the "confirm your email" link again (signed in, unverified accounts only).
authRouter.post("/resend-verification", verifyEmailLimiter, authGuard, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!user) throw new AppError(404, "User not found");
  if (user.emailVerified) return res.json({ ok: true, alreadyVerified: true });
  const t = await prisma.verificationToken.create({ data: { userId: user.id, token: randomToken(), kind: "email_verify", expiresAt: new Date(Date.now() + 864e5) } });
  await sendVerification(user.email, t.token, process.env.APP_URL || "http://localhost:4000", user.name ?? undefined);
  res.json({ ok: true });
});

// ---- Email verification ----
authRouter.get("/verify", authLimiter, async (req, res) => {
  const token = typeof req.query.token === "string" ? req.query.token : "";
  if (!token) throw new AppError(400, "Invalid or expired token");
  const row = await prisma.verificationToken.findUnique({ where: { token } });
  if (!row || row.kind !== "email_verify" || row.usedAt || row.expiresAt < new Date()) throw new AppError(400, "Invalid or expired token");
  const [user] = await prisma.$transaction([
    prisma.user.update({ where: { id: row.userId }, data: { emailVerified: true } }),
    prisma.verificationToken.update({ where: { id: row.id }, data: { usedAt: new Date() } }),
  ]);
  const base = process.env.APP_URL || "http://localhost:4000";
  // Send the welcome email once the address is confirmed (fire-and-forget).
  sendWelcome(user.email, user.name ?? undefined, base).catch(() => {});
  // Clicked from an email: land the person in the app rather than showing raw JSON.
  res.redirect(`${base}/app?verified=1`);
});

// ---- Password reset ----
const forgotSchema = z.object({ email: z.string().email().max(254) });
authRouter.post("/forgot-password", authLimiter, validate(forgotSchema), async (req, res) => {
  const { email } = req.body as z.infer<typeof forgotSchema>;
  const user = await prisma.user.findUnique({ where: { email } });
  // Always 200 — never reveal whether an email exists.
  if (user) {
    const t = await prisma.verificationToken.create({ data: { userId: user.id, token: randomToken(), kind: "password_reset", expiresAt: new Date(Date.now() + 36e5) } });
    await sendPasswordReset(email, t.token, process.env.APP_URL || "http://localhost:4000", user.name ?? undefined);
  }
  res.json({ ok: true });
});

const resetSchema = z.object({ token: z.string().max(200), password: z.string().min(8).max(MAX_PASSWORD_LENGTH) });
authRouter.post("/reset-password", authLimiter, validate(resetSchema), async (req, res) => {
  const { token, password } = req.body as z.infer<typeof resetSchema>;
  const row = await prisma.verificationToken.findUnique({ where: { token } });
  if (!row || row.kind !== "password_reset" || row.usedAt || row.expiresAt < new Date()) throw new AppError(400, "Invalid or expired token");
  await prisma.$transaction([
    // A new password also ends every session that was signed in with the old one.
    prisma.user.update({ where: { id: row.userId }, data: { passwordHash: await hashPw(password), sessionVersion: { increment: 1 } } }),
    prisma.verificationToken.update({ where: { id: row.id }, data: { usedAt: new Date() } }),
  ]);
  res.json({ ok: true });
});
