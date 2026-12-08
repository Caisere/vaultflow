import { Queue } from "bullmq";
import { bgJobConstants } from "../constants/background-job-names";
import { bullmqConnection } from "../lib/bullmq-connection";
import { Delivery } from "../types";
import {
  confirmDeliveryJobQueued,
  updateDeliveryQueueAttempt,
  updateDeliveryQueueError,
} from "../respositories/outbox.events.repository";
import { AppError } from "../lib/appError";

export const webhookDeliveryQueue = new Queue(
  bgJobConstants.webhookDelivery.WEBHOOK_DELIVERY_QUEUE_NAME,
  {
    connection: bullmqConnection,
  },
);

export type EnqueueDeliveriesJobDataType = {
  deliveryId: string;
};

export async function addWebhookDeliveryJob(deliveryId: string): Promise<void> {
  const jobData: EnqueueDeliveriesJobDataType = {
    deliveryId,
  };

  await webhookDeliveryQueue.add(
    bgJobConstants.webhookDelivery.WEHBOOK_DELIVERY_JOB_NAME,
    jobData,
    {
      jobId: `webhook-delivery-${deliveryId}`,
      attempts: 5,
      backoff: {
        type: "exponential",
        delay: 2000,
      },
      removeOnFail: false,
      removeOnComplete: {
        age: 24 * 60 * 60,
        count: 10000,
      },
    },
  );
}

export async function enqueueDeliveries(
  deliveries: Delivery[],
  workerId: string,
) {
  for (const delivery of deliveries) {
    const attemptResult = await updateDeliveryQueueAttempt(
      delivery.id,
      workerId,
    );

    if (attemptResult === 0) {
      continue;
    }

    try {
      await addWebhookDeliveryJob(delivery.id);
    } catch (error) {
      const message =
        error instanceof AppError ? error.message : "Unknown queue error";

      //record the error
      await updateDeliveryQueueError(message, delivery.id, workerId);

      throw error;
    }

    // redis accepted the job, update the queued_at field
    await confirmDeliveryJobQueued(delivery.id, workerId);
  }
}
