import { PoolClient } from "pg";
import { pool } from "../lib/db";
import { AuthenticateApiKeyDBData } from "../types";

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
) {
  const result = await client.query(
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
) {
  const result = await client.query(
    `
      INSERT INTO idempotency_records (merchant_id, key, request_hash, status, expires_at)
      VALUES ($1, $2, $3, 'IN_PROGRESS', CURRENT_TIMESTAMP + INTERVAL '24 hours'
      );
      ON CONFLICT (merchant_id, key) DO NOTHING
      RETURNING id
    `,
    [merchantId, idempotencyKey, requeshHash],
  );

  return result.rows[0] ?? null;
}

export async function getTransactionByIdempotencyKey(
  idempotencyKey: string,
  merchantId: string,
  client: PoolClient,
) {
  const result = await client.query(
    `
      SELECT
        ir.request_hash,
        ir.status,
        ir.response_status,
        ir.response_body,
        t.id AS transaction_id
        t.status AS transaction_status
        t.amount_minor AS amount 
      FROM idempotency_records AS ir
      LEFT JOIN transactions AS t
        ON t.id = ir.transaction_id
      WHERE ir.merchant_id = $1
        AND ir.key = $2;
    `,
    [merchantId, idempotencyKey],
  );

  return result.rows[0];
}

export async function updateIdempotencyKeyTnxId(
  transactionId: string,
  idempotencyKeyId: string,
  merchantId: string,
  client: PoolClient,
) {
  const result = await client.query(
    `
      UPDATE idempotency_records
      SET transaction_id = $1, 
        status = 'COMPLETED', 
        updatad_at = NOW()
      WHERE id = $2
        AND merchant_id = $3
      RETURNING status
    `,
    [transactionId, idempotencyKeyId, merchantId],
  );

  return result.rows[0] ?? null;
}
