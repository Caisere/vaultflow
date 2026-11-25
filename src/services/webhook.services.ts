import { decryptSecret, generateWebhookSignature } from "../lib/webhook";
import { WebhookDeliveryEndpointDetails } from "../types";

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
  });

  const responseBody = await response.text();

  return {
    statusCode: response.status,
    body: responseBody,
    successful: response.ok,
  };
}
