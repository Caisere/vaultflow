import { Request, Response, NextFunction } from "express";
import { AppError } from "../lib/appError";

export function csrfTokenMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  const csrfCookie = req.cookies?.["csrf_token"];
  const csrfHeader = req.headers["x-csrf-token"];

  if (!csrfCookie || csrfCookie !== csrfHeader) {
    throw new AppError(401, "Invalid csrf token");
  }

  next();
}
