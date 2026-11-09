import { AppError } from "../lib/appError";
import { pool } from "../lib/db";
import { generateRiskAssessmentResults } from "../lib/helper";
import {
  createRiskAssessment,
  createRiskAssessmentResult,
} from "../respositories/risk.rules.repository";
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
    // logger.info({ transactionId, processingAttemptId, decision });
    return { shouldContinue: true };
  }

  if (decision !== "REVIEW" && decision !== "REJECT") {
    throw new AppError(400, `Unsupported risk decision: ${decision} `);
  }

  const status = decision === "REVIEW" ? "REQUIRES_REVIEW" : "REJECTED";

  const eventType =
    decision === "REVIEW"
      ? "transaction.requires_review"
      : "transaction.rejected";

  // const client = await pool.connect();
}
