import { pool } from "../lib/db";
import { User, VerificationCodeData, VerificationData } from "../types";

export async function findUserByEmail(email: string): Promise<User | null> {
  const result = await pool.query<User>(
    `
      SELECT id, name, email, status, created_at
      FROM users
      WHERE email = $1
    `,
    [email],
  );

  return result.rows[0] ?? null;
}

export async function createUser(
  name: string,
  normalizedEmail: string,
  hashedPassword: string,
): Promise<User | null> {
  const result = await pool.query<User>(
    `
      INSERT INTO users (name, email, password_hash)
      VALUES ($1, $2, $3)
      RETURNING id, name, email, status, created_at
    `,
    [name, normalizedEmail, hashedPassword],
  );

  return result.rows[0] ?? null;
}

export async function fetchVerificationData(
  verificationId: string,
): Promise<VerificationCodeData | null> {
  const result = await pool.query<VerificationCodeData>(
    `
      SELECT id, status, expired_at
      FROM verification_codes
      WHERE id = $1
    `,
    [verificationId],
  );

  return result.rows[0] ?? null;
}

export async function createVerification(
  userId: string,
  otpHash: string,
  otpExpireAt: Date,
): Promise<VerificationData> {
  const result = await pool.query<VerificationData>(
    `
      INSERT INTO verification_codes (user_id, code_hash, expired_at)
      VALUES ($1, $2, $3)
      RETURNING id
    `,
    [userId, otpHash, otpExpireAt],
  );

  return result.rows[0];
}
