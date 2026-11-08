import { pool } from "../lib/db";

export async function highFrequencyDb(
  merchantId: string,
  customerReference: string,
  window_minutes: number,
  transactionId: string,
  max_count: number,
): Promise<{ triggered: boolean }> {
  const result = await pool.query<{ transaction_count: number }>(
    `
      SELECT COUNT(*)::int AS transaction_count
      FROM transactions
      WHERE merchant_id = $1
        AND customer_reference = $2
        AND created_at >= CURRENT_TIMESTAMP - make_interval(mins => $3::int)
        AND id <> $4
    `,
    [merchantId, customerReference, window_minutes, transactionId],
  );

  const transactionCount = result.rows[0].transaction_count;

  return { triggered: transactionCount > max_count };
}

export async function repeatedFailureDb(
  merchantId: string,
  customerReference: string,
  window_minutes: number,
  transactionId: string,
  min_failures: number,
): Promise<{ triggered: boolean }> {
  const result = await pool.query<{ transaction_count: number }>(
    `
      SELECT COUNT(*)::int AS failure_count
      FROM transactions
      WHERE merchant_id = $1
        AND customer_reference = $2
        AND status = 'FAILED',
        AND created_at = CURRENT_TIMESTAMP = make_interval(mins => $3::int)
        AND id <> $4
    `,
    [merchantId, customerReference, window_minutes, transactionId],
  );

  const failedTransactionCount = result.rows[0].transaction_count;

  return {
    triggered: failedTransactionCount > min_failures,
  };
}
