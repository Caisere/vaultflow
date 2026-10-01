import { env } from "../config/env";
import { JwtPayload } from "../types";
import jwt, { JsonWebTokenError, SignOptions } from "jsonwebtoken";
import crypto from "node:crypto";
import { AppError } from "./appError";

const jwtAccessOptions = {
  expiresIn: env.jwt_access_token_expiry,
} as SignOptions;

const jwtRefreshOptions: SignOptions = {
  expiresIn: env.jwt_refresh_token_expiry,
} as SignOptions;

// sign access token
export function signAccessToken(payload: JwtPayload): string {
  return jwt.sign(payload, env.jwt_access_secret, jwtAccessOptions);
}

// sign refresh token
export function signRefreshToken(payload: JwtPayload): string {
  return jwt.sign(payload, env.jwt_refresh_secret, jwtRefreshOptions);
}

// csrf token to modification operations
export function generateCsrfToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

// verify access token
export function verifyAccessToken(token: string): JwtPayload {
  try {
    return jwt.verify(token, env.jwt_access_secret) as JwtPayload;
  } catch (error) {
    if (error instanceof JsonWebTokenError) {
      throw new AppError(400, "Session expired, please log in again");
    }
    throw new AppError(401, "Invalid or Expired Token...");
  }
}

// verify refresh token
export function verifyRefreshToken(refreshToken: string): JwtPayload {
  try {
    return jwt.verify(refreshToken, env.jwt_refresh_secret) as JwtPayload;
  } catch (error) {
    throw new AppError(401, "Invalid or Expired Token...");
  }
}
