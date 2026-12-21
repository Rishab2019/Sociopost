import { describe, expect, it } from "vitest";
import { isReviewerLogin } from "./auth.routes";

describe("isReviewerLogin", () => {
  it("lets only the reviewer's test login skip the email code", () => {
    expect(isReviewerLogin("razorpay-review@sociopostai.com", {} as NodeJS.ProcessEnv)).toBe(true);
    expect(isReviewerLogin("Razorpay-Review@SocioPostAI.com", {} as NodeJS.ProcessEnv)).toBe(true);
    expect(isReviewerLogin("someone@gmail.com", {} as NodeJS.ProcessEnv)).toBe(false);
    expect(isReviewerLogin("test@sociopostai.com", {} as NodeJS.ProcessEnv)).toBe(true);
    expect(isReviewerLogin("other@sociopostai.com", {} as NodeJS.ProcessEnv)).toBe(false);
  });
  it("takes its list from REVIEWER_LOGIN_EMAILS, own domain only", () => {
    const env = { REVIEWER_LOGIN_EMAILS: "a@sociopostai.com, b@gmail.com" } as NodeJS.ProcessEnv;
    expect(isReviewerLogin("a@sociopostai.com", env)).toBe(true);
    expect(isReviewerLogin("b@gmail.com", env)).toBe(false);
    expect(isReviewerLogin("razorpay-review@sociopostai.com", env)).toBe(false);
  });
});
