import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma";
import { hashPassword, signToken, verifyPassword } from "../../lib/auth";
import { randomToken } from "../../lib/crypto";
import { validate } from "../../middleware/validate";
import { authGuard } from "../../middleware/auth";
import { authLimiter } from "../../middleware/rateLimit";
import { AppError } from "../../middleware/error";
import { hashPassword as hashPw } from "../../lib/auth";
import { sendPasswordReset, sendVerification, sendWelcome } from "../../lib/email";

export const authRouter = Router();

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(1).optional(),
  workspaceName: z.string().min(1).default("My workspace"),
});

// Register -> creates the user, a Free-plan workspace, its entitlement + wallet.
authRouter.post("/register", authLimiter, validate(registerSchema), async (req, res) => {
  const { email, password, name, workspaceName } = req.body as z.infer<typeof registerSchema>;
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new AppError(409, "Email already registered");

  const free = await prisma.plan.findUniqueOrThrow({ where: { key: "free" } });
  const verifyToken = randomToken();
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash: await hashPassword(password),
      name,
      tokens: { create: { token: verifyToken, kind: "email_verify", expiresAt: new Date(Date.now() + 864e5) } },
      memberships: {
        create: {
          memberRole: "OWNER",
          workspace: {
            create: {
              name: workspaceName,
              planId: free.id,
              entitlement: { create: { maxAccounts: free.maxAccounts, monthlyUnits: free.monthlyUnits, textInTokens: free.textInTokens, textOutTokens: free.textOutTokens, economyImages: free.economyImages, advancedImages: free.advancedImages, maxPostChars: free.maxPostChars, maxAccountsPerPost: free.maxAccountsPerPost, storedMedia: free.storedMedia, storageMb: free.storageMb } },
              wallet: { create: { unitsRemaining: free.monthlyUnits } },
            },
          },
        },
      },
    },
    include: { memberships: { include: { workspace: true } } },
  });

  await sendVerification(email, verifyToken, process.env.APP_URL || "http://localhost:4000", name);
  const token = signToken({ sub: user.id, role: user.role });
  res.status(201).json({ token, user: { id: user.id, email: user.email, name: user.name, role: user.role }, workspaces: user.memberships.map((m) => ({ id: m.workspaceId, name: m.workspace.name, role: m.memberRole })) });
});

const loginSchema = z.object({ email: z.string().email(), password: z.string() });

authRouter.post("/login", authLimiter, validate(loginSchema), async (req, res) => {
  const { email, password } = req.body as z.infer<typeof loginSchema>;
  const user = await prisma.user.findUnique({ where: { email }, include: { memberships: { include: { workspace: true } } } });
  if (!user || !(await verifyPassword(password, user.passwordHash))) throw new AppError(401, "Invalid credentials");
  const token = signToken({ sub: user.id, role: user.role });
  res.json({
    token,
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
    workspaces: user.memberships.map((m) => ({ id: m.workspaceId, name: m.workspace.name, role: m.memberRole })),
  });
});

authRouter.get("/me", authGuard, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.userId }, include: { memberships: { include: { workspace: true } } } });
  if (!user) throw new AppError(404, "User not found");
  res.json({
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
    workspaces: user.memberships.map((m) => ({ id: m.workspaceId, name: m.workspace.name, role: m.memberRole })),
  });
});

// ---- Email verification ----
authRouter.get("/verify", async (req, res) => {
  const token = req.query.token as string;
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
const forgotSchema = z.object({ email: z.string().email() });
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

const resetSchema = z.object({ token: z.string(), password: z.string().min(8) });
authRouter.post("/reset-password", authLimiter, validate(resetSchema), async (req, res) => {
  const { token, password } = req.body as z.infer<typeof resetSchema>;
  const row = await prisma.verificationToken.findUnique({ where: { token } });
  if (!row || row.kind !== "password_reset" || row.usedAt || row.expiresAt < new Date()) throw new AppError(400, "Invalid or expired token");
  await prisma.$transaction([
    prisma.user.update({ where: { id: row.userId }, data: { passwordHash: await hashPw(password) } }),
    prisma.verificationToken.update({ where: { id: row.id }, data: { usedAt: new Date() } }),
  ]);
  res.json({ ok: true });
});
