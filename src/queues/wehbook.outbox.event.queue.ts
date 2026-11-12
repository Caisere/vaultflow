import { Queue } from "bullmq";
import { bgJobConstants } from "../constants/background-job-names";
import { bullmqConnection } from "../lib/bullmq-connection";
import { pool } from "../lib/db";
import {
  getPendingOutboxEvents,
  updatePendingOutboxEvents,
} from "../respositories/outbox.events.repository";

const webhookOutboxEventQueue = new Queue(
  bgJobConstants.webhookOutboxEvent.WEBHOOK_OUTBOX_EVENT_QUEUE_NAME,
  {
    connection: bullmqConnection,
  },
);

type PendingOutboxEventJobData = {
  outboxEventId: string;
};

export async function publishPendingOutboxEvents() {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const events = await getPendingOutboxEvents(client);

    if (events.length === 0) {
      await client.query("ROLLBACK");
      return;
    }

    for (const event of events) {
      const jobData = {
        outboxEventId: event.id,
      } satisfies PendingOutboxEventJobData;

      webhookOutboxEventQueue.add(
        bgJobConstants.webhookOutboxEvent.WEBHOOK_OUTBOX_EVENT_JOB_NAME,
        jobData,
        {
          jobId: `outbox-${event.id}`,
          attempts: 5,
          backoff: {
            type: "exponential",
            delay: 2000,
          },
          removeOnComplete: true,
          removeOnFail: false,
        },
      );

      await updatePendingOutboxEvents(client, event.id);
    }

    await client.query("COMMIT");

    return events.length;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
