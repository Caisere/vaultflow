import { NextFunction, Request, Response } from "express";
import { ACCESS_COOKIE } from "../constants/cookies";
import { AppError } from "../lib/appError";
import { verifyAccessToken } from "../lib/jwt";

export function authenticateMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  const accessToken = req.cookies?.[ACCESS_COOKIE];

  if (!accessToken) {
    throw new AppError(401, "Unauthorized");
  }

  const userPayload = verifyAccessToken(accessToken);

  req.user = userPayload;

  next();
}
