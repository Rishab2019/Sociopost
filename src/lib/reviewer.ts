/** Test logins for payment reviewers that skip the emailed code. Only addresses on sociopostai.com count. */
export function isReviewerLogin(email: string, env: NodeJS.ProcessEnv = process.env): boolean {
  const list = (env.REVIEWER_LOGIN_EMAILS ?? "razorpay-review@sociopostai.com,test@sociopostai.com").toLowerCase().split(",").map((e) => e.trim()).filter((e) => e.endsWith("@sociopostai.com"));
  return list.includes(email.trim().toLowerCase());
}
