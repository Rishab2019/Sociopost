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
