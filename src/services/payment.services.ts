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
} from "../respositories/payment.processor.respository";
import { generatePaymentAttemptIdempotencyKey } from "../lib/helper";
import { ClaimPaymentAttempt, PaymentAttempt } from "../types";
import { logger } from "../lib/logger";
import { env } from "../config/env";
import { createOutboxEvent } from "../respositories/outbox.events.repository";
import {
  PaymentProcessor,
  PaymentProcessorInterface,
} from "../processors/payment.processor.interface";

const MAX_PAYMENT_ATTEMPT = env.max_payment_attempt;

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

export async function processPayment(
  processor: PaymentProcessorInterface,
  transactionId: string,
) {
  const paymentAttempt = await startPaymentAttempt({ transactionId });

  logger.info(paymentAttempt);

  if (!paymentAttempt || "status" in paymentAttempt) {
    return;
  }

  const result = await processor.processPayment({
    transactionId: paymentAttempt.transaction.id,
    amountMinor: paymentAttempt.transaction.amountMinor,
    currency: paymentAttempt.transaction.currency,
    idempotencyKey: paymentAttempt.paymentAttempt.idempotency_key,
  });
}
