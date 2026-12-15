import { describe, expect, it } from "vitest";
import { isDraftExpired, keysInUse, PENDING_DEST_STATUSES } from "./maintenance";
import { draftRetentionDays, SHORT_DRAFT_DAYS } from "../lib/draftRetention";

describe("transient media cleanup", () => {
  it("collects every storage key still referenced by pending destinations", () => {
    const keys = keysInUse([
      { mediaKeys: ["ws1/a.webp", "ws1/b.webp"] },
      { mediaKeys: ["ws1/a.webp"] },
      { mediaKeys: [] },
      { mediaKeys: null },
      { mediaKeys: "not-an-array" },
      { mediaKeys: [42, "ws2/c.webp"] },
    ]);
    expect([...keys].sort()).toEqual(["ws1/a.webp", "ws1/b.webp", "ws2/c.webp"]);
  });

  it("protects drafts and scheduled posts, not finished ones", () => {
    expect(PENDING_DEST_STATUSES).toContain("DRAFT");
    expect(PENDING_DEST_STATUSES).toContain("SCHEDULED");
    expect(PENDING_DEST_STATUSES).not.toContain("PUBLISHED");
    expect(PENDING_DEST_STATUSES).not.toContain("FAILED");
  });
});

describe("draft retention by plan", () => {
  it("keeps drafts for 2 days on Free, Solo, Starter and LTD Starter", () => {
    expect(SHORT_DRAFT_DAYS).toBe(2);
    for (const k of [null, "free", "solo", "starter"]) expect(draftRetentionDays(k, null)).toBe(2);
    expect(draftRetentionDays(null, "ltd_starter")).toBe(2);
  });

  it("keeps drafts until deleted on Creator and up, Business, LTD Pro and up", () => {
    for (const k of ["creator", "growth", "agency", "enterprise"]) expect(draftRetentionDays(k, null)).toBeNull();
    for (const k of ["ltd_pro", "ltd_agency"]) expect(draftRetentionDays(null, k)).toBeNull();
    expect(draftRetentionDays("starter", "ltd_pro")).toBeNull(); // the better entitlement wins
  });

  it("expires a draft only after its plan's days have passed since the last save", () => {
    const now = new Date("2026-12-15T12:00:00Z");
    expect(isDraftExpired(new Date("2026-12-13T13:00:00Z"), 2, now)).toBe(false);
    expect(isDraftExpired(new Date("2026-12-13T11:00:00Z"), 2, now)).toBe(true);
    expect(isDraftExpired(new Date("2020-01-01T00:00:00Z"), null, now)).toBe(false);
  });
});
