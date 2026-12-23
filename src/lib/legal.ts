// Public pages: Privacy Policy, Terms of Service, Data deletion, About, Contact
// and the Cancellation and Refund Policy (Razorpay's website review asks for these).
// Every network's app review asks for these at public URLs on our own domain.
// The HTML lives in /legal (outside /web, so the raw templates are never served)
// and is filled in here with the operator's details.

export const LEGAL_PAGES = ["privacy", "terms", "data-deletion", "about", "contact", "refund"] as const;
export type LegalPage = (typeof LEGAL_PAGES)[number];

export const LEGAL_UPDATED = "December 23, 2026";

export interface LegalDetails {
  operator: string;
  country: string;
  email: string;
}

export function legalDetails(e: NodeJS.ProcessEnv = process.env): LegalDetails {
  const pick = (v: string | undefined, d: string) => (v && v.trim() ? v.trim() : d);
  return {
    operator: pick(e.LEGAL_NAME, "SociopostAI"),
    country: pick(e.LEGAL_COUNTRY, "India"),
    email: pick(e.SUPPORT_EMAIL, "support@sociopostai.com"),
  };
}

function htmlEscape(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function renderLegal(template: string, d: LegalDetails, year = new Date().getFullYear()): string {
  return template
    .replace(/\{\{OPERATOR\}\}/g, htmlEscape(d.operator))
    .replace(/\{\{COUNTRY\}\}/g, htmlEscape(d.country))
    .replace(/\{\{EMAIL\}\}/g, htmlEscape(d.email))
    .replace(/\{\{UPDATED\}\}/g, LEGAL_UPDATED)
    .replace(/\{\{YEAR\}\}/g, String(year));
}
