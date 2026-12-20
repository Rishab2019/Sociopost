import { describe, expect, it, vi } from "vitest";
vi.mock("../../lib/prisma", () => ({ prisma: {} }));
vi.mock("../../lib/email", () => ({ sendVerificationCode: vi.fn() }));
import { CODE_LENGTH, cleanCode, codeMatches, generateCode, hashCode, resendWaitSeconds } from "./emailCode";

describe("sign-up email codes", () => {
  it("are 6 digits, leading zeros kept, and vary", () => {
    const codes = new Set(Array.from({ length: 200 }, generateCode));
    for (const c of codes) expect(c).toMatch(/^\d{6}$/);
    expect(codes.size).toBeGreaterThan(190);
  });
  it("are stored as a per-account hash, never as the code", () => {
    const h = hashCode("u1", "123456");
    expect(h).not.toContain("123456");
    expect(hashCode("u2", "123456")).not.toBe(h);
    expect(codeMatches("u1", "123456", h)).toBe(true);
    expect(codeMatches("u1", "123457", h)).toBe(false);
    expect(codeMatches("u2", "123456", h)).toBe(false);
  });
  it("accept codes pasted with spaces or dashes", () => {
    expect(cleanCode(" 123 456 ")).toBe("123456");
    expect(cleanCode("123-456")).toBe("123456");
    expect(cleanCode("12345678").length).toBe(CODE_LENGTH);
    expect(cleanCode(undefined)).toBe("");
  });
  it("make people wait a minute between sends", () => {
    const now = Date.now();
    expect(resendWaitSeconds(null, now)).toBe(0);
    expect(resendWaitSeconds(new Date(now - 10_000), now)).toBe(50);
    expect(resendWaitSeconds(new Date(now - 61_000), now)).toBe(0);
  });
});
