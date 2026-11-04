import { AppError } from "../lib/appError";
import { pool } from "../lib/db";
import { amountToMinorUnit, hashSecret } from "../lib/helper";
import { transactionRiskCheckJob } from "../queues/transaction.risk.check.queue";
import {
  completeIdempotencyRecord,
  createIdempotencyRecord,
  createTransactionRecord,
  getIdempotencyRecord,
} from "../respositories/transaction.repository";
import { CreateTransactionRequestType } from "../validations/transaction.validation";

type CreateTransactionType = {
  transactionData: CreateTransactionRequestType;
  idempotencyKey: string;
  merchantId: string;
};

type CreateTransactionResponseType = {
  replayed: boolean;
  body: string;
};

export async function createTransaction({
  transactionData,
  idempotencyKey,
  merchantId,
}: CreateTransactionType): Promise<CreateTransactionResponseType> {
  // console.log(idempotencyKey);
  const requestHash = hashSecret(JSON.stringify(transactionData));

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const record = await createIdempotencyRecord(
      idempotencyKey,
      merchantId,
      requestHash,
      client,
    );

    if (!record) {
      const existing = await getIdempotencyRecord(
        idempotencyKey,
        merchantId,
        client,
      );

      if (!existing) {
        throw new AppError(409, "Request conflict, please retry");
      }

      if (existing.request_hash !== requestHash) {
        throw new AppError(
          422,
          "Idempotency key was already used with a different request",
        );
      }

      await client.query("COMMIT");
      return { replayed: true, body: existing.response_body };
    }

    const transaction = await createTransactionRecord(
      merchantId,
      transactionData.externalReference,
      amountToMinorUnit(transactionData.amount),
      transactionData.currency,
      transactionData.customerReference,
      client,
    );

    const transactionResponse = { transactionId: transaction.id };

    const updateIdempotencyStatus = await completeIdempotencyRecord(
      transactionResponse.transactionId,
      record.id,
      merchantId,
      202,
      transactionResponse,
      client,
    );

    if (!updateIdempotencyStatus) {
      throw new AppError(500, "Failed to update idempotency transaction_id");
    }

    // start risk bj
    // await transactionRiskCheckJob(transaction.id, client);

    await client.query("COMMIT");

    return { replayed: false, body: transactionResponse.transactionId };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
