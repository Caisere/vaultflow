import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { env } from "../config/env";
import { AppError } from "./appError";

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
