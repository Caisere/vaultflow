import { PoolClient } from "pg";
import { AppError } from "../lib/appError";
import { pool } from "../lib/db";
import {
  DBUser,
  RefreshSession,
  User,
  VerificationCodeData,
  VerificationData,
} from "../types";

export async function findUserByEmailWithPassword(
  email: string,
): Promise<DBUser> {
  const result = await pool.query<DBUser>(
    `
      SELECT id, name, password_hash, email, status, created_at, email_verified_at
      FROM users
      WHERE email = $1
    `,
    [email],
  );

  return result.rows[0] ?? null;
}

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

export async function findUserById(userId: string): Promise<User | null> {
  const result = await pool.query<User>(
    `
      SELECT id, name, email, status, created_at
      FROM users
      WHERE id = $1
    `,
    [userId],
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

export async function getVerificationDataByUserId(
  userId: string,
): Promise<VerificationData | null> {
  const result = await pool.query<VerificationData>(
    `
      SELECT id, status, code_hash, attempts, user_id, expired_at, created_at, verified_at
      FROM verification_codes
      WHERE user_id = $1 
        AND status = 'ACTIVE'
    `,
    [userId],
  );

  return result.rows[0] ?? null;
}

export async function increaseVerificationAttempts(
  verificationId: string,
): Promise<void> {
  await pool.query(
    `
      UPDATE verification_codes
      SET attempts = attempts + 1
      WHERE id = $1
    `,
    [verificationId],
  );
}

export async function confirmEmail(
  verificationId: string,
  userId: string,
): Promise<void> {
  if (!verificationId || !userId) {
    throw new AppError(404, "MISSING_REQUIRED_PARAMETERS");
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const verificationResult = await client.query(
      `
      UPDATE verification_codes
      SET verified_at = NOW(), 
        status = 'USED'
      WHERE id = $1::uuid AND status = 'ACTIVE'
    `,
      [verificationId],
    );

    if (verificationResult.rowCount === 0) {
      throw new AppError(400, "INVALID_OR_EXPIRED_TOKEN");
    }

    await client.query(
      `
      UPDATE users
      SET email_verified_at = NOW(), 
        updated_at = NOW()
      WHERE id = $1::uuid
    `,
      [userId],
    );

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw new AppError(500, "Email confirmation failed");
  } finally {
    client.release();
  }
}

export async function supersededVerificationCode(
  oldVerificationCodeId: string,
): Promise<void> {
  await pool.query(
    `
      UPDATE verification_codes
      SET status = 'SUPERSIDED'
      WHERE id = $1
        AND status = 'ACTIVE'
    `,
    [oldVerificationCodeId],
  );
}

export async function createRefreshSession(
  userId: string,
  familyId: string,
  refreshTokenHash: string,
  expiresAt: Date,
  absoluteExpiresAt: Date,
): Promise<RefreshSession> {
  const result = await pool.query(
    `
      INSERT INTO refresh_sessions (user_id, family_id, token_hash, expires_at, absolute_expires_at)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id, user_id, family_id, token_hash, expires_at, absolute_expires_at, revoked_at, created_at
    `,
    [userId, familyId, refreshTokenHash, expiresAt, absoluteExpiresAt],
  );

  return result.rows[0] ?? null;
}

// ==============================
// refresh-session db operations
// ==============================

export async function findSessionByTokenHash(
  client: PoolClient,
  tokenHash: string,
): Promise<RefreshSession | null> {
  const result = await client.query(
    `
      SELECT * 
      FROM refresh_sessions
      WHERE token_hash = $1
      FOR UPDATE
    `,
    [tokenHash],
  );

  return result.rows[0] ?? null;
}

export async function revokeFamily(
  client: PoolClient,
  familyId: string,
): Promise<void> {
  await client.query(
    `
      UPDATE refresh_sessions
      SET revoked_at = NOW()
      WHERE family_id = $1
        AND revoked_at IS NULL
    `,
    [familyId],
  );
}

export async function revokeCurrentSession(
  client: PoolClient,
  sessionId: string,
): Promise<void> {
  await client.query(
    `
      UPDATE refresh_sessions
      SET revoked_at = NOW()
      WHERE id = $1
    `,
    [sessionId],
  );
}

export async function createNewSession(
  userId: string,
  familyId: string,
  refreshTokenHash: string,
  expiresAt: Date,
  absoluteExpiresAt: Date,
): Promise<RefreshSession> {
  const result = await pool.query(
    `
      INSERT INTO refresh_sessions (user_id, family_id, token_hash, expires_at, absolute_expires_at)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id, user_id, family_id, token_hash, expires_at, absolute_expires_at, revoked_at, created_at
    `,
    [userId, familyId, refreshTokenHash, expiresAt, absoluteExpiresAt],
  );

  return result.rows[0] ?? null;
}

// =================
// fetchCurrentUser
// =================

export async function fetchCurrentUser(userId: string): Promise<User | null> {
  const result = await pool.query<User>(
    `
      SELECT id, name, email, status
      FROM users
      WHERE id = $1
    `,
    [userId],
  );

  return result.rows[0] ?? null;
}

export async function revokeSessionFamily(hashToken: string): Promise<void> {
  await pool.query(
    `
      UPDATE refresh_sessions
      SET revoked_at = NOW()
      WHERE family_id = (SELECT family_id FROM refresh_sessions WHERE token_hash = $1)
        AND revoked_at IS NULL
    `,
    [hashToken],
  );
}
