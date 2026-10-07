import { Response } from "express";
import { JwtPayload } from "../types";
import { generateCsrfToken, signAccessToken, signRefreshToken } from "./jwt";
import {
  ACCESS_COOKIE,
  cookieOptions,
  CSRF_COOKIE,
  REFRESH_COOKIE,
  accessMaxAge,
  refreshMaxAge,
} from "../constants/cookies";
import { env } from "../config/env";
import crypto from "node:crypto";

type SetAuthCookiesType = {
  res: Response;
  accessToken: string;
  refreshToken: string;
  csrfToken: string;
};

type GenerateAuthTokenType = Omit<SetAuthCookiesType, "res">;

// ==================================
// generate Authentication Token fnx
// ==================================
export function generateAuthToken(payload: JwtPayload): GenerateAuthTokenType {
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);
  const csrfToken = generateCsrfToken();

  return {
    accessToken,
    refreshToken,
    csrfToken,
  };
}
// ===========================
// set authentication cookies
// ===========================
export function setAuthCookies({
  res,
  accessToken,
  refreshToken,
  csrfToken,
}: SetAuthCookiesType): void {
  res.cookie(ACCESS_COOKIE, accessToken, cookieOptions(accessMaxAge));
  res.cookie(REFRESH_COOKIE, refreshToken, cookieOptions(refreshMaxAge));
  res.cookie(CSRF_COOKIE, csrfToken, cookieOptions(refreshMaxAge, true));
}

// ===================
// hash refresh token
// ===================

export function hashRefreshToken(refreshToken: string): string {
  const refreshTokenHash = crypto
    .createHmac("sha256", env.jwt_refresh_token_hash_key)
    .update(refreshToken)
    .digest("hex");

  return refreshTokenHash;
}
