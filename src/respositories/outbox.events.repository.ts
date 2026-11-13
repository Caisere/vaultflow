import { PoolClient } from "pg";
import { PendingOutboxEvent } from "../types";
import { pool } from "../lib/db";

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
          attempts = attempts + 1,
          locked_by = $1
      FROM available_events
      WHERE events.id = available_events.id
      RETURNING events.id, events.event_type, events.payload, events.attempts`,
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
        AND locked_by = $2 
    `,
    [eventId, publisherId],
  );
}

export async function markEventAsFailed(
  eventId: string,
  error: string,
  retryDelay: number,
  publisherId: string,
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
    [retryDelay, error, eventId, publisherId],
  );
}

