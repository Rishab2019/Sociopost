import { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";

export interface NewAccount {
  email: string;
  passwordHash: string;
  name?: string;
  workspaceName: string;
  emailVerified?: boolean;
  googleId?: string;
  // Extra relation writes on the user (e.g. an email-verify token).
  tokens?: Prisma.VerificationTokenCreateNestedManyWithoutUserInput;
}

/** Create a user with a Free-plan workspace, its entitlement and wallet. */
export async function createAccount(a: NewAccount) {
  const free = await prisma.plan.findUniqueOrThrow({ where: { key: "free" } });
  return prisma.user.create({
    data: {
      email: a.email,
      passwordHash: a.passwordHash,
      name: a.name,
      emailVerified: a.emailVerified ?? false,
      googleId: a.googleId,
      tokens: a.tokens,
      memberships: {
        create: {
          memberRole: "OWNER",
          workspace: {
            create: {
              name: a.workspaceName,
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
}

type UserWithWorkspaces = Prisma.UserGetPayload<{ include: { memberships: { include: { workspace: true } } } }>;

/** The JSON the sign-in endpoints return alongside the token. */
export function sessionBody(token: string, user: UserWithWorkspaces) {
  return {
    token,
    user: { id: user.id, email: user.email, name: user.name, role: user.role, emailVerified: user.emailVerified },
    workspaces: user.memberships.map((m) => ({ id: m.workspaceId, name: m.workspace.name, role: m.memberRole })),
  };
}
