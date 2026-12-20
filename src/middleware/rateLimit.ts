import rateLimit from "express-rate-limit";
import type { Request, Response, NextFunction } from "express";

export const apiLimiter = rateLimit({
  windowMs: 60_000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests, slow down." },
});

// Tighter limit for auth endpoints to blunt credential stuffing.
export const authLimiter = rateLimit({
  windowMs: 15 * 60_000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many attempts, try again later." },
});

// Wrong passwords per email address (on top of authLimiter's per-address cap), so
// one account can't be guessed at from many network addresses. Successful sign-ins
// don't count. Runs after validate(), so the email is already checked.
export const loginPerAccountLimiter = rateLimit({
  windowMs: 15 * 60_000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  keyGenerator: (req: Request) => `login:${String(req.body?.email || "").trim().toLowerCase()}`,
  message: { error: "Too many wrong passwords for this account. Wait 15 minutes, or use \"Forgot password\"." },
});

// "Send the confirmation email again": a few per hour per address.
export const verifyEmailLimiter = rateLimit({
  windowMs: 60 * 60_000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "We've sent a few already. Check your inbox and spam folder, or try again in an hour." },
});

// Typing the 6-digit sign-up code: per network address, on top of the per-code and
// per-account caps in emailCode.ts.
export const codeLimiter = rateLimit({
  windowMs: 15 * 60_000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many tries. Wait a few minutes and try again.", code: "RATE_LIMITED" },
});

// Redeeming lifetime codes: slows down anyone guessing codes.
export const redeemLimiter = rateLimit({
  windowMs: 15 * 60_000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many code attempts. Please wait 15 minutes and try again." },
});

// Tight limit for public write forms and payment-order creation/capture.
// These are unauthenticated and either side-effecting (create PayPal/Razorpay
// orders) or spam targets (waitlist/enquiry), so they get a hard per-IP cap.
export const strictLimiter = rateLimit({
  windowMs: 60_000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests, please wait a moment and try again." },
});

// Backstop for the expensive AI endpoints, on top of per-workspace credit
// metering. Blunts cost-spike abuse from a single source even with BYOK.
export const aiLimiter = rateLimit({
  windowMs: 60_000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "You're generating very fast — please slow down a moment." },
});

// Honeypot: a hidden field real users never fill. Bots that auto-fill every
// field get silently accepted (fake 200) without any work being done, so they
// can't tell they were blocked. Pass the field name the form uses.
export function honeypot(field = "company_site") {
  return (req: Request, res: Response, next: NextFunction) => {
    const val = (req.body && req.body[field]) || "";
    if (typeof val === "string" && val.trim().length > 0) {
      // Look successful to the bot; do nothing.
      return res.status(200).json({ ok: true });
    }
    next();
  };
}
