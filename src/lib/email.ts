import nodemailer from "nodemailer";
import { logger } from "./logger";

// Transactional email. If SMTP isn't configured, logs the message instead of
// sending — so verification/reset flows work end-to-end in development.
const smtpUrl = process.env.SMTP_URL || "";
const from = process.env.MAIL_FROM || "SocioPost <no-reply@sociopostai.com>";

const transport = smtpUrl ? nodemailer.createTransport(smtpUrl) : null;

export async function sendEmail(to: string, subject: string, text: string): Promise<void> {
  if (!transport) {
    logger.info({ to, subject, text }, "[email:dev] (SMTP not configured — logging instead of sending)");
    return;
  }
  await transport.sendMail({ from, to, subject, text });
}

export async function sendVerification(to: string, token: string, baseUrl: string) {
  const link = `${baseUrl}/api/auth/verify?token=${token}`;
  await sendEmail(to, "Verify your SocioPost email", `Confirm your email: ${link}`);
}

export async function sendPasswordReset(to: string, token: string, baseUrl: string) {
  const link = `${baseUrl}/reset?token=${token}`;
  await sendEmail(to, "Reset your SocioPost password", `Reset your password: ${link} (expires in 1 hour)`);
}
