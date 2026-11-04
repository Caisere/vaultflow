import { NextFunction, Request, Response } from "express";
import { AppError } from "../lib/appError";

export function idempotencyKeyMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  const idempotencyKey = req.headers["idempotency-key"];

  if (typeof idempotencyKey !== "string" || !idempotencyKey.trim()) {
    throw new AppError(400, "Idempotency-Key is required");
  }

  req.idempotencyKey = idempotencyKey;

  next();
}
