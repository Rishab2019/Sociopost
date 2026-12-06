import { NextFunction, Request, Response } from "express";
import { ZodSchema } from "zod";

// Validates req.body against a zod schema; replaces body with parsed data.
export function validate(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return res.status(422).json({ error: "Validation failed", details: result.error.flatten() });
    }
    req.body = result.data;
    next();
  };
}
