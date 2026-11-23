import { pool } from "../lib/db";
import { Delivery, IncrementDeliveryAttemptType } from "../types";

// claim webhook delivery
export async function claimWebhookDelivery(
  workerId: string,
  deliveryId: string,
): Promise<Delivery | null> {
  const result = await pool.query(
    `
      UPDATE webhook_deliveries
      SET 
        status = 'PROCESSING',
        locked_at = CURRENT_TIMESTAMP,
        locked_by = $2
      WHERE id = $1
      AND (
        status = 'PENDING'
        OR (
          status = 'PROCESSING AND locked_at < CURRENT_TIMESTAMP - INTERVAL '1 minute'
        )
      )
      AND (
        next_attempt_at IS NULL OR next_attempt_at <= CURRENT_TIMESTAMP
      )
      RETURNING id
    `,
    [deliveryId, workerId],
  );

  return result.rows[0] ?? null;
}

export async function incrementDeliveryAttempt(
  deliveryId: string,
  workerId: string,
): Promise<IncrementDeliveryAttemptType | null> {
  const result = await pool.query(
    `
      UPDATE webhook_deliveries
      SET
        attempt_count = attempt_count + 1
      WHERE id = $1
        AND locked_by = $2
        AND status = 'PROCESSING'
      RETURNING id
    `,
    [deliveryId, workerId],
  );

  return result.rows[0] ?? null;
}
