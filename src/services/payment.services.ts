import { randomUUID } from "node:crypto";
import { pool } from "../lib/db";
import {
  getTransactionForUpdate,
  updateTransactionStatus,
} from "../respositories/transaction.repository";
import {
  claimPaymentAttempt,
  createPaymentAttempt,
  getPaymentAttemptCount,
  getProcessingPaymentAttempt,
  updatePaymentAttempt,
} from "../respositories/payment.processor.respository";
import { generatePaymentAttemptIdempotencyKey } from "../lib/helper";
import { ClaimPaymentAttempt, PaymentAttempt } from "../types";
import { logger } from "../lib/logger";
import { env } from "../config/env";
import { createOutboxEvent } from "../respositories/outbox.events.repository";
import {
  PaymentProcessorInterface,
  PaymentResult,
} from "../processors/payment.processor.interface";

const MAX_PAYMENT_ATTEMPT = env.max_payment_attempt;
const PAYMENT_RETRY_DELAY_MS = 30_000;

type StartPaymentInput = {
  transactionId: string;
};

const workerId = `payment-${randomUUID()}`;

export async function startPaymentAttempt(input: StartPaymentInput) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const transaction = await getTransactionForUpdate(
      client,
      input.transactionId,
    );

    if (!transaction) {
      throw new Error(
        `Transaction not found for tnxId: ${input.transactionId}`,
      );
    }

    let paymentAttempt: PaymentAttempt | ClaimPaymentAttempt | null;

    if (transaction.status === "APPROVED") {
      const attemptCount = await getPaymentAttemptCount(
        client,
        input.transactionId,
      );

      if (attemptCount >= MAX_PAYMENT_ATTEMPT) {
        const updatedTransaction = await updateTransactionStatus(
          transaction.id,
          "FAILED",
          client,
        );

        if (!updatedTransaction) {
          throw new Error(
            `Could not mark exhausted transaction payment attempt status to Failed for tnxId: ${transaction.id} and with attemptCount: ${attemptCount}`,
          );
        }

        await createOutboxEvent(
          transaction.merchant_id,
          {
            event: "transaction.failed",
            status: "FAILED",
            transactionId: transaction.id,
            reason: "MAX_PAYMENT_ATTEMPTS_EXCEEDED",
          },
          client,
        );

        await client.query("COMMIT");

        return {
          status: "ATTEMPTS_EXHAUSTED" as const,
        };
      }

      const attemptNumber = attemptCount + 1;
      const idempotencyKey = generatePaymentAttemptIdempotencyKey(
        transaction.id,
        attemptNumber,
      );

      logger.info({ idempotencyKey });

      paymentAttempt = await createPaymentAttempt(
        client,
        transaction.id,
        attemptNumber,
        idempotencyKey,
      );

      if (!paymentAttempt) {
        throw new Error(
          `Failed to create payment attempt details for this transaction with tnxId: ${input.transactionId}`,
        );
      }

      const claimedAttempt = await claimPaymentAttempt(
        client,
        paymentAttempt.id,
        workerId,
      );

      if (!claimedAttempt) {
        throw new Error(
          `Could not claim newly created payment attempt with id: ${paymentAttempt.id}`,
        );
      }

      const updatedTransaction = await updateTransactionStatus(
        transaction.id,
        "PROCESSING",
        client,
      );

      if (!updatedTransaction) {
        throw new Error(
          `Could not update transaction status with id: ${transaction.id}`,
        );
      }

      paymentAttempt = claimedAttempt;
    } else if (transaction.status === "PROCESSING") {
      const existingAttempt = await getProcessingPaymentAttempt(
        client,
        transaction.id,
      );

      if (!existingAttempt) {
        throw new Error(
          `Transaction is processing but has no processing payment attempt for tnxId: ${transaction.id}`,
        );
      }

      //TODO
      paymentAttempt = await claimPaymentAttempt(
        client,
        existingAttempt.id,
        workerId,
      );

      if (!paymentAttempt) {
        await client.query("COMMIT");
        return null;
      }
    } else {
      await client.query("COMMIT");
      return null;
    }

    await client.query("COMMIT");
    return {
      transaction: {
        id: transaction.id,
        merchantId: transaction.merchant_id,
        amountMinor: transaction.amount_minor,
        currency: transaction.currency,
      },
      paymentAttempt,
      workerId,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

function pesistPaymentTransactionDecision(
  claim: {
    transaction: {
      id: string;
      merchantId: string;
      amountMinor: number;
      currency: "NGN" | "USD";
    };
    paymentAttempt: ClaimPaymentAttempt;
    workerId: string;
    status?: undefined;
  },
  result: PaymentResult,
) {
  let transactionStatus:
    | "SUCCESSFUL"
    | "FAILED"
    | "APPROVED"
    | "REQUIRES_REVIEW";

  let eventType:
    | "transaction.successful"
    | "transaction.failed"
    | "transaction.processing.requested"
    | "transaction.requires_review";

  let availableAt: Date | null = null;

  switch (result.status) {
    case "SUCCEEDED":
      ((transactionStatus = "SUCCESSFUL"),
        (eventType = "transaction.successful"));
      break;

    case "RETRYABLE_FAILURE":
      if (claim.paymentAttempt.attempt_number >= MAX_PAYMENT_ATTEMPT) {
        transactionStatus = "FAILED";
        eventType = "transaction.failed";
      } else {
        ((transactionStatus = "APPROVED"),
          (eventType = "transaction.processing.requested"),
          (availableAt = new Date(Date.now() + PAYMENT_RETRY_DELAY_MS)));
      }
      break;

    case "PERMANENT_FAILURE":
      ((transactionStatus = "FAILED"), (eventType = "transaction.failed"));
      break;

    case "UNKNOWN":
      transactionStatus = "REQUIRES_REVIEW";
      eventType = "transaction.requires_review";
      break;
  }

  return { transactionStatus, eventType, availableAt };
}

export async function persistPaymentResult(
  claim: {
    transaction: {
      id: string;
      merchantId: string;
      amountMinor: number;
      currency: "NGN" | "USD";
    };
    paymentAttempt: ClaimPaymentAttempt;
    workerId: string;
    status?: undefined;
  },
  result: PaymentResult,
) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const transaction = await getTransactionForUpdate(
      client,
      claim.transaction.id,
    );

    if (!transaction || transaction.status !== "PROCESSING") {
      throw new Error(
        `Transaction is no longer processing for tnxId: ${claim.transaction.id}`,
      );
    }

    const { transactionStatus, eventType, availableAt } =
      pesistPaymentTransactionDecision(claim, result);

    const updatedAttempt = await updatePaymentAttempt(client, {
      attemptId: claim.paymentAttempt.id,
      workerId: claim.workerId,
      status:
        result.status === "SUCCEEDED"
          ? "SUCCEEDED"
          : result.status === "UNKNOWN"
            ? "UNKNOWN"
            : "FAILED",
      failureReason: result.status === "SUCCEEDED" ? "" : result.reference,
      processorReference: result.status === "SUCCEEDED" ? result.reference : "",
    });

    if (!updatedAttempt) {
      throw new Error("Payment attempts ownership lost");
    }

    const updatedTransaction = await updateTransactionStatus(
      claim.transaction.id,
      transactionStatus,
      client,
    );

    if (!updatedTransaction) {
      throw new Error(
        `Could not update transaction status for trnId: ${claim.paymentAttempt.transaction_id} and payId: ${claim.paymentAttempt.id}`,
      );
    }

    await createOutboxEvent(
      claim.transaction.merchantId,
      {
        event: eventType,
        transactionId: claim.transaction.id,
        status: transactionStatus,
      },
      client,
      availableAt,
    );

    await client.query("COMMIT");

    return {
      transactionStatus,
      eventType,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function processPayment(
  processor: PaymentProcessorInterface,
  transactionId: string,
) {
  const claim = await startPaymentAttempt({ transactionId });

  if (!claim || "status" in claim) {
    return;
  }

  const result = await processor.processPayment({
    transactionId: claim.transaction.id,
    amountMinor: claim.transaction.amountMinor,
    currency: claim.transaction.currency,
    idempotencyKey: claim.paymentAttempt.idempotency_key,
  });

  return persistPaymentResult(claim, result);
}
