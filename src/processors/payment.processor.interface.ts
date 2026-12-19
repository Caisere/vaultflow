export type PaymentResult =
  | {
      status: "SUCCEEDED";
      reference: string;
    }
  | {
      status: "RETRYABLE_FAILURE";
      reference: string;
    }
  | {
      status: "PERMANENT_FAILURE";
      reference: string;
    }
  | {
      status: "UNKNOWN";
      reference: string;
    };

export interface PaymentProcessorInterface {
  processPayment(input: {
    transactionId: string;
    amountMinor: number;
    currency: string;
    idempotencyKey: string;
  }): Promise<PaymentResult>;
}

export class PaymentProcessor implements PaymentProcessorInterface {
  async processPayment(input: {
    transactionId: string;
    amountMinor: number;
    currency: string;
    idempotencyKey: string;
  }) {
    return {
      status: "SUCCEEDED",
      reference: "Payment successfully processed ",
    } satisfies PaymentResult;
  }
}
