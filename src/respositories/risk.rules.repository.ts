import z from "zod";
import { pool } from "../lib/db";
import { RiskRule } from "../risk/risk.types";
import { EvaluateTransactionRiskResult } from "../types";
import { PoolClient } from "pg";
import { logger } from "../lib/logger";

export async function highFrequencyDb(
  merchantId: string,
  customerReference: string,
  window_minutes: number,
  transactionId: string,
  max_count: number,
): Promise<{ triggered: boolean }> {
  const result = await pool.query<{ transaction_count: number }>(
    `
      SELECT COUNT(*)::int AS transaction_count
      FROM transactions
      WHERE merchant_id = $1
        AND customer_reference = $2
        AND created_at >= CURRENT_TIMESTAMP - make_interval(mins => $3::int)
        AND id <> $4
    `,
    [merchantId, customerReference, window_minutes, transactionId],
  );

  const transactionCount = result.rows[0].transaction_count;

  return { triggered: transactionCount > max_count };
}

export async function repeatedFailureDb(
  merchantId: string,
  customerReference: string,
  window_minutes: number,
  transactionId: string,
  min_failures: number,
): Promise<{ triggered: boolean }> {
  const result = await pool.query<{ transaction_count: number }>(
    `
      SELECT COUNT(*)::int AS failure_count
      FROM transactions
      WHERE merchant_id = $1
        AND customer_reference = $2
        AND status = 'FAILED'
        AND created_at = CURRENT_TIMESTAMP - make_interval(mins => $3::int)
        AND id <> $4
    `,
    [merchantId, customerReference, window_minutes, transactionId],
  );

  const failedTransactionCount = result.rows[0].transaction_count;

  return {
    triggered: failedTransactionCount > min_failures,
  };
}

export async function getActiveRiskRules(): Promise<RiskRule[]> {
  const result = await pool.query<RiskRule>(
    `
      SELECT 
        id, 
        name, 
        rule_type, 
        configuration, 
        severity, 
        is_active, 
        score_weight,
        created_at
      FROM risk_rules
      ORDER BY created_at DESC
    `,
  );

  return result.rows;
}

export async function createRiskAssessment(
  transactionId: string,
  riskScore: number,
  riskLevel: string,
  riskDecision: string,
  evaluatedRules: string,
  client: PoolClient,
): Promise<string | null> {
  const result = await client.query<{ id: string }>(
    `
        INSERT INTO risk_assessments (
          transaction_id,
          risk_score,
          risk_level,
          decision,
          rules_evaluated
        )
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id
      `,
    [transactionId, riskScore, riskLevel, riskDecision, evaluatedRules],
  );

  return result.rows[0].id ?? null;
}

export async function createRiskAssessmentResult(
  assessmentId: string,
  riskResult: EvaluateTransactionRiskResult,
  client: PoolClient,
): Promise<void> {
  await client.query(
    `
      INSERT INTO risk_assessment_rule_results (
        assessment_id,
        risk_rule_id,
        rule_type,
        triggered,
        score_contribution,
        severity,
        rule_name
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
    `,
    [
      assessmentId,
      riskResult.ruleId,
      riskResult.ruleType,
      riskResult.triggered,
      riskResult.scoreContribution,
      riskResult.severity,
      riskResult.ruleName
    ],
  );
}
