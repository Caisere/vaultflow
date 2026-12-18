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

export interface PaymentProcessor {
  processPayment(input: {
    transactionId: string;
    amountMinor: number;
    currency: string;
    idempotencyKey: string;
  }): Promise<PaymentResult>;
}
