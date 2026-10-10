import { CookieOptions } from "express";
import { env } from "../config/env";

const ACCESS_COOKIE = "access_cookie";
const REFRESH_COOKIE = "refresh_cookie";
const CSRF_COOKIE = "csrf_token";

const COOKIE_SAME_SITE =
  env.cookie_same_site === "strict" ||
  env.cookie_same_site === "none" ||
  env.cookie_same_site === "lax"
    ? env.cookie_same_site
    : "lax";

function cookieOptions(maxAge: number, csrf?: boolean): CookieOptions {
  return {
    httpOnly: !csrf,
    sameSite: COOKIE_SAME_SITE,
    secure: env.isProduction,
    maxAge,
    path: "/",
  };
}

const accessMaxAge = env.access_cookie_max_age * 60 * 1000;
const refreshMaxAge = env.refresh_cookie_max_age * 24 * 60 * 60 * 1000;
const ABSOLUTE_SESSION_LIFETIME_MS =
  env.absolute_session_lifetime_ms * 24 * 60 * 60 * 1000;

export {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  CSRF_COOKIE,
  cookieOptions,
  accessMaxAge,
  refreshMaxAge,
  ABSOLUTE_SESSION_LIFETIME_MS,
};

export const clearOptions: CookieOptions = {
  sameSite: COOKIE_SAME_SITE,
  secure: Boolean(env.isProduction || true),
  path: "/",
};
