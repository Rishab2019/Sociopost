import { beforeEach, describe, expect, it, vi } from "vitest";
const findMany = vi.fn();
vi.mock("../../lib/prisma", () => ({ prisma: { user: { findMany: (...a: any[]) => findMany(...a) } } }));
import { findUserByEmail, normalizeEmail } from "./emailLookup";

describe("finding an account by email", () => {
  beforeEach(() => findMany.mockReset());
  it("ignores case and spaces", async () => {
    findMany.mockResolvedValue([{ id: "a", email: "ana@example.com" }]);
    expect(normalizeEmail("  Ana@Example.COM ")).toBe("ana@example.com");
    expect(await findUserByEmail(" Ana@Example.com")).toMatchObject({ id: "a" });
    expect(findMany.mock.calls[0][0].where).toEqual({ email: { equals: "ana@example.com", mode: "insensitive" } });
  });
  it("prefers the exact spelling, else the oldest account, when older duplicates exist", async () => {
    findMany.mockResolvedValue([{ id: "old", email: "Ana@example.com" }, { id: "new", email: "ana@example.com" }]);
    expect(await findUserByEmail("ana@example.com")).toMatchObject({ id: "new" });
    findMany.mockResolvedValue([{ id: "old", email: "Ana@example.com" }, { id: "new", email: "ANA@example.com" }]);
    expect(await findUserByEmail("ana@example.com")).toMatchObject({ id: "old" });
  });
  it("returns null for an unknown email", async () => {
    findMany.mockResolvedValue([]);
    expect(await findUserByEmail("x@y.co")).toBeNull();
  });
});
