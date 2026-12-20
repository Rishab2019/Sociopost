import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../config/env";

export interface JwtPayload {
  sub: string; // userId
  role: "USER" | "ADMIN";
  // The account's sessionVersion when this token was issued. Tokens issued before
  // this existed have none and count as version 0.
  sv?: number;
}

// Only HMAC-SHA256 tokens signed with our own secret are ever accepted.
const ALG = "HS256" as const;

// bcrypt reads at most 72 bytes; longer passwords are refused at sign-up.
export const MAX_PASSWORD_LENGTH = 72;

export async function hashPassword(pw: string): Promise<string> {
  return bcrypt.hash(pw, 10);
}

export async function verifyPassword(pw: string, hash: string): Promise<boolean> {
  return bcrypt.compare(pw, hash);
}

// A real hash to compare against when the email isn't registered, so a wrong
// email takes as long as a wrong password and the timing doesn't reveal which
// emails have accounts.
let dummyHash: Promise<string> | null = null;
export async function burnPasswordCheck(pw: string): Promise<false> {
  dummyHash ??= bcrypt.hash("sociopost-not-a-real-password", 10);
  await bcrypt.compare(pw, await dummyHash);
  return false;
}

export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, env.jwtSecret, { expiresIn: env.jwtExpiresIn, algorithm: ALG } as jwt.SignOptions);
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, env.jwtSecret, { algorithms: [ALG] }) as JwtPayload;
}

/** True when a token's session version still matches the account's. */
export function sessionStillValid(payload: Pick<JwtPayload, "sv">, user: { sessionVersion?: number | null }): boolean {
  return (payload.sv ?? 0) === (user.sessionVersion ?? 0);
}
