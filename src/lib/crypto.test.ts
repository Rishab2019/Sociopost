import { describe, expect, it } from "vitest";
import { decrypt, encrypt, randomCode } from "./crypto";

describe("crypto", () => {
  it("round-trips a token through AES-256-GCM", () => {
    const secret = "oauth-access-token-abc123";
    const sealed = encrypt(secret);
    expect(sealed).not.toContain(secret); // ciphertext, not plaintext
    expect(decrypt(sealed)).toBe(secret);
  });

  it("produces a different ciphertext each time (random IV)", () => {
    expect(encrypt("same")).not.toBe(encrypt("same"));
  });

  it("generates unpredictable, prefixed codes", () => {
    const c = randomCode();
    expect(c).toMatch(/^AS-SOCIOPOST-[0-9A-F]+$/);
    expect(randomCode()).not.toBe(randomCode());
  });
});
