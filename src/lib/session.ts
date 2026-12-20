import { prisma } from "./prisma";
import { sessionStillValid, verifyToken } from "./auth";

export interface SessionUser {
  id: string;
  email: string;
  role: "USER" | "ADMIN";
  emailVerified: boolean;
  sessionVersion: number;
}

/**
 * The account behind a bearer token, or null. Checks the signature, that the
 * account still exists, and that the session wasn't ended (password reset or
 * "sign out of all devices"). The role always comes from the database, so an
 * admin who is demoted loses admin access straight away.
 */
export async function sessionFromToken(token: string): Promise<SessionUser | null> {
  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    return null;
  }
  if (!payload?.sub || typeof payload.sub !== "string") return null;
  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { id: true, email: true, role: true, emailVerified: true, sessionVersion: true },
  });
  if (!user || !sessionStillValid(payload, user)) return null;
  return user as SessionUser;
}

/** Same, from an Authorization header ("Bearer ..."). */
export async function sessionFromHeader(header: string | undefined): Promise<SessionUser | null> {
  if (!header?.startsWith("Bearer ")) return null;
  return sessionFromToken(header.slice(7));
}
