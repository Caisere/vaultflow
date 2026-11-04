import { PoolClient } from "pg";
import { pool } from "../lib/db";
import {
  AuthenticateApiKeyDBData,
  CompleteIdempotencyRecordResultType,
  CreateIdempotencyRecordResultType,
  CreateTransactionRecordResultType,
  GetIdempotencyRecordResultType,
} from "../types";

export async function getAuthenticateApiKey(
  keyIdentifier: string,
): Promise<AuthenticateApiKeyDBData> {
  const result = await pool.query<AuthenticateApiKeyDBData>(
    `
        SELECT ak.id AS api_key_id, ak.merchant_id, ak.status, ak.environment, ak.secret_hash, ak.revoked_at, ak.expires_at, m.status AS merchant_status 
        FROM api_keys as ak
        INNER JOIN merchants AS m ON m.id = ak.merchant_id 
        WHERE key_identifier = $1
      `,
    [keyIdentifier],
  );

  return result.rows[0];
}

export async function createTransactionRecord(
  merchantId: string,
  externalReference: string,
  amount: BigInt,
  currency: "NGN" | "USD",
  customerReference: string,
  client: PoolClient,
): Promise<CreateTransactionRecordResultType> {
  const result = await client.query<CreateTransactionRecordResultType>(
    `
      INSERT INTO transactions (
        merchant_id,
        external_reference,
        amount_minor,
        currency,
        customer_reference
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id;
    `,
    [merchantId, externalReference, amount, currency, customerReference],
  );

  return result.rows[0] ?? null;
}

export async function createIdempotencyRecord(
  idempotencyKey: string,
  merchantId: string,
  requeshHash: string,
  client: PoolClient,
): Promise<CreateIdempotencyRecordResultType> {
  const result = await client.query<CreateIdempotencyRecordResultType>(
    `
      INSERT INTO idempotency_records (merchant_id, key, request_hash, status, expires_at)
      VALUES ($1, $2, $3, 'IN_PROGRESS', CURRENT_TIMESTAMP + INTERVAL '24 hours'
      )
      ON CONFLICT (merchant_id, key) DO NOTHING
      RETURNING id
    `,
    [merchantId, idempotencyKey, requeshHash],
  );

  return result.rows[0] ?? null;
}

export async function getIdempotencyRecord(
  idempotencyKey: string,
  merchantId: string,
  client: PoolClient,
): Promise<GetIdempotencyRecordResultType> {
  const result = await client.query<GetIdempotencyRecordResultType>(
    `
      SELECT
        id,
        request_hash,
        status,
        response_status,
        response_body,
      FROM idempotency_records
      WHERE merchant_id = $1
        AND key = $2
        AND expires_at > NOW();
    `,
    [merchantId, idempotencyKey],
  );

  return result.rows[0] ?? null;
}

export async function completeIdempotencyRecord(
  transactionId: string,
  idempotencyKeyId: string,
  merchantId: string,
  responseStatus: number,
  responseBody: object,
  client: PoolClient,
): Promise<CompleteIdempotencyRecordResultType> {
  const result = await client.query<CompleteIdempotencyRecordResultType>(
    `
      UPDATE idempotency_records
      SET 
        transaction_id = $1,
        response_status = $2,
        response_body = $3,
        status = 'COMPLETED', 
        updatad_at = NOW()
      WHERE id = $4
        AND merchant_id = $5
      RETURNING status
    `,
    [transactionId, responseStatus, responseBody, idempotencyKeyId, merchantId],
  );

  return result.rows[0] ?? null;
}
