import { prisma } from "../../lib/prisma";

// Before 20 Dec 2026, sign-up compared emails letter for letter, so "Ana@x.com"
// and "ana@x.com" could become two accounts. This finds such groups so an admin
// can decide what to do; nothing here changes or deletes an account.

export interface DuplicateAccount {
  id: string;
  email: string;
  name: string | null;
  createdAt: Date;
  emailVerified: boolean;
  google: boolean;
  role: string;
  workspaces: { id: string; name: string; plan: string | null; lifetime: string | null; posts: number; socialAccounts: number }[];
}
export interface DuplicateGroup { email: string; accounts: DuplicateAccount[] }

/** Lower-cased emails that more than one account uses. */
export async function duplicateEmailKeys(): Promise<string[]> {
  const rows = await prisma.$queryRaw<{ e: string }[]>`SELECT lower(trim(email)) AS e FROM "User" GROUP BY 1 HAVING count(*) > 1 ORDER BY 1`;
  return rows.map((r) => r.e);
}

/** Every group of accounts whose emails differ only in capitals or spaces, oldest account first. */
export async function findDuplicateEmailGroups(): Promise<DuplicateGroup[]> {
  const keys = await duplicateEmailKeys();
  const groups: DuplicateGroup[] = [];
  for (const key of keys) {
    const users = await prisma.user.findMany({
      where: { email: { equals: key, mode: "insensitive" } },
      orderBy: { createdAt: "asc" },
      include: {
        memberships: {
          include: {
            workspace: { include: { plan: { select: { name: true } }, ltdTier: { select: { name: true } }, _count: { select: { posts: true, socialAccounts: true } } } },
          },
        },
      },
    });
    groups.push({
      email: key,
      accounts: users.map((u) => ({
        id: u.id,
        email: u.email,
        name: u.name,
        createdAt: u.createdAt,
        emailVerified: u.emailVerified,
        google: !!u.googleId,
        role: u.role,
        workspaces: u.memberships.map((m) => ({
          id: m.workspace.id,
          name: m.workspace.name,
          plan: m.workspace.plan?.name ?? null,
          lifetime: m.workspace.ltdTier?.name ?? null,
          posts: m.workspace._count.posts,
          socialAccounts: m.workspace._count.socialAccounts,
        })),
      })),
    });
  }
  return groups;
}
