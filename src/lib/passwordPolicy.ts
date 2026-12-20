import { MAX_PASSWORD_LENGTH } from "./auth";

// Password rules for new passwords (sign-up and reset), after OWASP's
// Authentication Cheat Sheet and NIST SP 800-63B: a minimum length, no
// composition rules, every character allowed, no silent truncation, and a block
// on the passwords attackers try first.
export const MIN_PASSWORD_LENGTH = 8;

// The most common leaked passwords of 8+ characters (lower-cased).
const COMMON = new Set([
  "password", "password1", "password12", "password123", "password1234", "passw0rd", "p@ssw0rd", "p@ssword",
  "12345678", "123456789", "1234567890", "12345678910", "123123123", "11111111", "00000000", "87654321",
  "qwertyuiop", "qwerty123", "qwerty12", "1q2w3e4r", "1q2w3e4r5t", "1qaz2wsx", "zaq12wsx", "asdfghjkl",
  "iloveyou", "iloveyou1", "sunshine", "princess", "football", "baseball", "superman", "starwars",
  "welcome1", "welcome123", "abc12345", "abcd1234", "admin123", "administrator", "letmein1", "trustno1",
  "whatever", "computer", "internet", "michelle", "jennifer", "corvette", "mercedes", "sociopost",
  "sociopost1", "sociopost123", "changeme", "monkey123", "dragon123", "freedom1", "qwerty1234", "aa123456",
]);

/** Why a new password isn't acceptable, or null when it's fine. */
export function passwordProblem(pw: string, email?: string): string | null {
  if (pw.length < MIN_PASSWORD_LENGTH) return `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  // bcrypt only reads 72 bytes; refuse rather than silently ignore the rest.
  if (Buffer.byteLength(pw, "utf8") > MAX_PASSWORD_LENGTH) return `Use at most ${MAX_PASSWORD_LENGTH} characters (fewer if you use emoji or accents).`;
  const lower = pw.toLowerCase();
  if (COMMON.has(lower) || /^(.)\1+$/.test(pw)) return "That password is too common. Pick something harder to guess.";
  const local = (email || "").split("@")[0].toLowerCase();
  if (local.length >= 4 && lower === local) return "Don't use your email address as your password.";
  return null;
}
