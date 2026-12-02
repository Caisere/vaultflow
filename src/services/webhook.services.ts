import { bgJobConstants } from "../constants/background-job-names";
import { decryptSecret, generateWebhookSignature } from "../lib/webhook";
import {
  EnqueueDeliveriesJobDataType,
  webhookDeliveryQueue,
} from "../queues/webhook.deliveries.queue";
import { releaseDeliveryLock } from "../respositories/webhook.deliveries.repository";
import {
  ClaimRecoverableDelivery,
  ExistingDeliveryJob,
  WebhookDeliveryEndpointDetails,
} from "../types";

type SendWebhookResponse = {
  statusCode: number;
  body: string;
  successful: boolean;
};

export async function sendWebhook(
  endpointDetails: WebhookDeliveryEndpointDetails,
): Promise<SendWebhookResponse> {
  const requestBody = JSON.stringify(endpointDetails.payload);
  const decryptedSecret = decryptSecret(endpointDetails.secret);
  const timeStamp = Math.floor(Date.now() / 1000).toString();

  const signature = generateWebhookSignature(
    requestBody,
    decryptedSecret,
    timeStamp,
  );

  const response = await fetch(endpointDetails.endpoint_url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Webhook-Event-Id": endpointDetails.event_id,
      "X-Webhook-Timestamp": timeStamp,
      "X-Webhook-Signature": `sha256=${signature}`,
    },
    body: requestBody,
    signal: AbortSignal.timeout(10_000),
    redirect: "error",
  });

  const responseBody = await response.text();

  return {
    statusCode: response.status,
    body: responseBody,
    successful: response.ok,
  };
}

export async function getExistingDeliveryJob(
  deliveryId: string,
): Promise<ExistingDeliveryJob | null> {
  const jobId = `wobhook-delivery-${deliveryId}`;

  const job = await webhookDeliveryQueue.getJob(jobId);

  if (!job) return null;

  const state = await job.getState();

  return {
    job,
    state,
  };
}

export async function recoverDelivery(
  delivery: ClaimRecoverableDelivery,
  schedulerId: string,
) {
  try {
    const existing = await getExistingDeliveryJob(delivery.id);

    if (existing && ["waiting", "delayed", "active"].includes(existing.state)) {
      return;
    }

    const jobData: EnqueueDeliveriesJobDataType = {
      deliveryId: delivery.id,
    };

    await webhookDeliveryQueue.add(
      bgJobConstants.webhookDelivery.WEBHOOK_DELIVERY_QUEUE_NAME,
      { jobData },
      {
        jobId: `webhook-delevery-${delivery.id}`,
        attempts: 5,
        backoff: {
          type: "exponential",
          delay: 2_000,
        },
        removeOnFail: false,
        removeOnComplete: {
          age: 24 * 60 * 60,
          count: 10000,
        },
      },
    );
  } finally {
    await releaseDeliveryLock(delivery.id, schedulerId);
  }
}
