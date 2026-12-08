import { env } from "../config/env";
import { decryptSecret, generateWebhookSignature } from "../lib/webhook";
import {
  addWebhookDeliveryJob,
  webhookDeliveryQueue,
} from "../queues/webhook.deliveries.queue";
import {
  getDeliveryStatus,
  incrementRecoveryAttempt,
  markRecoveryExhausted,
  releaseDeliveryLock,
} from "../respositories/webhook.deliveries.repository";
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
  const jobId = `webhook-delivery-${deliveryId}`;

  const job = await webhookDeliveryQueue.getJob(jobId);

  if (!job) return null;

  const state = await job.getState();

  return {
    job,
    state,
  };
}

async function canReenqueueDelivery(deliveryId: string): Promise<boolean> {
  const deliveryData = await getDeliveryStatus(deliveryId);

  if (!deliveryData) {
    return false;
  }

  if (
    deliveryData.status === "DELIVERED" ||
    deliveryData.status === "FAILED" ||
    deliveryData.status === "REQUIRE_ATTENTION"
  ) {
    return false;
  }

  if (
    deliveryData.status === "PROCESSING" &&
    deliveryData.locked_at &&
    deliveryData.locked_at > new Date(Date.now() - 60_000)
  ) {
    return false;
  }

  return true;
}


async function tryClaimRecoveryAttempt(
  deliveryId: string,
  schedulerId: string,
): Promise<boolean> {
  const incremented = await incrementRecoveryAttempt(
    deliveryId,
    schedulerId,
    env.max_recovery_attempts,
  );

  if (!incremented) {
    await markRecoveryExhausted(
      deliveryId,
      schedulerId,
      "Maximum recovery attempts exhausted",
    );
    return false;
  }

  return true;
}

export async function recoverDelivery(
  delivery: ClaimRecoverableDelivery,
  schedulerId: string,
): Promise<void> {
  try {
    const existing = await getExistingDeliveryJob(delivery.id);

    if (!existing) {
      if (!(await canReenqueueDelivery(delivery.id))) {
        return;
      }

      // Check & increment recovery_attempts right before enqueueing a missing job
      if (!(await tryClaimRecoveryAttempt(delivery.id, schedulerId))) {
        return;
      }

      await addWebhookDeliveryJob(delivery.id);
      return;
    }

    switch (existing.state) {
      case "waiting":
      case "delayed":
      case "active":
      case "prioritized":
      case "waiting-children":
        return;

      case "failed":
        if (!(await canReenqueueDelivery(delivery.id))) {
          await existing.job.remove();
          return;
        }

        if (!(await tryClaimRecoveryAttempt(delivery.id, schedulerId))) {
          await existing.job.remove();
          return;
        }

        await existing.job.retry("failed", {
          resetAttemptsMade: true,
        });

        return;

      case "completed":
      case "unknown":
      default:
        if (!(await canReenqueueDelivery(delivery.id))) {
          return;
        }
        
        if (!(await tryClaimRecoveryAttempt(delivery.id, schedulerId))) {
          await existing.job.remove();
          return;
        }

        await existing.job.remove();

        await addWebhookDeliveryJob(delivery.id);
        
        return;
    }
  } finally {
    await releaseDeliveryLock(delivery.id, schedulerId);
  }
}
