import { pool } from "../lib/db";
import { User } from "../types";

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
