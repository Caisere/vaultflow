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

      const attemptNumber = attemptCount + 1;
      const idempotencyKey = generatePaymentAttemptIdempotencyKey(
        transaction.id,
        attemptNumber,
      );

      logger.info({idempotencyKey})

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
