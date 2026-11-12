import { PoolClient } from "pg";
import { PendingOutboxEvent } from "../types";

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

export async function updatePendingOutboxEvents(
  client: PoolClient,
  eventId: string,
): Promise<void> {
  await client.query(
    `
      UPDATE outbox_events
      SET status = 'PUBLISHED',
        published_at = CURRENT_TIMESTAMP,
        attempts = attempts + 1
      WHERE id = $1
    `,
    [eventId],
  );
}
