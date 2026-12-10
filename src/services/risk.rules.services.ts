import { AppError } from "../lib/appError";
import { pool } from "../lib/db";
import {
  generateRiskAssessmentResults,
  riskDecisionEventType,
  riskDecisionStatus,
} from "../lib/helper";
import {
  createRiskAssessment,
  createRiskAssessmentResult,
} from "../respositories/risk.rules.repository";
import {
  createOutboxEvent,
  updateTransaction,
  updateTransactionProcessingAttempt,
} from "../respositories/transaction.repository";
import {
  EvaluateTransactionRiskResult,
  FinalizeRiskDecisionInput,
} from "../types";

export async function saveRiskAssessment(
  transactionId: string,
  riskResults: EvaluateTransactionRiskResult[],
) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const { riskScore, riskLevel, riskDecision, evaluatedRules } =
      generateRiskAssessmentResults(riskResults);

    const assessmentId = await createRiskAssessment(
      transactionId,
      riskScore,
      riskLevel,
      riskDecision,
      evaluatedRules,
      client,
    );

    if (!assessmentId) {
      throw new AppError(500, "Failed to create risk assessment");
    }

    for (const riskResult of riskResults) {
      await createRiskAssessmentResult(assessmentId, riskResult, client);
    }

    await client.query("COMMIT");

    return {
      assessmentId,
      riskDecision,
      riskScore,
      riskLevel,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function handleRiskDecision(input: FinalizeRiskDecisionInput) {
  const { transactionId, processingAttemptId, decision } = input;

  if (decision === "APPROVE") {
    const { status } = riskDecisionStatus(decision);
    const { eventType } = riskDecisionEventType(decision);

    const client = await pool.connect();

    try {
      const transactionResult = await updateTransaction(
        status,
        transactionId,
        client,
      );

      await updateTransactionProcessingAttempt(
        transactionId,
        processingAttemptId,
        status,
        client,
      );

      const payload: {
        event: string;
        transactionId: string;
        status: "REQUIRES_REVIEW" | "REJECTED" | "APPROVED";
      } = {
        event: eventType,
        transactionId,
        status,
      };

      await createOutboxEvent(transactionResult.merchant_id, payload, client);

      await client.query("COMMIT");

      return {
        shouldContinue: true,
        status,
      };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  if (decision !== "REVIEW" && decision !== "REJECT") {
    throw new AppError(400, `Unsupported risk decision: ${decision} `);
  }

  // const status = decision === "REVIEW" ? "REQUIRES_REVIEW" : "REJECTED";
  const { status } = riskDecisionStatus(decision);

  const { eventType } = riskDecisionEventType(decision);

  const client = await pool.connect();

  try {
    const transactionResult = await updateTransaction(
      status,
      transactionId,
      client,
    );

    await updateTransactionProcessingAttempt(
      transactionId,
      processingAttemptId,
      status,
      client,
    );

    const payload: {
      event: string;
      transactionId: string;
      status: "REQUIRES_REVIEW" | "REJECTED" | "APPROVED";
    } = {
      event: eventType,
      transactionId,
      status,
    };

    await createOutboxEvent(transactionResult.merchant_id, payload, client);

    await client.query("COMMIT");

    return {
      shouldContinue: false,
      status,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}