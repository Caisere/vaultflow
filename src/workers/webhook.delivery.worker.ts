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
  markDeliveryAsSuccess,
} from "../respositories/webhook.deliveries.repository";
import { decryptSecret } from "../lib/webhook";
import { sendWebhook } from "../services/webhook.services";
import { AppError } from "../lib/appError";

logger.info(
  `${bgJobConstants.webhookDelivery.WEHBOOK_DELIVERY_JOB_NAME} worker started`,
);

const workerId = `webhook-delivery-worker-${randomUUID()}`;

const webhookDeliveryWorker = new Worker(
  bgJobConstants.merchantsJob.INVITATION_EMAIL_QUEUE_NAME,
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

    // record http record attempt
    const attempt = await incrementDeliveryAttempt(deliveryId, workerId);

    if (!attempt) return;

    const endpointDetails = await getWebhookDeliveryEndpointDetails(
      deliveryId,
      workerId,
    );

    if (!endpointDetails) return;

    const {
      statusCode,
      body: responseBody,
      successful,
    } = await sendWebhook(endpointDetails);

    if (successful) {
      const markedSuccessful = await markDeliveryAsSuccess(
        deliveryId,
        workerId,
        responseBody,
      );

      if (!markedSuccessful) {
        throw new AppError(500, "Lost ownership of webhook delivery");
      }

      return;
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
