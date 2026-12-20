import { describe, expect, it } from "vitest";
import { checkProductionSecrets, insecureSecrets } from "./env";

const strong = "f".repeat(64);
const key = "a".repeat(64);

describe("production secrets", () => {
  it("refuses to start in production with the public development JWT secret", () => {
    const logged: string[] = [];
    expect(() => checkProductionSecrets({ error: (m) => logged.push(m) }, { NODE_ENV: "production", TOKEN_ENC_KEY: key })).toThrow(/JWT_SECRET/);
    expect(() => checkProductionSecrets({ error: () => {} }, { NODE_ENV: "production", JWT_SECRET: "dev-insecure-secret-change-me", TOKEN_ENC_KEY: key })).toThrow(/JWT_SECRET/);
  });

  it("starts with real secrets, and warns (but starts) on the development token key", () => {
    const logged: string[] = [];
    expect(() => checkProductionSecrets({ error: (m) => logged.push(m) }, { NODE_ENV: "production", JWT_SECRET: strong, TOKEN_ENC_KEY: key })).not.toThrow();
    expect(logged).toEqual([]);
    expect(() => checkProductionSecrets({ error: (m) => logged.push(m) }, { NODE_ENV: "production", JWT_SECRET: strong })).not.toThrow();
    expect(logged.join(" ")).toMatch(/TOKEN_ENC_KEY/);
  });

  it("warns about a short JWT secret", () => {
    expect(insecureSecrets({ JWT_SECRET: "short", TOKEN_ENC_KEY: key }).warn.join(" ")).toMatch(/32 characters/);
  });

  it("does nothing outside production", () => {
    expect(() => checkProductionSecrets({ error: () => {} }, { NODE_ENV: "development" })).not.toThrow();
  });
});
