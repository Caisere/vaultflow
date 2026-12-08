import { Job, Worker } from "bullmq";
import { randomUUID } from "node:crypto";
import { bgJobConstants } from "../constants/background-job-names";
import { bullmqConnection } from "../lib/bullmq-connection";
import { logger } from "../lib/logger";
import { EnqueueDeliveriesJobDataType } from "../queues/webhook.deliveries.queue";
import {
  claimWebhookDelivery,
  getWebhookDeliveryEndpointDetails,
  incrementDeliveryAttempt,
  markDeliveryAsFailed,
  markDeliveryAsSuccess,
  scheduleDeliveryRetry,
} from "../respositories/webhook.deliveries.repository";
import { calculateRetryDelay, isRetryableStatus } from "../lib/webhook";
import { sendWebhook } from "../services/webhook.services";
import { AppError } from "../lib/appError";
import { env } from "../config/env";

logger.info(
  `${bgJobConstants.webhookDelivery.WEHBOOK_DELIVERY_JOB_NAME} worker started`,
);

const workerId = `webhook-delivery-worker-${randomUUID()}`;
const MAXIMUM_DELIVERY_ATTEMPTS = env.max_delivery_attempt;

export const webhookDeliveryWorker = new Worker(
  bgJobConstants.webhookDelivery.WEBHOOK_DELIVERY_QUEUE_NAME,
  async (job: Job<EnqueueDeliveriesJobDataType>) => {
    if (job.name !== bgJobConstants.webhookDelivery.WEHBOOK_DELIVERY_JOB_NAME) {
      return;
    }

    const { deliveryId } = job.data;

    // claim the delivery
    const claimed = await claimWebhookDelivery(workerId, deliveryId);

    if (!claimed) {
      return;
    }

    const endpointDetails = await getWebhookDeliveryEndpointDetails(
      deliveryId,
      workerId,
    );

    if (!endpointDetails) return;

    // record http record attempt
    const attempt = await incrementDeliveryAttempt(
      deliveryId,
      workerId,
      MAXIMUM_DELIVERY_ATTEMPTS,
    );

    if (!attempt) return;

    let result: Awaited<ReturnType<typeof sendWebhook>> | null = null;
    let networkError: string | null = null;

    try {
      result = await sendWebhook(endpointDetails);
    } catch (error) {
      networkError =
        error instanceof AppError ? error.message : "unknown network error";
    }

    if (result?.successful) {
      const markedSuccessful = await markDeliveryAsSuccess(
        deliveryId,
        workerId,
        result.body,
      );

      if (!markedSuccessful) {
        throw new AppError(500, "Lost ownership of webhook delivery");
      }

      return;
    }

    const errorMessage =
      networkError ?? `Merchant endpoint returned HTTP ${result?.statusCode}`;
    const responseBody = result?.body ?? "";

    const retryable =
      networkError !== null ||
      (result !== null && isRetryableStatus(result.statusCode));

    if (!retryable || attempt.attempt_count >= MAXIMUM_DELIVERY_ATTEMPTS) {
      const failed = await markDeliveryAsFailed(
        deliveryId,
        workerId,
        errorMessage,
        responseBody,
      );

      if (!failed) {
        throw new AppError(
          500,
          `Could not mark delivery with id: ${deliveryId} as failed`,
        );
      }

      return;
    }

    const retryDelay = calculateRetryDelay(attempt.attempt_count);

    const scheduled = await scheduleDeliveryRetry(
      deliveryId,
      workerId,
      retryDelay,
      errorMessage,
      responseBody,
    );

    if (!scheduled) {
      throw new AppError(500, "Could not schedule delivery retry");
    }
  },
  {
    connection: bullmqConnection,
    concurrency: 5,
  },
);

webhookDeliveryWorker.on("completed", (job) => {
  logger.info(
    `${bgJobConstants.webhookDelivery.WEHBOOK_DELIVERY_JOB_NAME} job completed ${job.id}`,
  );
});

webhookDeliveryWorker.on("failed", (job, error) => {
  logger.error(
    { err: error, jobId: job?.id },
    `${bgJobConstants.webhookDelivery.WEHBOOK_DELIVERY_JOB_NAME} job failed`,
  );
});

webhookDeliveryWorker.on("error", (error) => {
  logger.error(
    { err: error },
    `${bgJobConstants.webhookDelivery.WEHBOOK_DELIVERY_JOB_NAME} job error`,
  );
});
