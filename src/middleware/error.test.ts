import { describe, expect, it, vi } from "vitest";
vi.mock("../lib/logger", () => ({ logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn() } }));
import { AppError, errorHandler } from "./error";

function send(err: unknown) {
  const out: any = {};
  const res: any = { status(c: number) { out.status = c; return this; }, json(b: any) { out.body = b; return this; } };
  errorHandler(err, {} as any, res, () => {});
  return out;
}

describe("errorHandler", () => {
  it("answers broken or oversized JSON with a 4xx, not a 500", () => {
    expect(send(Object.assign(new SyntaxError("Unexpected token"), { type: "entity.parse.failed", status: 400 }))).toMatchObject({ status: 400 });
    expect(send(Object.assign(new Error("too big"), { type: "entity.too.large", status: 413 }))).toMatchObject({ status: 413, body: { error: "That request is too large." } });
  });
  it("keeps internals out of the answer", () => {
    expect(send(new Error("db password is hunter2"))).toEqual({ status: 500, body: { error: "Internal server error" } });
    expect(send(new AppError(404, "Not here"))).toEqual({ status: 404, body: { error: "Not here" } });
  });
});
