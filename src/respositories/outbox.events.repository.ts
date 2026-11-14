import { PoolClient } from "pg";
import { PendingOutboxEvent, RecordPublishAttemptType } from "../types";
import { pool } from "../lib/db";
import { env } from "../config/env";

export const MAX_PUBLISH_ATTEMPT = env.outbox_maximum_publish_attempt;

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
      RETURNING events.id, events.event_type, events.payload, events.attempts, events.locked_by, events.retry_count`,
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
