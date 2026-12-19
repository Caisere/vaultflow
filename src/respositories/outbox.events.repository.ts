import { PoolClient } from "pg";
import {
  ClaimPublishedOutboxEventType,
  Delivery,
  PendingOutboxEvent,
  RecordPublishAttemptType,
  WebhookEndpoints,
} from "../types";
import { pool } from "../lib/db";
import { env } from "../config/env";

export const MAX_PUBLISH_ATTEMPT = env.outbox_maximum_publish_attempt;

export async function createOutboxEvent(
  merchantId: string,
  payload: {
    event: string;
    transactionId: string;
    status:
      | "REQUIRES_REVIEW"
      | "REJECTED"
      | "APPROVED"
      | "SUCCESSFUL"
      | "FAILED";
    reason?: string | null;
  },
  client: PoolClient,
  availableAt?: Date | null,
) {
  await client.query(
    `INSERT INTO outbox_events (
        merchant_id,
        transaction_id,
        event_type,
        payload,
        available_at,
        last_error
      )
      VALUES ($1, $2, $3, $4::jsonb, COALESCE($5, CURRENT_TIMESTAMP), $6)`,
    [
      merchantId,
      payload.transactionId,
      payload.event,
      JSON.stringify(payload),
      availableAt ?? null,
      payload.reason ?? null,
    ],
  );
}

export async function getPendingOutboxEvents(
  client: PoolClient,
): Promise<PendingOutboxEvent[]> {
  const result = await client.query<PendingOutboxEvent>(
    `
      SELECT id, event_type, payload
      FROM outbox_events
      WHERE status = 'PENDING' 
        AND available_at <= CURRENT_TIMESTAMP
      ORDER BY created_at ASC
      LIMIT 20
      FOR UPDATE SKIP LOCKED
    `,
  );

  return result.rows;
}

export async function claimOutboxEvents(
  publisherId: string,
): Promise<PendingOutboxEvent[]> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query(
      `WITH available_events AS (
        SELECT id
        FROM outbox_events
        WHERE (
          status = 'PENDING'
          AND available_at <= CURRENT_TIMESTAMP
        )
        OR (
          status = 'PROCESSING'
          AND locked_at < CURRENT_TIMESTAMP - INTERVAL '1 minute'
        )
        ORDER BY created_at ASC
        LIMIT 20
        FOR UPDATE SKIP LOCKED
      )
      UPDATE outbox_events AS events
      SET status = 'PROCESSING',
          locked_at = CURRENT_TIMESTAMP,
          locked_by = $1
      FROM available_events
      WHERE events.id = available_events.id
      RETURNING events.id, events.event_type, events.payload, events.attempts, events.locked_by, events.retry_count, events.transaction_id`,
      [publisherId],
    );

    await client.query("COMMIT");

    return result.rows;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function recordPublishAttempt(
  eventId: string,
  publisherId: string,
): Promise<RecordPublishAttemptType> {
  const result = await pool.query<RecordPublishAttemptType>(
    `
      UPDATE outbox_events
      SET 
        attempts = attempts + 1,
        retry_count = retry_count + 1
      WHERE id = $1
        AND status = 'PROCESSING'
        AND locked_by = $2
        AND retry_count < $3
      RETURNING attempts, retry_count
    `,
    [eventId, publisherId, MAX_PUBLISH_ATTEMPT],
  );

  return result.rows[0] ?? null;
}

export async function markEventAsPublished(
  eventId: string,
  publisherId: string,
): Promise<void> {
  await pool.query(
    `
      UPDATE outbox_events
      SET status = 'PUBLISHED',
        published_at = CURRENT_TIMESTAMP,
        locked_at = NULL,
        locked_by = NULL
      WHERE id = $1
      AND status = 'PROCESSING'
        AND locked_by = $2 
    `,
    [eventId, publisherId],
  );
}

export async function markEventAsFailed(
  eventId: string,
  error: string,
  publisherId: string,
) {
  await pool.query(
    `
      UPDATE outbox_events
      SET status = 'FAILED',
        last_error = $1,
        locked_at = NULL,
        locked_by = NULL
      WHERE id = $2
        AND status = 'PROCESSING'
        AND locked_by = $3`,
    [error, eventId, publisherId],
  );
}

