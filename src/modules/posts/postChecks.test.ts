import { describe, expect, it } from "vitest";
import { disconnectedAccounts, scheduleProblem } from "./postChecks";

const now = Date.parse("2026-12-20T12:00:00Z");
describe("scheduling checks", () => {
  it("ignores drafts and publish-now", () => {
    expect(scheduleProblem("draft", [undefined], now)).toBeNull();
    expect(scheduleProblem("publish", [], now)).toBeNull();
  });
  it("needs a time on every destination", () => {
    expect(scheduleProblem("schedule", ["2026-12-21T09:00:00Z", undefined], now)).toMatch(/Pick a date/);
  });
  it("refuses times in the past or too far ahead", () => {
    expect(scheduleProblem("schedule", ["2026-12-20T11:59:00Z"], now)).toMatch(/already passed/);
    expect(scheduleProblem("schedule", ["2026-12-20T12:00:30Z"], now)).toMatch(/already passed/);
    expect(scheduleProblem("schedule", ["2028-01-01T00:00:00Z"], now)).toMatch(/a year ahead/);
    expect(scheduleProblem("schedule", ["2026-12-20T12:05:00Z"], now)).toBeNull();
  });
});
describe("account checks", () => {
  it("names accounts that need reconnecting", () => {
    expect(disconnectedAccounts([{ status: "connected", handle: "a", platformName: "X" }, { status: "expired", handle: "b", platformName: "Bluesky" }])).toEqual(["b (Bluesky)"]);
  });
});
