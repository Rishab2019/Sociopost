import nodemailer from "nodemailer";
import { logger } from "./logger";
import { verifyEmailHtml, welcomeEmailHtml, receiptEmailHtml, passwordResetEmailHtml, type ReceiptData } from "./emailTemplates";

// Transactional email. If SMTP isn't configured, logs the message instead of
// sending — so verification/receipt flows work end-to-end in development.
const smtpUrl = process.env.SMTP_URL || "";
const from = process.env.MAIL_FROM || "SocioPost <no-reply@sociopostai.com>";

const transport = smtpUrl ? nodemailer.createTransport(smtpUrl) : null;

export async function sendEmail(to: string, subject: string, text: string, html?: string): Promise<void> {
  if (!transport) {
    logger.info({ to, subject }, "[email:dev] (SMTP not configured — logging instead of sending)");
    return;
  }
  await transport.sendMail({ from, to, subject, text, html });
}

export async function sendVerification(to: string, token: string, baseUrl: string, name?: string) {
  const link = `${baseUrl}/api/auth/verify?token=${token}`;
  const text = `Welcome to SocioPost! Confirm your email to get started: ${link}`;
  await sendEmail(to, "Confirm your SocioPost email", text, verifyEmailHtml({ link, name }));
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
  const link = `${baseUrl}/reset?token=${token}`;
  const text = `Reset your SocioPost password: ${link} (expires in 1 hour). If you didn't request this, ignore this email.`;
  await sendEmail(to, "Reset your SocioPost password", text, passwordResetEmailHtml({ link, name }));
}
