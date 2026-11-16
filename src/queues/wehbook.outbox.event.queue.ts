import { Queue } from "bullmq";
import { bgJobConstants } from "../constants/background-job-names";
import { bullmqConnection } from "../lib/bullmq-connection";
import {
  claimOutboxEvents,
  markEventAsFailed,
  markEventAsPublished,
  MAX_PUBLISH_ATTEMPT,
  recordPublishAttempt,
  scheduleEventRetry,
} from "../respositories/outbox.events.repository";
import { randomUUID } from "node:crypto";
import { failedEventRetryDelay } from "../lib/helper";

const publisherId = `outbox-publisher-${randomUUID()}`;

const webhookOutboxEventQueue = new Queue(
  bgJobConstants.webhookOutboxEvent.WEBHOOK_OUTBOX_EVENT_QUEUE_NAME,
  {
    connection: bullmqConnection,
  },
);

export type PendingOutboxEventJobData = {
  outboxEventId: string;
};

export async function publishPendingOutboxEvents() {
  const events = await claimOutboxEvents(publisherId);

  for (const event of events) {
    if (event.retry_count >= MAX_PUBLISH_ATTEMPT) {
      await markEventAsFailed(
        event.id,
        "Automatic publishing attempts exhausted",
        publisherId,
      );

      continue;
    }

    const attempt = await recordPublishAttempt(event.id, publisherId);

    if (!attempt) {
      continue;
    }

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
          // removeOnComplete: true,
          removeOnFail: false,
        },
      );

      await markEventAsPublished(event.id, publisherId);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown publishing error";

      if (attempt.retry_count >= MAX_PUBLISH_ATTEMPT) {
        await markEventAsFailed(event.id, message, publisherId);
        continue;
      }

      const retryDelay = failedEventRetryDelay(attempt.retry_count);

      await scheduleEventRetry(event.id, message, publisherId, retryDelay);
    }
  }

  return events.length;
}
