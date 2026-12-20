// Branded, client-safe HTML email templates (table layout + inline styles so
// they render in Gmail, Outlook, Apple Mail, etc). One shared shell, three
// transactional emails: verify, welcome, receipt.

const INK = "#0f1222";
const ACCENT = "#2d4cff";
const MUTE = "#6b7280";
const LINE = "#e6e8f0";
const BG = "#f4f5fb";
const CARD = "#ffffff";
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

function esc(s: string): string {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));
}

// Outer shell: preheader (hidden preview text), header wordmark, white card, footer.
function shell(preheader: string, inner: string): string {
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><title>SocioPost</title></head>
<body style="margin:0;padding:0;background:${BG};">
<span style="display:none!important;visibility:hidden;opacity:0;height:0;width:0;overflow:hidden;mso-hide:all;">${esc(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BG};padding:32px 12px;">
  <tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;width:100%;">
      <tr><td style="padding:4px 4px 20px;">
        <table role="presentation" cellpadding="0" cellspacing="0"><tr>
          <td style="width:30px;height:30px;background:${ACCENT};border-radius:8px;text-align:center;vertical-align:middle;color:#fff;font:700 17px ${FONT};">S</td>
          <td style="padding-left:10px;font:700 19px ${FONT};color:${INK};letter-spacing:-0.3px;">SocioPost</td>
        </tr></table>
      </td></tr>
      <tr><td style="background:${CARD};border:1px solid ${LINE};border-radius:16px;padding:36px 34px;">
        ${inner}
      </td></tr>
      <tr><td style="padding:22px 8px 4px;font:400 12px ${FONT};color:${MUTE};line-height:1.6;">
        SocioPost — one post, every platform, done right.<br>
        You're receiving this because you have a SocioPost account. If this wasn't you, you can ignore this email.
      </td></tr>
    </table>
  </td></tr>
</table>
</body></html>`;
}

function button(label: string, href: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:26px 0 4px;"><tr>
    <td style="background:${ACCENT};border-radius:10px;">
      <a href="${esc(href)}" style="display:inline-block;padding:13px 26px;font:600 15px ${FONT};color:#ffffff;text-decoration:none;border-radius:10px;">${esc(label)}</a>
    </td></tr></table>`;
}

const h1 = (t: string) => `<h1 style="margin:0 0 14px;font:700 24px ${FONT};color:${INK};letter-spacing:-0.4px;">${esc(t)}</h1>`;
const p = (t: string) => `<p style="margin:0 0 14px;font:400 15px ${FONT};color:#3a3f52;line-height:1.6;">${t}</p>`;
const small = (t: string) => `<p style="margin:16px 0 0;font:400 13px ${FONT};color:${MUTE};line-height:1.6;">${t}</p>`;
const hi = (name?: string) => (name ? `Hi ${esc(name.split(" ")[0])},` : "Hi there,");

export function verifyEmailHtml({ link, name }: { link: string; name?: string }): string {
  const inner =
    h1("Confirm your email") +
    p(`${hi(name)} welcome to SocioPost. Confirm this is your email address and your account is ready to go.`) +
    button("Confirm my email", link) +
    small(`Or paste this link into your browser:<br><a href="${esc(link)}" style="color:${ACCENT};word-break:break-all;">${esc(link)}</a>`) +
    small("This link expires in 24 hours.");
  return shell("Confirm your SocioPost email to get started.", inner);
}

export function verificationCodeEmailHtml({ code, name }: { code: string; name?: string }): string {
  const inner =
    h1("Your SocioPost code") +
    p(`${hi(name)} enter this code on the SocioPost sign-up screen to confirm your email address.`) +
    `<div style="margin:22px 0 6px;padding:16px 0;background:${BG};border:1px solid ${LINE};border-radius:12px;text-align:center;font:700 32px 'SFMono-Regular',Menlo,Consolas,monospace;letter-spacing:8px;color:${INK};">${esc(code)}</div>` +
    small("This code expires in 10 minutes and works once. SocioPost will never ask you for this code by phone, chat or email.") +
    small("If you didn't try to create a SocioPost account, you can ignore this email.");
  return shell(`Your SocioPost code is ${code}.`, inner);
}

export function welcomeEmailHtml({ name, appLink }: { name?: string; appLink: string }): string {
  const feature = (title: string, body: string) =>
    `<tr><td style="padding:10px 0;border-top:1px solid ${LINE};">
      <div style="font:600 14px ${FONT};color:${INK};">${esc(title)}</div>
      <div style="font:400 13px ${FONT};color:${MUTE};line-height:1.55;margin-top:2px;">${esc(body)}</div>
    </td></tr>`;
  const inner =
    h1("Welcome to SocioPost 🎉") +
    p(`${hi(name)} your email is confirmed and your workspace is ready. SocioPost turns one idea into a post tailored for every network — written, scheduled and tracked in one place.`) +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:18px 0 2px;">
      ${feature("Write once, publish everywhere", "Draft a single idea and let AI reshape it per network.")}
      ${feature("AI text & images built in", "Generate on-brand captions and visuals, or bring your own key.")}
      ${feature("Set your brand voice", "Get a week of on-brand drafts generated for you.")}
    </table>` +
    button("Open SocioPost", appLink) +
    small("Need a hand getting started? Just reply to this email.");
  return shell("Your SocioPost account is ready — here's how to start.", inner);
}

export function passwordResetEmailHtml({ link, name }: { link: string; name?: string }): string {
  const inner =
    h1("Reset your password") +
    p(`${hi(name)} we got a request to reset your SocioPost password. Click below to choose a new one.`) +
    button("Reset my password", link) +
    small(`Or paste this link into your browser:<br><a href="${esc(link)}" style="color:${ACCENT};word-break:break-all;">${esc(link)}</a>`) +
    small("This link expires in 1 hour. If you didn't request this, you can safely ignore this email — your password won't change.");
  return shell("Reset your SocioPost password.", inner);
}

export type ReceiptData = {
  name?: string;
  itemName: string; // e.g. "Creator (monthly)" or "LTD Professional"
  amountLabel: string; // e.g. "$19.00" or "₹1,490"
  dateLabel: string; // e.g. "13 Dec 2026"
  reference: string; // order/payment reference
  redeemCode?: string; // for lifetime-deal purchases
  note?: string; // optional extra line (e.g. how to redeem)
};

export function receiptEmailHtml(d: ReceiptData): string {
  const row = (label: string, value: string, strong = false) =>
    `<tr>
      <td style="padding:11px 0;border-top:1px solid ${LINE};font:400 14px ${FONT};color:${MUTE};">${esc(label)}</td>
      <td style="padding:11px 0;border-top:1px solid ${LINE};font:${strong ? "700" : "500"} 14px ${FONT};color:${INK};text-align:right;">${esc(value)}</td>
    </tr>`;
  const codeBlock = d.redeemCode
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0 2px;">
        <tr><td style="background:${BG};border:1px dashed ${ACCENT};border-radius:12px;padding:16px 18px;text-align:center;">
          <div style="font:400 12px ${FONT};color:${MUTE};text-transform:uppercase;letter-spacing:0.08em;">Your redeem code</div>
          <div style="font:700 22px ${FONT};color:${INK};letter-spacing:1px;margin-top:6px;">${esc(d.redeemCode)}</div>
        </td></tr></table>`
    : "";
  const inner =
    h1("Thanks for your purchase") +
    p(`${hi(d.name)} here's your receipt. A copy is kept in your account.`) +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:18px 0 2px;">
      ${row("Item", d.itemName)}
      ${row("Date", d.dateLabel)}
      ${row("Reference", d.reference)}
      ${row("Total paid", d.amountLabel, true)}
    </table>` +
    codeBlock +
    (d.note ? small(d.note) : "") +
    small("Questions about this charge? Just reply to this email.");
  return shell(`Your SocioPost receipt — ${d.itemName}`, inner);
}
