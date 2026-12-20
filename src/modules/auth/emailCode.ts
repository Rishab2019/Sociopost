import crypto from "node:crypto";
import { prisma } from "../../lib/prisma";
import { randomToken } from "../../lib/crypto";
import { sendVerificationCode } from "../../lib/email";
import { logger } from "../../lib/logger";

// One-time email codes that confirm a new account's address (NIST SP 800-63B
// out-of-band rules): 6 random digits, valid 10 minutes, accepted once, a few
// wrong guesses per code, and a cap on wrong guesses per account that sending a
// new code does not reset.
export const CODE_LENGTH = 6;
export const CODE_TTL_MS = 10 * 60_000;
export const RESEND_COOLDOWN_MS = 60_000;
export const MAX_ATTEMPTS_PER_CODE = 5;
export const MAX_FAILED_PER_HOUR = 10;
export const CODE_KIND = "email_code";

/** A uniformly random 6-digit code, leading zeros kept. */
export function generateCode(): string {
  return String(crypto.randomInt(0, 10 ** CODE_LENGTH)).padStart(CODE_LENGTH, "0");
}

/** Stored instead of the code. Tied to the account, so equal codes differ per user. */
export function hashCode(userId: string, code: string): string {
  return crypto.createHash("sha256").update(`${userId}:${code}`).digest("hex");
}

/** Constant-time check of a typed code against a stored hash. */
export function codeMatches(userId: string, typed: string, storedHash: string): boolean {
  const a = Buffer.from(hashCode(userId, typed), "hex");
  const b = Buffer.from(storedHash, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** Digits only, so "123 456" or "123-456" pasted from an email still works. */
export function cleanCode(raw: unknown): string {
  return String(raw ?? "").replace(/\D/g, "").slice(0, CODE_LENGTH);
}

/** Seconds until another code may be sent (0 = now). */
export function resendWaitSeconds(lastSentAt: Date | null | undefined, now = Date.now()): number {
  if (!lastSentAt) return 0;
  return Math.max(0, Math.ceil((lastSentAt.getTime() + RESEND_COOLDOWN_MS - now) / 1000));
}

export interface IssueResult {
  sent: boolean; // false when the email provider failed; the person can ask again
  resendIn: number; // seconds until another code can be requested
}

/**
 * Send a fresh code to the account, unless one went out under a minute ago (then
 * nothing is sent and the wait is returned). Older unused codes stop working.
 */
export async function issueCode(user: { id: string; email: string; name?: string | null }, opts: { force?: boolean } = {}): Promise<IssueResult> {
  const last = await prisma.verificationToken.findFirst({ where: { userId: user.id, kind: CODE_KIND }, orderBy: { createdAt: "desc" } });
  const wait = resendWaitSeconds(last?.createdAt);
  if (wait > 0 && !opts.force) return { sent: false, resendIn: wait };

  const code = generateCode();
  await prisma.$transaction([
    prisma.verificationToken.updateMany({ where: { userId: user.id, kind: CODE_KIND, usedAt: null }, data: { usedAt: new Date() } }),
    prisma.verificationToken.create({
      data: { userId: user.id, kind: CODE_KIND, token: randomToken(), codeHash: hashCode(user.id, code), expiresAt: new Date(Date.now() + CODE_TTL_MS) },
    }),
  ]);
  try {
    await sendVerificationCode(user.email, code, user.name ?? undefined);
    return { sent: true, resendIn: Math.ceil(RESEND_COOLDOWN_MS / 1000) };
  } catch (err) {
    logger.error({ err: String(err) }, "could not send the sign-up code email");
    return { sent: false, resendIn: 0 };
  }
}

export type CheckResult =
  | { ok: true }
  | { ok: false; reason: "wrong"; triesLeft: number }
  | { ok: false; reason: "expired" | "locked" | "none" };

/** Check a typed code for an account. Counts wrong guesses; marks the code used on success. */
export async function checkCode(userId: string, typed: string): Promise<CheckResult> {
  const hourAgo = new Date(Date.now() - 60 * 60_000);
  const recent = await prisma.verificationToken.findMany({ where: { userId, kind: CODE_KIND, createdAt: { gte: hourAgo } }, select: { attempts: true } });
  if (recent.reduce((n, r) => n + r.attempts, 0) >= MAX_FAILED_PER_HOUR) return { ok: false, reason: "locked" };

  const row = await prisma.verificationToken.findFirst({ where: { userId, kind: CODE_KIND, usedAt: null }, orderBy: { createdAt: "desc" } });
  if (!row || !row.codeHash) return { ok: false, reason: "none" };
  if (row.expiresAt < new Date()) return { ok: false, reason: "expired" };
  if (row.attempts >= MAX_ATTEMPTS_PER_CODE) return { ok: false, reason: "locked" };

  if (typed.length === CODE_LENGTH && codeMatches(userId, typed, row.codeHash)) {
    // Only one request can use the code, even if two arrive at once.
    const used = await prisma.verificationToken.updateMany({ where: { id: row.id, usedAt: null }, data: { usedAt: new Date() } });
    return used.count === 1 ? { ok: true } : { ok: false, reason: "none" };
  }
  const updated = await prisma.verificationToken.update({ where: { id: row.id }, data: { attempts: { increment: 1 } } });
  const left = MAX_ATTEMPTS_PER_CODE - updated.attempts;
  return left > 0 ? { ok: false, reason: "wrong", triesLeft: left } : { ok: false, reason: "locked" };
}
