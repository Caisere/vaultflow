import { AppError } from "../lib/appError";
import { pool } from "../lib/db";
import { amountToMinorUnit, hashSecret } from "../lib/helper";
import { transactionRiskCheckJob } from "../queues/transaction.risk.check.queue";
import { getActiveRiskRules } from "../respositories/risk.rules.repository";
import {
  completeIdempotencyRecord,
  createIdempotencyRecord,
  createTransactionProcessingAttempts,
  createTransactionRecord,
  fetchMerchantTransactionById,
  fetchMerchantTransactions,
  getIdempotencyRecord,
  getTransactionDetails,
  getTransactionProcessingAttempts,
  getTransactionStatus,
  updateTransactionStatus,
} from "../respositories/transaction.repository";
import { dispatchRule } from "../risk/dispatcher";
import { TransactionContext } from "../risk/risk.types";
import { EvaluateTransactionRiskResult } from "../types";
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
    await transactionRiskCheckJob(transaction.id);

    await client.query("COMMIT");

    return { replayed: false, body: transactionResponse.transactionId };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function claimTransaction(
  transactionId: string,
  workerId: string,
) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const transaction = await getTransactionStatus(transactionId, client);

    if (!transaction) {
      await client.query("ROLLBACK");
      return null;
    }

    if (transaction.status !== "PENDING") {
      await client.query("ROLLBACK");
      return null;
    }

    await updateTransactionStatus(transactionId, "PROCESSING", client);

    const nextAttempt = await getTransactionProcessingAttempts(
      transactionId,
      client,
    );

    const processingAttemptId = await createTransactionProcessingAttempts(
      transactionId,
      workerId,
      nextAttempt,
      client,
    );

    await client.query("COMMIT");

    return {
      transactionId,
      processingAttemptId,
      nextAttempt,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function evaluateTransaction(
  transactionId: string,
): Promise<EvaluateTransactionRiskResult[]> {
  const processingTransactionDetails =
    await getTransactionDetails(transactionId);

  if (!processingTransactionDetails) {
    throw new AppError(404, "Transaction not found");
  }

  const transaction: TransactionContext = {
    id: processingTransactionDetails.id,
    merchantId: processingTransactionDetails.merchant_id,
    amountMinor: Number(processingTransactionDetails.amount_minor),
    currency: processingTransactionDetails.currency,
    customerReference: processingTransactionDetails.customer_reference,
  };

  const rules = await getActiveRiskRules();

  const results = [];

  for (const rule of rules) {
    const evaluation = await dispatchRule(rule, transaction);

    results.push({
      ruleName: rule.name,
      ruleId: rule.id,
      ruleType: rule.rule_type,
      triggered: evaluation.triggered,
      severity: rule.severity,
      scoreContribution: evaluation.triggered ? rule.score_weight : 0,
    });
  }

  return results;
}

export async function getMerchantTransactions(merchantId: string) {
  const transactions = await fetchMerchantTransactions(merchantId);
}

export async function getMerchantTransactionById(
  merchantId: string,
  transactionId: string,
) {
  const transaction = await fetchMerchantTransactionById(
    merchantId,
    transactionId,
  );
}
