import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { LEGAL_PAGES, legalDetails, renderLegal } from "./legal";

const dir = path.join(__dirname, "..", "..", "legal");

describe("legal pages", () => {
  it("fill every placeholder on every page", () => {
    const d = legalDetails({ LEGAL_NAME: "Acme <Ltd>", LEGAL_COUNTRY: "India", SUPPORT_EMAIL: "help@example.com" } as NodeJS.ProcessEnv);
    for (const page of LEGAL_PAGES) {
      const html = renderLegal(readFileSync(path.join(dir, `${page}.html`), "utf8"), d, 2026);
      expect(html).not.toMatch(/\{\{[A-Z_]+\}\}/);
      expect(html).toContain("help@example.com");
      expect(html).toContain("Acme &lt;Ltd&gt;");
      expect(html).toContain('href="/privacy"');
      expect(html).toContain('href="/terms"');
      expect(html).toContain('href="/data-deletion"');
      expect(html).toContain('href="/refund"');
      expect(html).toContain('href="/contact"');
    }
  });

  it("uses the built-in details when no settings are given", () => {
    const d = legalDetails({} as NodeJS.ProcessEnv);
    expect(d.email).toMatch(/@/);
    expect(d.operator.length).toBeGreaterThan(0);
    expect(d.country.length).toBeGreaterThan(0);
  });
});
