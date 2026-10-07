import { env } from "../config/env";
import {
  BuildRefreshSessionDataParams,
  JwtPayload,
  RefreshSessionData,
} from "../types";
import jwt, { SignOptions, TokenExpiredError } from "jsonwebtoken";
import crypto from "node:crypto";
import { AppError } from "./appError";
import {
  ABSOLUTE_SESSION_LIFETIME_MS,
  refreshMaxAge,
} from "../constants/cookies";
import { hashRefreshToken } from "./cookies";

// ===================
// JWT ACCESS OPTIONS
// ===================
const jwtAccessOptions = {
  expiresIn: env.jwt_access_token_expiry,
} as SignOptions;

// ====================
// JWT REFRESH OPTIONS
// ====================
const jwtRefreshOptions: SignOptions = {
  expiresIn: env.jwt_refresh_token_expiry,
} as SignOptions;

// ==================
// sign access token
// ==================
export function signAccessToken(payload: JwtPayload): string {
  return jwt.sign(payload, env.jwt_access_secret, jwtAccessOptions);
}

// ===================
// sign refresh token
// ===================
export function signRefreshToken(payload: JwtPayload): string {
  return jwt.sign(
    { ...payload, jti: crypto.randomUUID() },
    env.jwt_refresh_secret,
    jwtRefreshOptions,
  );
}

// ======================================
// csrf token to modification operations
// ======================================
export function generateCsrfToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

// ====================
// verify access token
// ====================
export function verifyAccessToken(token: string): JwtPayload {
  try {
    return jwt.verify(token, env.jwt_access_secret) as JwtPayload;
  } catch (error) {
    if (error instanceof TokenExpiredError) {
      throw new AppError(401, "Session expired, please log in again");
    }
    throw new AppError(401, "Invalid Token");
  }
}

// =====================
// verify refresh token
// =====================
export function verifyRefreshToken(
  refreshToken: string,
): JwtPayload & { jti: string } {
  try {
    return jwt.verify(refreshToken, env.jwt_refresh_secret) as JwtPayload & {
      jti: string;
    };
  } catch (error) {
    throw new AppError(401, "Invalid or Expired Token...");
  }
}

// ===============================
// build refresh session function
// ===============================
export function buildRefreshSessionData({
  refreshToken,
  familyId,
}: BuildRefreshSessionDataParams): RefreshSessionData {
  const refreshTokenHash = hashRefreshToken(refreshToken);

  // const refreshTokenHash = crypto
  //   .createHmac("sha256", env.jwt_refresh_token_hash_key)
  //   .update(refreshToken)
  //   .digest("hex");

  const expiresAt = new Date(Date.now() + refreshMaxAge);
  const absoluteExpiresAt = new Date(Date.now() + ABSOLUTE_SESSION_LIFETIME_MS);

  return {
    refreshTokenHash,
    expiresAt,
    absoluteExpiresAt,
    familyId: familyId ?? crypto.randomUUID(),
  };
}
