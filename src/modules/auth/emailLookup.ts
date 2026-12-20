import type { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";

/** Lower-cased and trimmed: the one form an email is stored and compared in. */
export function normalizeEmail(raw: string): string {
  return String(raw ?? "").trim().toLowerCase();
}

/**
 * The account for an email, ignoring case. Accounts made before emails were
 * lower-cased can differ only in case; then the exact spelling wins, else the
 * oldest account (the original one).
 */
export async function findUserByEmail<I extends Prisma.UserInclude | undefined = undefined>(email: string, include?: I) {
  const e = normalizeEmail(email);
  const rows = await prisma.user.findMany({
    where: { email: { equals: e, mode: "insensitive" } },
    orderBy: { createdAt: "asc" },
    take: 5,
    include: include as I,
  });
  return (rows.find((u) => u.email === e) ?? rows[0] ?? null) as Prisma.UserGetPayload<{ include: I }> | null;
}
