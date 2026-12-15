import { describe, expect, it } from "vitest";
import { keysInUse, PENDING_DEST_STATUSES } from "./maintenance";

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