export async function scheduleEventRetry(
  eventId: string,
  errorMessage: string,
  publisherId: string,
  retryDelay: number,
) {
  await pool.query(
    `
      UPDATE outbox_events
      SET status = 'PENDING',
        available_at = CURRENT_TIMESTAMP + ($1 * INTERVAL '1 millisecond'), 
        last_error = $2,
        locked_at = NULL,
        locked_by = NULL
      WHERE id = $3
        AND status = 'PROCESSING'
        AND locked_by = $4`,
    [retryDelay, errorMessage, eventId, publisherId],
  );
}

export async function claimPublishedOutboxEvent(
  outboxEventId: string,
): Promise<ClaimPublishedOutboxEventType | null> {
  const result = await pool.query<ClaimPublishedOutboxEventType>(
    `
      SELECT id, merchant_id, transaction_id, event_type, payload
      FROM outbox_events
      WHERE id = $1
        AND status = 'PUBLISHED'
    `,
    [outboxEventId],
  );

  return result.rows[0] ?? null;
}

export async function getSubscribedEndpoints(
  merchantId: string,
  eventType: string,
): Promise<WebhookEndpoints[]> {
  const result = await pool.query<WebhookEndpoints>(
    `
      SELECT 
        we.id,
        we.merchant_id
      FROM webhook_endpoints AS we
      INNER JOIN webhook_subscriptions AS ws 
        ON ws.webhook_endpoints_id = we.id 
      WHERE we.merchant_id = $1
        AND we.status = 'ACTIVE'
        AND ws.event_type = $2
    `,
    [merchantId, eventType],
  );

  return result.rows;
}

export async function createDeliveryRecords(
  event: ClaimPublishedOutboxEventType,
  endpoint: WebhookEndpoints,
  client: PoolClient,
) {
  await client.query(
    `
      INSERT INTO webhook_deliveries (
        merchant_id,
        endpoint_id,
        transaction_id,
        outbox_event_id,
        event_type,
        payload
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (outbox_event_id, endpoint_id)
      DO NOTHING
    `,
    [
      event.merchant_id,
      endpoint.id,
      event.transaction_id,
      event.id,
      event.event_type,
      JSON.stringify(event.payload),
    ],
  );
}

export async function claimPendingDeliveries(
  outboxEventId: string,
  workerId: string,
): Promise<Delivery[]> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query(
      `
        WITH candidates AS (
          SELECT id
          FROM webhook_deliveries
          WHERE outbox_event_id = $1
            AND status = 'PENDING'
            AND queued_at IS NULL
            AND (
              queue_locked_at IS NULL OR queue_locked_at < CURRENT_TIMESTAMP - INTERVAL '1 minute'
            )
          ORDER BY created_at
          FOR UPDATE SKIP LOCKED
        ) 
        UPDATE webhook_deliveries AS wd
        SET 
          queue_locked_at = NOW(),
          queue_locked_by = $2
        FROM candidates
        WHERE wd.id = candidates.id
        RETURNING wd.id
      `,
      [outboxEventId, workerId],
    );

    await client.query("COMMIT");

    return result.rows;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function updateDeliveryQueueAttempt(
  deliveryId: string,
  workerId: string,
): Promise<number | null> {
  const result = await pool.query(
    `
      UPDATE webhook_deliveries
      SET 
        queue_attempts = queue_attempts + 1
      WHERE id = $1
        AND queue_locked_by = $2
      RETURNING id
    `,
    [deliveryId, workerId],
  );

  return result.rowCount;
}
// AND queue_locked_at IS NULL

export async function updateDeliveryQueueError(
  message: string,
  deliveryId: string,
  workerId: string,
): Promise<void> {
  await pool.query(
    `
      UPDATE webhook_deliveries
      SET 
        queue_last_error = $1,
        queue_locked_at = NULL,
        queue_locked_by = NULL
      WHERE id = $2
        AND queue_locked_by = $3
    `,
    [message, deliveryId, workerId],
  );
}

export async function confirmDeliveryJobQueued(
  deliveryId: string,
  workerId: string,
): Promise<void> {
  await pool.query(
    `
      UPDATE webhook_deliveries
      SET 
        queued_at = NOW(),
        queue_locked_at = NULL,
        queue_locked_by = NULL,
        queue_last_error = NULL
      WHERE id = $1
        AND queue_locked_by = $2
    `,
    [deliveryId, workerId],
  );
}
