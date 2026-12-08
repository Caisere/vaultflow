import { pool } from "../lib/db";
import {
  ClaimRecoverableDelivery,
  Delivery,
  DeliveryStatus,
  IncrementDeliveryAttemptType,
  RecoverableDeliveries,
  WebhookDeliveryEndpointDetails,
} from "../types";

// claim webhook delivery
export async function claimWebhookDelivery(
  workerId: string,
  deliveryId: string,
): Promise<Delivery | null> {
  const result = await pool.query<Delivery>(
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
          status = 'PROCESSING' AND locked_at < CURRENT_TIMESTAMP - INTERVAL '1 minute'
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
  maxDeliveryCount: number,
): Promise<IncrementDeliveryAttemptType | null> {
  const result = await pool.query<IncrementDeliveryAttemptType>(
    `
      UPDATE webhook_deliveries
      SET
        attempt_count = attempt_count + 1
      WHERE id = $1
        AND locked_by = $2
        AND status = 'PROCESSING'
        AND attempt_count < $3
      RETURNING attempt_count
    `,
    [deliveryId, workerId, maxDeliveryCount],
  );

  return result.rows[0] ?? null;
}

// get webhook-endpoint details for the delivery
export async function getWebhookDeliveryEndpointDetails(
  deliveryId: string,
  workerId: string,
): Promise<WebhookDeliveryEndpointDetails | null> {
  const result = await pool.query<WebhookDeliveryEndpointDetails>(
    `
      SELECT
        we.url AS endpoint_url,
        we.secret_encrypted AS secret,
        wd.payload,
        wd.event_id
      FROM webhook_deliveries AS wd
      INNER JOIN webhook_endpoints AS we 
        ON we.id = wd.endpoint_id
      WHERE wd.id = $1
        AND wd.locked_by = $2
        AND wd.status = 'PROCESSING'
    `,
    [deliveryId, workerId],
  );

  return result.rows[0] ?? null;
}

export async function markDeliveryAsSuccess(
  deliveryId: string,
  workerId: string,
  responseBody: string,
): Promise<boolean> {
  const result = await pool.query(
    `
      UPDATE webhook_deliveries
      SET 
        status = 'SUCCESS',
        last_response = $3,
        updated_at = NOW(),
        last_error = NULL,
        locked_by = NULL,
        locked_at = NULL
      WHERE id = $1
        AND status = 'PROCESSING'
        AND locked_by = $2
      RETURNING id
    `,
    [deliveryId, workerId, responseBody],
  );

  return result.rowCount === 1;
}

export async function markDeliveryAsFailed(
  deliveryId: string,
  workerId: string,
  errorMessage: string,
  responseBody: string,
): Promise<boolean> {
  const result = await pool.query(
    `
      UPDATE webhook_deliveries
      SET 
        status = 'FAILED',
        last_response = $3,
        last_error = $4,
        updated_at = NOW(),
        locked_by = NULL,
        locked_at = NULL
      WHERE id = $1
        AND status = 'PROCESSING'
        AND locked_by = $2
      RETURNING id
    `,
    [deliveryId, workerId, responseBody, errorMessage],
  );

  return result.rowCount === 1;
}

export async function scheduleDeliveryRetry(
  deliveryId: string,
  workerId: string,
  retryDelay: number,
  error: string,
  responseBody: string,
) {
  const result = await pool.query(
    `
      UPDATE webhook_deliveries
      SET 
        status = 'PENDING',
        next_attempt_at = CURRENT_TIMESTAMP + ($3 * INTERVAL '1 millisecond'),
        last_response = $4,
        last_error = $5,
        updated_at =  CURRENT_TIMESTAMP,
        locked_by = NULL,
        locked_at = NULL
      WHERE id = $1
        AND status = 'PROCESSING'
        AND locked_by = $2
      RETURNING id
    `,
    [deliveryId, workerId, retryDelay, responseBody, error],
  );

  return result.rowCount === 1;
}

export async function getRecoverableDeliveries(): Promise<
  RecoverableDeliveries[]
> {
  const result = await pool.query<RecoverableDeliveries>(
    `
      SELECT id, status
      FROM webhook_deliveries
      WHERE (
        status = 'PENDING'
        AND (
          next_attempt_at IS NULL 
          OR next_attempt_at <= CURRENT_TIMESTAMP
        )
      )
        OR
      (
        status = 'PROCESSING'
        AND locked_at < CURRENT_TIMESTAMP - INTERVAL '1 minute'
      )
      ORDER BY created_at
      LIMIT 50
    `,
  );

  return result.rows;
}

export async function claimRecoverableDeliveries(
  schedulerId: string,
): Promise<ClaimRecoverableDelivery[]> {
  const result = await pool.query<ClaimRecoverableDelivery>(
    `
      WITH candidates AS (
        SELECT id
        FROM webhook_deliveries
        WHERE (
          (
            status = 'PENDING'
            AND (
              next_attempt_at IS NULL
              OR next_attempt_at <= CURRENT_TIMESTAMP
            )
          )
          OR
          (
            status = 'PROCESSING'
            AND locked_at < CURRENT_TIMESTAMP - INTERVAL '1 minute'
          )
        )
        AND (
          queue_locked_at IS NULL
          OR queue_locked_at < CURRENT_TIMESTAMP - INTERVAL '1 minute'
        )
        ORDER BY created_at
        LIMIT 50
        FOR UPDATE SKIP LOCKED
      )
      UPDATE webhook_deliveries AS wd
      SET
        queue_locked_by = $1,
        queue_locked_at = CURRENT_TIMESTAMP
      FROM candidates
      WHERE wd.id = candidates.id
      RETURNING wd.id, wd.status 
    `,
    [schedulerId],
  );

  return result.rows;
}

export async function releaseDeliveryLock(
  deliveryId: string,
  schedulerId: string,
): Promise<void> {
  await pool.query(
    `
      UPDATE webhook_deliveries
      SET 
        queue_locked_at = NULL,
        queue_locked_by = NULL
      WHERE id = $1
        AND queue_locked_by = $2
    `,
    [deliveryId, schedulerId],
  );
}

export async function getDeliveryStatus(
  deliveryId: string,
): Promise<DeliveryStatus | null> {
  const result = await pool.query<DeliveryStatus>(
    `
      SELECT id, status, locked_at
      FROM webhook_deliveries
      WHERE id = $1
    `,
    [deliveryId],
  );

  return result.rows[0] ?? null;
}