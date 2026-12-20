import { NextFunction, Request, Response } from "express";
import { logger } from "../lib/logger";

export class AppError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function notFound(_req: Request, res: Response) {
  res.status(404).json({ error: "Not found" });
}

// Central error handler — never leak internals in production.
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    return res.status(err.status).json({ error: err.message });
  }
  // Broken JSON or an oversized body from express.json(): the caller's mistake, so
  // a plain 4xx (not a logged 500, which would let anyone flood the error log).
  const e = err as { type?: string; status?: number };
  if (e && typeof e.type === "string" && typeof e.status === "number" && e.status >= 400 && e.status < 500) {
    const msg = e.type === "entity.too.large" ? "That request is too large." : "That request couldn't be read.";
    return res.status(e.status).json({ error: msg });
  }
  logger.error(err);
  res.status(500).json({ error: "Internal server error" });
}
