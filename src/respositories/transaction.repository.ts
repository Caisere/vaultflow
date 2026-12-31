import { PoolClient } from "pg";
import { pool } from "../lib/db";
import {
  AuthenticateApiKeyDBData,
  CompleteIdempotencyRecordResultType,
  CreateIdempotencyRecordResultType,
  CreateTransactionRecordResultType,
  GetIdempotencyRecordResultType,
  GetTransactionDetails,
} from "../types";

export async function getAuthenticateApiKey(
  keyIdentifier: string,
): Promise<AuthenticateApiKeyDBData> {
  const result = await pool.query<AuthenticateApiKeyDBData>(
    `
        SELECT 
          ak.id AS api_key_id, 
          ak.merchant_id, 
          ak.status, 
          ak.environment, 
          ak.secret_hash, 
          ak.revoked_at, 
          ak.expires_at, 
          m.status AS merchant_status 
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
        response_body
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
        updated_at = NOW()
      WHERE id = $4
        AND merchant_id = $5
      RETURNING status
    `,
    [transactionId, responseStatus, responseBody, idempotencyKeyId, merchantId],
  );

  return result.rows[0] ?? null;
}

export async function getTransactionStatus(
  transactionId: string,
  client?: PoolClient,
) {
  const queryClient = client ? client : pool;

  const result = queryClient.query(
    `
      SELECT id, status
      FROM transactions
      WHERE id = $1
      FOR UPDATE
    `,
    [transactionId],
  );

  return (await result).rows[0] ?? null;
}

export async function updateTransactionStatus(
  transactionId: string,
  status: string,
  client?: PoolClient,
) {
  const queryClient = client ? client : pool;
  const result = await queryClient.query(
    `
        UPDATE transactions
        SET status = $2,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = $1
        RETURNING id, status, updated_at
      `,
    [transactionId, status],
  );

  return result.rows[0];
}

export async function getTransactionProcessingAttempts(
  transactionId: string,
  client?: PoolClient,
) {
  const queryClient = client ? client : pool;

  const result = await queryClient.query<{ next_attempt: number }>(
    `
      SELECT COALESCE(MAX(attempt_number), 0) + 1 AS next_attempt
      FROM transaction_processing_attempts
      WHERE transaction_id = $1
    `,
    [transactionId],
  );

  return result.rows[0].next_attempt;
}

export async function createTransactionProcessingAttempts(
  transactionId: string,
  workerId: string,
  attemptNumber: number,
  client?: PoolClient,
) {
  const queryClient = client ? client : pool;

  const result = await queryClient.query<{ id: string }>(
    `
        INSERT INTO transaction_processing_attempts (
          transaction_id,
          attempt_number,
          status,
          worker_id
        )
        VALUES ($1, $2, 'PROCESSING', $3)
        RETURNING id
      `,
    [transactionId, attemptNumber, workerId],
  );

  return result.rows[0].id;
}

export async function getTransactionDetails(
  transactionId: string,
  client?: PoolClient,
): Promise<GetTransactionDetails> {
  const queryClient = client ? client : pool;

  const result = await queryClient.query<GetTransactionDetails>(
    `
      SELECT 
        id, 
        status, 
        merchant_id,
        customer_reference,
        amount_minor,
        currency
      FROM transactions
      WHERE id = $1
    `,
    [transactionId],
  );

  return result.rows[0] ?? null;
}

export async function updateTransaction(
  status: "REQUIRES_REVIEW" | "REJECTED" | "APPROVED",
  transactionId: string,
  client: PoolClient,
) {
  const transactionResult = await client.query<{
    id: string;
    merchant_id: string;
  }>(
    `
      UPDATE transactions
        SET status = $1::varchar,
          updated_at = CURRENT_TIMESTAMP,
          processed_at = CASE
            WHEN $1::varchar = 'REJECTED' THEN CURRENT_TIMESTAMP
            ELSE processed_at
          END
        WHERE id = $2
          AND status = 'PROCESSING'
        RETURNING id, merchant_id
      `,
    [status, transactionId],
  );

  if (transactionResult.rowCount !== 1) {
    throw new Error(
      "Transaction could not be updated. It may no longer be processing.",
    );
  }

  return transactionResult.rows[0];
}

export async function updateTransactionProcessingAttempt(
  transactionId: string,
  processingAttemptId: string,
  status: "REQUIRES_REVIEW" | "REJECTED" | "APPROVED",
  client: PoolClient,
) {
  const attemptResult = await client.query(
    `
        UPDATE transaction_processing_attempts
        SET status = $1,
            completed_at = CURRENT_TIMESTAMP
        WHERE id = $2
          AND transaction_id = $3
          AND status = 'PROCESSING'
        RETURNING id
      `,
    [status, processingAttemptId, transactionId],
  );

  if (attemptResult.rowCount !== 1) {
    throw new Error("Processing attempt could not be updated.");
  }
}

export async function getTransactionForUpdate(
  client: PoolClient,
  transactionId: string,
): Promise<GetTransactionDetails | null> {
  const result = await client.query<GetTransactionDetails>(
    `
      SELECT id, merchant_id, amount_minor, currency, status
      FROM transactions
      WHERE id = $1
      FOR UPDATE
    `,
    [transactionId],
  );

  return result.rows[0] ?? null;
}

export async function fetchMerchantTransactions(merchantId: string) {}

export async function fetchMerchantTransactionById(
  merchantId: string,
  transactionId: string,
) {}
