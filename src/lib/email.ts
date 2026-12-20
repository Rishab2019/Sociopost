import nodemailer from "nodemailer";
import { logger } from "./logger";
import { verifyEmailHtml, verificationCodeEmailHtml, welcomeEmailHtml, receiptEmailHtml, passwordResetEmailHtml, type ReceiptData } from "./emailTemplates";

// Transactional email. Prefers Brevo's HTTP API (port 443 — works on hosts like
// Render that block outbound SMTP ports). Falls back to SMTP if only SMTP_URL is
// set, and to logging if neither is configured.
const smtpUrl = process.env.SMTP_URL || "";
const brevoKey = process.env.BREVO_API_KEY || "";
const from = process.env.MAIL_FROM || "SocioPost <no-reply@sociopostai.com>";

const transport = smtpUrl ? nodemailer.createTransport(smtpUrl) : null;

// Split "Name <email@x>" into Brevo's { name, email } sender shape.
function parseFrom(f: string): { name?: string; email: string } {
  const m = f.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
  if (m) return { name: m[1].replace(/^"|"$/g, "").trim() || undefined, email: m[2].trim() };
  return { email: f.trim() };
}

// replyTo: where a reply should go (e.g. the customer, on a support alert to the admin).
export async function sendEmail(to: string, subject: string, text: string, html?: string, replyTo?: string): Promise<void> {
  // 1) Brevo HTTP API (recommended — not blocked by SMTP port filtering).
  if (brevoKey) {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": brevoKey, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ sender: parseFrom(from), to: [{ email: to }], subject, htmlContent: html || undefined, textContent: text, ...(replyTo ? { replyTo: { email: replyTo } } : {}) }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`Brevo API ${res.status}: ${body.slice(0, 400)}`);
    }
    return;
  }
  // 2) SMTP fallback.
  if (transport) {
    await transport.sendMail({ from, to, subject, text, html, ...(replyTo ? { replyTo } : {}) });
    return;
  }
  // 3) Nothing configured — log instead of sending (dev).
  logger.info({ to, subject }, "[email:dev] (no email transport configured — logging instead of sending)");
}

export async function sendVerification(to: string, token: string, baseUrl: string, name?: string) {
  const link = `${baseUrl}/api/auth/verify?token=${token}`;
  const text = `Welcome to SocioPost! Confirm your email to get started: ${link}`;
  await sendEmail(to, "Confirm your SocioPost email", text, verifyEmailHtml({ link, name }));
}

export async function sendVerificationCode(to: string, code: string, name?: string) {
  const text = `Your SocioPost code is ${code}. Enter it on the sign-up screen to confirm your email. It expires in 10 minutes. If you didn't try to sign up, ignore this email.`;
  await sendEmail(to, `${code} is your SocioPost code`, text, verificationCodeEmailHtml({ code, name }));
}

export async function sendWelcome(to: string, name?: string, baseUrl?: string) {
  const appLink = `${baseUrl || "https://sociopostai.com"}/app`;
  const text = `Welcome to SocioPost! Your email is confirmed. Jump in: ${appLink}`;
  await sendEmail(to, "Welcome to SocioPost 🎉", text, welcomeEmailHtml({ name, appLink }));
}

export async function sendReceipt(to: string, data: ReceiptData) {
  const text = `Thanks for your purchase — ${data.itemName} for ${data.amountLabel} on ${data.dateLabel}. Reference: ${data.reference}.${data.redeemCode ? ` Your code: ${data.redeemCode}` : ""}`;
  await sendEmail(to, `Your SocioPost receipt — ${data.itemName}`, text, receiptEmailHtml(data));
}

export async function sendPasswordReset(to: string, token: string, baseUrl: string, name?: string) {
  const link = `${baseUrl}/app?reset=${encodeURIComponent(token)}`;
  const text = `Reset your SocioPost password: ${link} (expires in 1 hour). If you didn't request this, ignore this email.`;
  await sendEmail(to, "Reset your SocioPost password", text, passwordResetEmailHtml({ link, name }));
}
