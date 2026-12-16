import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
} from "node:crypto";
import { env } from "../config/env";
import { AppError } from "./appError";

const algorithm = "aes-256-gcm";

// use a central hkdfSync

const encryptionKey = Buffer.from(env.webhook_encryption_key, "hex");

export function excryptSecret(secret: string): string {
  const iv = randomBytes(12);

  const cipher = createCipheriv(algorithm, encryptionKey, iv);

  const encrypted = Buffer.concat([
    cipher.update(secret, "utf8"),
    cipher.final(),
  ]);

  const authTag = cipher.getAuthTag();

  return [
    iv.toString("hex"),
    authTag.toString("hex"),
    encrypted.toString("hex"),
  ].join(":");
}

export function decryptSecret(encryptedString: string): string {
  const parts = encryptedString.split(":");

  if (parts.length !== 3) {
    throw new AppError(500, "Invalid encrypted payload format");
  }
  const [ivHex, authTagHex, encryptedHex] = parts;

  const iv = Buffer.from(ivHex, "hex");
  const authTag = Buffer.from(authTagHex, "hex");
  const encrypted = Buffer.from(encryptedHex, "hex");

  if (iv.length !== 12 || authTag.length !== 16) {
    throw new AppError(500, "Invalid IV or AuthTag length");
  }

  try {
    const decipher = createDecipheriv(algorithm, encryptionKey, iv);

    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]);

    return decrypted.toString("utf8");
  } catch (error) {
    const errorMessage =
      error instanceof AppError
        ? error.message
        : "Unable to decrypt sensitive data";
    throw new AppError(500, errorMessage);
  }
}

export function generateWebhookSignature(
  payload: string,
  secret: string,
  timeStamp: string,
): string {
  const signedPayload = `${timeStamp}.${payload}`;

  return createHmac("sha256", secret).update(signedPayload).digest("hex");
}

// if status code is 408 - timeout, or 429 - rate-limiting or 500 - endpointUrl server error
export function isRetryableStatus(statusCode: number): boolean {
  return statusCode === 408 || statusCode === 429 || statusCode >= 500;
}

export function calculateRetryDelay(attemptCount: number): number {
  const attemptCountGuard = Math.max(1, attemptCount); // guard against 0 attempt count
  const initialDelay = 2_000;
  const maxDelay = 5 * 60 * 1_000;

  const exponentialDelay = Math.min(
    initialDelay * 2 ** (attemptCountGuard - 1),
    maxDelay,
  );

  // 20% of the exponential add up for the dealay
  const jitter = Math.random() * exponentialDelay * 0.2;

  return Math.round(exponentialDelay + jitter);
}
