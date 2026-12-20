import { beforeEach, describe, expect, it, vi } from "vitest";
import jwt from "jsonwebtoken";

const findUnique = vi.fn();
vi.mock("../lib/prisma", () => ({ prisma: { user: { findUnique: (...a: any[]) => findUnique(...a) } } }));

import { adminGuard, authGuard } from "./auth";
import { signToken, verifyToken } from "../lib/auth";
import { env } from "../config/env";

function run(mw: any, req: any) {
  return new Promise<{ status?: number; body?: any; next: boolean }>((resolve) => {
    const res: any = { status(c: number) { this.code = c; return this; }, json(b: any) { resolve({ status: this.code, body: b, next: false }); } };
    Promise.resolve(mw(req, res, () => resolve({ next: true })));
  });
}
const bearer = (t: string) => ({ headers: { authorization: `Bearer ${t}` } }) as any;

describe("authGuard", () => {
  beforeEach(() => findUnique.mockReset());

  it("lets a current session in and takes the role from the database", async () => {
    findUnique.mockResolvedValue({ id: "u1", email: "a@b.co", role: "USER", emailVerified: true, sessionVersion: 2 });
    // The token claims ADMIN, but the account is a plain user now.
    const req = bearer(signToken({ sub: "u1", role: "ADMIN", sv: 2 }));
    expect(await run(authGuard, req)).toMatchObject({ next: true });
    expect(req.role).toBe("USER");
    expect(await run(adminGuard, req)).toMatchObject({ status: 403 });
  });

  it("rejects a token from before a password reset or 'sign out of all devices'", async () => {
    findUnique.mockResolvedValue({ id: "u1", email: "a@b.co", role: "USER", emailVerified: true, sessionVersion: 3 });
    expect(await run(authGuard, bearer(signToken({ sub: "u1", role: "USER", sv: 2 })))).toMatchObject({ status: 401 });
  });

  it("keeps older tokens (issued before session versions) working until the first reset", async () => {
    findUnique.mockResolvedValue({ id: "u1", email: "a@b.co", role: "USER", emailVerified: true, sessionVersion: 0 });
    const old = jwt.sign({ sub: "u1", role: "USER" }, env.jwtSecret, { algorithm: "HS256" });
    expect(await run(authGuard, bearer(old))).toMatchObject({ next: true });
  });

  it("rejects a deleted account", async () => {
    findUnique.mockResolvedValue(null);
    expect(await run(authGuard, bearer(signToken({ sub: "gone", role: "USER" })))).toMatchObject({ status: 401 });
  });

  it("rejects unsigned, forged and missing tokens", async () => {
    findUnique.mockResolvedValue({ id: "u1", email: "a@b.co", role: "ADMIN", emailVerified: true, sessionVersion: 0 });
    const none = jwt.sign({ sub: "u1", role: "ADMIN" }, "", { algorithm: "none" } as any);
    const forged = jwt.sign({ sub: "u1", role: "ADMIN" }, "not-our-secret", { algorithm: "HS256" });
    expect(await run(authGuard, bearer(none))).toMatchObject({ status: 401 });
    expect(await run(authGuard, bearer(forged))).toMatchObject({ status: 401 });
    expect(await run(authGuard, { headers: {} } as any)).toMatchObject({ status: 401 });
    expect(() => verifyToken(none)).toThrow();
  });
});
