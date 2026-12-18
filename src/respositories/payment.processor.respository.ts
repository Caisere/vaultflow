import { PoolClient } from "pg";
import { pool } from "../lib/db";
import { ClaimPaymentAttempt, PaymentAttempt } from "../types";

export async function getPaymentAttemptCount(
  client: PoolClient,
  transactionId: string,
): Promise<number> {
  const result = await client.query<{
    attempt_count: number;
  }>(
    `
      SELECT COUNT(*) AS attempt_count
      FROM payment_attempts
      WHERE transaction_id = $1
    `,
    [transactionId],
  );

  return result.rows[0].attempt_count;
}

export async function createPaymentAttempt(
  client: PoolClient,
  transactionId: string,
  attemptNumber: number,
  idempotencyKey: string,
  // workerId: string,
): Promise<PaymentAttempt | null> {
  const result = await client.query<PaymentAttempt>(
    `
      INSERT INTO payment_attempts (transaction_id, attempt_number, idempotency_key)
      VALUES ($1, $2, $3)
      RETURNING id, transaction_id, attempt_number, status, idempotency_key, started_at
    `,
    [transactionId, attemptNumber, idempotencyKey],
  );

  return result.rows[0] ?? null;
}

export async function getProcessingPaymentAttempt(
  client: PoolClient,
  transactionId: string,
): Promise<PaymentAttempt | null> {
  const result = await client.query<PaymentAttempt>(
    `
      SELECT id, status, attempt_number, transaction_id, idempotency_key, started_at
      FROM payment_attempts
      WHERE transaction_id = $1
        AND status = 'PROCESSING'
      ORDER BY attempt_number DESC
      LIMIT 1
      FOR UPDATE
    `,
    [transactionId],
  );

  return result.rows[0] ?? null;
}

export async function claimPaymentAttempt(
  client: PoolClient,
  attemptId: string,
  workerId: string,
): Promise<ClaimPaymentAttempt | null> {
  const result = await client.query<ClaimPaymentAttempt>(
    `
      UPDATE payment_attempts
      SET 
        locked_by = $2,
        locked_at = CURRENT_TIMESTAMP,
        updated_at = CURRENT_TIMESTAMP
      where id = $1
        AND status = 'PROCESSING'
        AND (
          locked_at IS NULL
          OR
          locked_at < CURRENT_TIMESTAMP - INTERVAL '1 minute'
        )
      RETURNING id, transaction_id, attempt_number, status, idempotency_key, locked_by, locked_at
    `,
    [attemptId, workerId],
  );

  return result.rows[0] ?? null;
}

type PaymentAttemptStatus = "SUCCEEDED" | "FAILED" | "UNKNOWN";

interface UpdatePaymentAttemptInput {
  attemptId: string;
  workerId: string;
  status: PaymentAttemptStatus;
  processorReference?: string | null;
  failureReason?: string | null;
}

export async function updatePaymentAttempt(
  client: PoolClient,
  input: UpdatePaymentAttemptInput,
) {
  const result = await client.query(
    `
      UPDATE payment_attempts
      SET
        status = $3,
        processor_reference = $4,
        failure_reason = $5,
        completed_at = CURRENT_TIMESTAMP,
        locked_by = NULL,
        locked_at = NULL,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
        AND locked_by = $2
      RETURNING *
    `,
    [
      input.attemptId,
      input.workerId,
      input.status,
      input.processorReference ?? null,
      input.failureReason ?? null,
    ],
  );

  return result.rows[0] ?? null;
}
