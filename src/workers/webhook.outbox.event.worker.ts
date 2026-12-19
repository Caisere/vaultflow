import { Job, Worker } from "bullmq";
import { bgJobConstants } from "../constants/background-job-names";
import { bullmqConnection } from "../lib/bullmq-connection";
import { logger } from "../lib/logger";
import { PendingOutboxEventJobData } from "../queues/webhook.outbox.event.queue";
import {
  claimPendingDeliveries,
  claimPublishedOutboxEvent,
  createDeliveryRecords,
  getSubscribedEndpoints,
} from "../respositories/outbox.events.repository";
import { AppError } from "../lib/appError";
import { pool } from "../lib/db";
import { randomUUID } from "node:crypto";
import { enqueueDeliveries } from "../queues/webhook.deliveries.queue";

const workerId = `webhook-outbox-worker-${randomUUID()}`;

const processOutboxEventsWorker = new Worker(
  bgJobConstants.webhookOutboxEvent.WEBHOOK_OUTBOX_EVENT_QUEUE_NAME,
  async (job: Job<PendingOutboxEventJobData>) => {
    if (
      job.name !==
      bgJobConstants.webhookOutboxEvent.WEBHOOK_OUTBOX_EVENT_JOB_NAME
    ) {
      return;
    }

    const { outboxEventId } = job.data;

    const event = await claimPublishedOutboxEvent(outboxEventId);

    logger.info(event);

    if (!event) {
      throw new AppError(
        404,
        `No outbox-event found for this id: ${outboxEventId}`,
      );
    }

    // find webhook event_type subscription
    const webhookEndpoints = await getSubscribedEndpoints(
      event.merchant_id,
      event.event_type,
    );

    logger.info(webhookEndpoints);

    if (webhookEndpoints.length === 0) {
      throw new Error("No Webhook Endpoint found for this Event_Type");
    }

    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      for (const endpoint of webhookEndpoints) {
        await createDeliveryRecords(event, endpoint, client);
      }

      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }

    const deliveries = await claimPendingDeliveries(outboxEventId, workerId);

    await enqueueDeliveries(deliveries, workerId);
  },
  { connection: bullmqConnection, concurrency: 5 },
);

logger.info(
  `${bgJobConstants.webhookOutboxEvent.WEBHOOK_OUTBOX_EVENT_JOB_NAME} worker started`,
);

processOutboxEventsWorker.on("completed", (job) => {
  logger.info(
    `${bgJobConstants.webhookOutboxEvent.WEBHOOK_OUTBOX_EVENT_JOB_NAME} job completed ${job.id}`,
  );
});

processOutboxEventsWorker.on("failed", (job, error) => {
  logger.error(
    { err: error, jobId: job?.id },
    `${bgJobConstants.webhookOutboxEvent.WEBHOOK_OUTBOX_EVENT_JOB_NAME} job failed`,
  );
});
