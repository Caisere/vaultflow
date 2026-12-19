import dotenv from "dotenv";

dotenv.config();

function checkRequiredEnvVariable(envKey: string): string {
  const value = process.env[envKey];

  if (!value) {
    throw new Error(`Missing env variables for ${envKey}`);
  }

  return value;
}

export const env = {
  node_env: checkRequiredEnvVariable("NODE_ENV"),
  isProduction: checkRequiredEnvVariable("NODE_ENV") === "production",
  port: Number(checkRequiredEnvVariable("PORT")),
  log_level: checkRequiredEnvVariable("LOG_LEVEL"),
  dbUrl: checkRequiredEnvVariable("DATABASE_URL"),
  ps_hash_salt: Number(checkRequiredEnvVariable("PASSWORD_HASH_SALT")),
  redis_url: checkRequiredEnvVariable("REDIS_URL"),
  resend_key: checkRequiredEnvVariable("RESEND_API_KEY"),
  welcome_otp_secret: checkRequiredEnvVariable("VERIFICATION_CODE_SECRET"),
  otp_verification_max_attepts: Number(
    checkRequiredEnvVariable("OTP_VERIFICATION_MAX_ATTEMPT"),
  ),
  jwt_access_secret: checkRequiredEnvVariable("JWT_ACCESS_SECRET"),
  jwt_access_token_expiry: checkRequiredEnvVariable("JWT_ACCESS_TOKEN_EXPIRY"),
  access_cookie_max_age: Number(
    checkRequiredEnvVariable("ACCESS_COOKIES_MAX_AGE"),
  ),
  jwt_refresh_secret: checkRequiredEnvVariable("JWT_REFRESH_SECRET"),
  jwt_refresh_token_expiry: checkRequiredEnvVariable(
    "JWT_REFRESH_TOKEN_EXPIRY",
  ),
  refresh_cookie_max_age: Number(
    checkRequiredEnvVariable("REFRESH_COOKIES_MAX_AGE"),
  ),
  jwt_refresh_token_hash_key: checkRequiredEnvVariable(
    "JWT_REFRESH_TOKEN_HASH_SECRET",
  ),
  cookie_same_site: checkRequiredEnvVariable("SAME_SITE"),
  absolute_session_lifetime_ms: Number(
    checkRequiredEnvVariable("ABSOLUTE_SESSION_LIFETIME_MS"),
  ),
  api_url: checkRequiredEnvVariable("API_URL"),
  api_key_rotation_grace_period: Number(
    checkRequiredEnvVariable("API_KEY_ROTATION_GRACE_PERIOD_HOURS"),
  ),
  outbox_maximum_publish_attempt: Number(
    checkRequiredEnvVariable("OUTBOX_MAXIMUM_PUBLISH_ATTEMPT"),
  ),
  max_delivery_attempt: Number(
    checkRequiredEnvVariable("MAXIMUM_DELIVERY_ATTEMPT"),
  ),
  max_recovery_attempts: Number(
    checkRequiredEnvVariable("MAXIMUM_RECOVERY_ATTEMPT"),
  ),
  webhook_encryption_key: checkRequiredEnvVariable("WEBHOOK_ENCRYPTION_KEY"),
  max_payment_attempt: Number(checkRequiredEnvVariable("MAX_PAYMENT_ATTEMPT")),
} as const;
