import { AppError } from "../lib/appError";
import { pool } from "../lib/db";
import { amountToMinorUnit, hashSecret } from "../lib/helper";
import {
  createIdempotencyRecord,
  createTransactionRecord,
  getTransactionByIdempotencyKey,
  updateIdempotencyKeyTnxId,
} from "../respositories/transaction.repository";
import { CreateTransactionRequestType } from "../validations/transaction.validation";

type CreateTransactionType = {
  transactionData: CreateTransactionRequestType;
  idempotencyKey: string;
  merchantId: string;
};

export async function createTransaction({
  transactionData,
  idempotencyKey,
  merchantId,
}: CreateTransactionType) {
  console.log(idempotencyKey);
  const requestHash = hashSecret(JSON.stringify(transactionData));

  const client = await pool.connect();

  try {
    const createIdempotencyDetail = await createIdempotencyRecord(
      idempotencyKey,
      merchantId,
      requestHash,
      client,
    );

    if (!createIdempotencyDetail) {
      const transaction = await getTransactionByIdempotencyKey(
        idempotencyKey,
        merchantId,
        client,
      );
      await client.query("COMMIT");
      return transaction;
    }

    const amount = amountToMinorUnit(transactionData.amount);

    const transaction = await createTransactionRecord(
      merchantId,
      transactionData.externalReference,
      amount,
      transactionData.currency,
      transactionData.customerReference,
      client,
    );

    if (!transaction) {
      throw new AppError(500, "Failed to create transaction record");
    }

    const updateIdempotencyStatus = await updateIdempotencyKeyTnxId(
      transaction.id,
      idempotencyKey,
      merchantId,
      client,
    );

    if (!updateIdempotencyKeyTnxId) {
      throw new AppError(500, "Failed to update idempotency transaction_id");
    }

    // start risk bj

    await client.query("COMMIT");

    return { transactionId: transaction.id };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
