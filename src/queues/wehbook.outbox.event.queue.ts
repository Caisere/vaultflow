import { Queue } from "bullmq";
import { bgJobConstants } from "../constants/background-job-names";
import { bullmqConnection } from "../lib/bullmq-connection";
import {
  claimOutboxEvents,
  markEventAsPublished,
} from "../respositories/outbox.events.repository";
import { randomUUID } from "node:crypto";

const publisherId = `outbox-publisher-${randomUUID()}`;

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
  const events = await claimOutboxEvents(publisherId);

  for (const event of events) {
    const jobData = {
      outboxEventId: event.id,
    } satisfies PendingOutboxEventJobData;

    try {
      await webhookOutboxEventQueue.add(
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

      await markEventAsPublished(event.id, publisherId);
    } catch (error) {}
  }

  return events.length;
}
