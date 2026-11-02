import { PoolClient } from "pg";
import { pool } from "../lib/db";
import {
  ApiKeyData,
  ApiKeyEnvironment,
  ApiKeysData,
  CreateApiKeyData,
  GetApiKeysQueryType,
  RevokeApiKeyType,
  RotateApiKey,
  UpdateMetadataType,
} from "../types";

export async function createKey(
  merchantId: string,
  name: string,
  keyIdentifier: string,
  keyPrefix: string,
  hashSecretToken: string,
  environment: ApiKeyEnvironment,
  userId: string,
  expires: Date | null,
  client?: PoolClient,
): Promise<CreateApiKeyData | null> {
  const queryClient = client ? client : pool;
  const request = await queryClient.query<CreateApiKeyData>(
    `
      INSERT INTO api_keys (merchant_id, name, key_identifier, key_prefix, secret_hash, environment, created_by_user_id, expires_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id, name, environment, status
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

export async function fetchApiKeys(
  merchantId: string,
  filters: GetApiKeysQueryType,
): Promise<ApiKeysData[]> {
  const conditions: string[] = ["ak.merchant_id = $1"];
  const values: unknown[] = [merchantId];

  let conditionIndex = 2;

  if (filters.name) {
    conditions.push(`ak.name ILIKE $${conditionIndex}`);
    values.push(`%${filters.name.toUpperCase()}%`);
    conditionIndex++;
  }

  if (filters.status) {
    conditions.push(`ak.status = $${conditionIndex}`);
    values.push(filters.status.toUpperCase());
    conditionIndex++;
  }

  if (filters.environment) {
    conditions.push(`ak.environment = $${conditionIndex}`);
    values.push(filters.environment.toUpperCase());
    conditionIndex++;
  }

  const offset = (filters.page - 1) * filters.limit;

  values.push(filters.limit);
  const limitIdx = values.length;

  values.push(offset);
  const offsetIdx = values.length;

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const result = await pool.query<ApiKeysData>(
    `
      SELECT
        ak.id, 
        ak.name, 
        ak.key_prefix, 
        ak.environment, 
        ak.status, 
        (COUNT(*) OVER())::INT AS total, 
        CASE 
          WHEN ak.expires_at IS NULL THEN null
          ELSE CEIL(EXTRACT(EPOCH FROM (ak.expires_at - NOW())) / 3600)::INT
        END AS hours_left
      FROM api_keys AS ak
      ${whereClause}
      ORDER BY ak.created_at DESC
      LIMIT $${limitIdx}
      OFFSET $${offsetIdx}
    `,
    values,
  );

  return result.rows;
}

export async function fetchApiKey(
  merchantId: string,
  apiKeyId: string,
): Promise<ApiKeyData | null> {
  const result = await pool.query<ApiKeyData>(
    `
      SELECT ak.id, ak.name, ak.key_prefix, ak.environment, ak.status, u.name AS created_by, ak.revoked_by_user_id, ak.rotated_by_user_id, ak.rotated_at, ak.revoked_at, ak.expires_at, ak.last_used_at, ak.created_at, ak.updated_at, 
      CASE 
        WHEN ak.expires_at IS NULL THEN null
        ELSE CEIL(EXTRACT(EPOCH FROM (ak.expires_at - NOW())) / 3600)::INT
      END AS hours_left
      FROM api_keys AS ak
      LEFT JOIN users AS u ON ak.created_by_user_id = u.id
      WHERE ak.id = $1
        AND ak.merchant_id = $2 
    `,
    [apiKeyId, merchantId],
  );

  return result.rows[0] ?? null;
}

// interface UpdateApiKeyInput {
//   name?: string;
//   expires_at?: string | null;
// }

export async function updateMetadata(
  merchantId: string,
  apiKeyId: string,
  name: string | undefined,
  expiresAt: string | undefined | null,
  // userId: string,
  client: PoolClient,
): Promise<UpdateMetadataType | null> {
  const update: string[] = [];
  const values: unknown[] = [];

  if (name !== undefined) {
    values.push(name);
    update.push(`name = $${values.length}`);
  }

  if (expiresAt !== undefined) {
    values.push(expiresAt);
    update.push(`expires_at = $${values.length}`);
  }

  if (update.length === 0) {
    return null;
  }

  values.push(apiKeyId);
  const apiKeyIdx = `$${values.length}`;

  values.push(merchantId);
  const merchantIdIdx = `$${values.length}`;

  const queryString = `
    UPDATE api_keys
    SET ${update.join(", ")}, updated_at = NOW()
    WHERE id = ${apiKeyIdx} 
      AND merchant_id = ${merchantIdIdx}
      AND status = 'ACTIVE'
    RETURNING id, name, expires_at, status, updated_at
  `;

  const result = await client.query<UpdateMetadataType>(queryString, values);

  return result.rows[0] ?? null;
}

export async function selectApiKeyForUpdate(
  merchantId: string,
  apiKeyId: string,
  client: PoolClient,
): Promise<RevokeApiKeyType | null> {
  const result = await client.query(
    `
        SELECT id, name, status, revoked_at, expires_at, environment, created_at
        FROM api_keys
        WHERE id = $1
          AND merchant_id = $2
        FOR UPDATE
      `,
    [apiKeyId, merchantId],
  );

  return result.rows[0] ?? null;
}

export async function revokeKey(
  merchantId: string,
  apiKeyId: string,
  userId: string,
  client: PoolClient,
): Promise<RevokeApiKeyType> {
  const result = await client.query(
    `
      UPDATE api_keys
      SET 
        status = 'REVOKED',
        revoked_by_user_id = $3,
        revoked_at = NOW(),
        updated_at = NOW()
      WHERE id = $1
        AND merchant_id = $2
        AND status <> 'REVOKED'
      RETURNING id, status, revoked_at
    `,
    [apiKeyId, merchantId, userId],
  );

  return result.rows[0] ?? null;
}

export async function setGracePeriodForRotatedKey(
  merchantId: string,
  apiKeyId: string,
  userId: string,
  graceHours: number,
  client: PoolClient,
): Promise<RotateApiKey | null> {
  const result = await client.query<RotateApiKey>(
    `
      UPDATE api_keys
      SET 
        status = 'ROTATED',
        rotated_by_user_id = $3,
        rotated_at = NOW(),
        updated_at = NOW(),
        expires_at = LEAST(
          COALESCE(expires_at, 'infinity'),
          NOW() + make_interval(hours => $4)
        )
      WHERE id = $1
        AND merchant_id = $2
        AND status = 'ACTIVE'
      RETURNING id, status, rotated_at
    `,
    [apiKeyId, merchantId, userId, graceHours],
  );

  return result.rows[0] ?? null;
}
