import { pool } from "../lib/db";
import { ApiKeyEnvironment, CreateApiKeyData } from "../types";

export async function createKey(
  merchantId: string,
  name: string,
  keyIdentifier: string,
  keyPrefix: string,
  hashSecretToken: string,
  environment: ApiKeyEnvironment,
  userId: string,
  expires: Date | null,
): Promise<CreateApiKeyData | null> {
  const request = await pool.query<CreateApiKeyData>(
    `
      INSERT INTO api_keys (merchant_id, name, key_identifier, key_prefix, secret_hash, environment, created_by_user_id, expires_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id, name, key_prefix, environment, status, expires_at
    `,
    [
      merchantId,
      name,
      keyIdentifier,
      keyPrefix,
      hashSecretToken,
      environment,
      userId,
      expires,
    ],
  );

  return request.rows[0] ?? null;
}
