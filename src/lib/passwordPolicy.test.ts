import { describe, expect, it } from "vitest";
import { passwordProblem } from "./passwordPolicy";

describe("new password rules", () => {
  it("accepts a reasonable password, spaces and accents included", () => {
    expect(passwordProblem("blue river 42")).toBeNull();
    expect(passwordProblem("crème brûlée!")).toBeNull();
  });
  it("refuses short, common or repeated passwords", () => {
    expect(passwordProblem("abc123")).toMatch(/at least 8/);
    expect(passwordProblem("Password123")).toMatch(/too common/);
    expect(passwordProblem("aaaaaaaaaa")).toMatch(/too common/);
  });
  it("refuses the email's own name as the password", () => {
    expect(passwordProblem("swatikumar", "SwatiKumar@example.com")).toMatch(/email/);
  });
  it("refuses passwords bcrypt would cut short instead of silently ignoring the rest", () => {
    expect(passwordProblem("é".repeat(40))).toMatch(/at most 72/);
    expect(passwordProblem("x".repeat(72).replace(/^x/, "y"))).toBeNull();
  });
});
