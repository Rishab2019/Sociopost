import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma";
import { hashPassword, signToken, verifyPassword } from "../../lib/auth";
import { randomToken } from "../../lib/crypto";
import { validate } from "../../middleware/validate";
import { authGuard } from "../../middleware/auth";
import { authLimiter } from "../../middleware/rateLimit";
import { AppError } from "../../middleware/error";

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
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash: await hashPassword(password),
      name,
      tokens: { create: { token: randomToken(), kind: "email_verify", expiresAt: new Date(Date.now() + 864e5) } },
      memberships: {
        create: {
          memberRole: "OWNER",
          workspace: {
            create: {
              name: workspaceName,
              planId: free.id,
              entitlement: { create: { maxAccounts: free.maxAccounts, monthlyUnits: free.monthlyUnits, textInTokens: free.textInTokens, textOutTokens: free.textOutTokens, economyImages: free.economyImages, advancedImages: free.advancedImages, storageMb: free.storageMb } },
              wallet: { create: { unitsRemaining: free.monthlyUnits } },
            },
          },
        },
      },
    },
    include: { memberships: { include: { workspace: true } } },
  });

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
