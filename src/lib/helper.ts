import slugify from "slugify";
import crypto, {
  createHmac,
  randomInt,
  timingSafeEqual,
  randomBytes,
  createHash,
} from "node:crypto";
import { env } from "../config/env";
import { AppError } from "./appError";
import { ApiKeyEnvironment } from "../types";

export function generateOtp(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

export function hashOtp(otp: string): string {
  return createHmac("sha256", env.welcome_otp_secret).update(otp).digest("hex");
}

export function otpCodeExpireAt(): Date {
  return new Date(Date.now() + 10 * 60 * 1000);
}

export function verifyOtp(otp: string, storedHash: string): boolean {
  const calculatedHash = hashOtp(otp);
  const calculatedBuffer = Buffer.from(calculatedHash, "hex");
  const storedBuffer = Buffer.from(storedHash, "hex");

  if (calculatedBuffer.length !== storedBuffer.length) {
    throw new AppError(400, "Failed to verify otp");
  }

  return timingSafeEqual(calculatedBuffer, storedBuffer);
}

export function generateSlug(name: string): string {
  return slugify(name, {
    strict: true,
    lower: true,
    trim: true,
  });
}

export function merchantSlugSuffix(): string {
  return crypto.randomBytes(4).toString("hex");
}

export function generateMerchantSlug(name: string): string {
  const basedName = generateSlug(name);
  const suffix = merchantSlugSuffix();

  return `${basedName}-${suffix}`;
}

export function isDuplicateSlugError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) {
    return false;
  }

  return (
    "code" in error &&
    error.code === "23505" &&
    "constraint" in error &&
    error.constraint === "merchants_slug_key"
  );
}

export function isDuplicateMembershipError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) {
    return false;
  }
  return (
    "code" in error &&
    error.code === "23505" &&
    "constraint" in error &&
    error.constraint === "merchant_memberships_merchant_id_user_id_key"
  );
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function normalizedEmail(email: string): string {
  return email.toLowerCase().trim();
}

export function generateInvitationToken() {
  const token = randomBytes(32).toString("base64url");

  const tokenHash = hashToken(token);

  // console.log({ token, tokenHash });
  return { token, tokenHash };
}

export function buildInvitationUrl(token: string): string {
  const url = new URL("/invitations/accept", env.api_url);

  url.searchParams.set("token", token);

  return url.toString();
}

export function generateApiKey(environment: ApiKeyEnvironment) {
  const keyIdentifier = randomBytes(4).toString("hex");

  const envPrefix = environment === "TEST" ? "sk_test" : "sk_live";

  // generate secure secret token
  const secretToken = randomBytes(32).toString("base64url");

  const keyPrefix = `${envPrefix}_${keyIdentifier.substring(0, 4)}*********************`;

  const fullApiKey = `${envPrefix}_${keyIdentifier}_${secretToken}`;

  const hashSecretToken = createHash("sha256")
    .update(secretToken)
    .digest("hex");

  return {
    keyIdentifier,
    keyPrefix,
    fullApiKey,
    hashSecretToken,
  };
}
