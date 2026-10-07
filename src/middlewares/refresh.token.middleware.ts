import { NextFunction, Request, Response } from "express";
import { AppError } from "../lib/appError";
import { verifyRefreshToken } from "../lib/jwt";


export function refreshTokenMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  const refreshToken = req.cookies?.["refresh_cookie"];

  if (!refreshToken) {
    throw new AppError(401, "No refresh token provided");
  }

  const refreshPayload = verifyRefreshToken(refreshToken);

  req.refreshToken = refreshToken;
  req.refreshPayload = refreshPayload;

  next();
}
