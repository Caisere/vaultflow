import { logger } from "../lib/logger";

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

export class StimulatePaymentProcessor implements PaymentProcessorInterface {
  async processPayment(input: {
    transactionId: string;
    amountMinor: number;
    currency: string;
    idempotencyKey: string;
  }): Promise<PaymentResult> {
    //TODO: plan to implement like real payment system that manages the payment and keep track of the payment life-cycle using the payment data supplied, and check for duplicate payment processing using the IdempotencyKey provided
    const { transactionId, amountMinor, currency, idempotencyKey } = input;

    logger.info({ input });

    await new Promise((resolve) => setTimeout(() => resolve, 1500));

    const transactionIdLastChar = transactionId.at(-1);

    if (!transactionIdLastChar) {
      return {
        status: "PERMANENT_FAILURE",
        reference: "INVALID TRANSACTION_ID",
      };
    }

    const numbericValue = Number.parseInt(transactionIdLastChar, 16);

    if (numbericValue % 2 === 0) {
      return {
        status: "SUCCEEDED",
        reference: JSON.stringify(input),
      };
    }

    if (numbericValue % 2 === 1) {
      return {
        status: "RETRYABLE_FAILURE",
        reference: "STIMULATED_TEMPORARY_PROCESSOR_FAILURE",
      };
    }

    if (numbericValue % 2 === 2) {
      return {
        status: "PERMANENT_FAILURE",
        reference: "STIMULATED_PAYMENT_DECLINED",
      };
    }

    return {
      status: "UNKNOWN",
      reference: "STIMULATED_UNCONFIRMED_PROCESSOR_OUTCOME",
    };
  }
}
