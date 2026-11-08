export type RiskRule = {
  id: string;
  name: string;
  rule_type: string;
  severity: "LOW" | "MEDIUM" | "HIGH";
  score_weight: number;
  configuration: unknown;
};

export type HighAmountConfig = {
  currency: string;
  min_amount_minor: number;
};

export type HighFrequencyConfig = {
  window_minutes: number;
  max_count: number;
};

export type RepeatedFailureConfig = {
  window_minutes: number;
  min_failures: number;
  statuses: string[];
};

type HighAmountRule = {
  name: "HIGH_AMOUNT";
  configuration: HighAmountConfig;
};

type HighFrequencyRule = {
  name: "HIGH_FREQUENCY";
  configuration: HighFrequencyConfig;
};

type RepeatedFailureRule = {
  name: "REPEATED_FAILURES";
  configuration: RepeatedFailureConfig;
};

export type SupportedRiskRule =
  | HighAmountRule
  | HighFrequencyRule
  | RepeatedFailureRule;

export type RuleEvaluationResult = {
  triggered: boolean;
  // scoreContribution: number;
};

export type RiskRuleType =
  | "HIGH_AMOUNT"
  | "HIGH_FREQUENCY"
  | "REPEATED_FAILURES";

export type TransactionContext = {
  id: string;
  merchantId: string;
  amountMinor: number;
  currency: string;
  customerReference: string | null;
};

export interface RiskRuleEvaluator<Tconfig> {
  evaluate(
    transaction: TransactionContext,
    config: Tconfig,
  ): Promise<RuleEvaluationResult>;
}

export type RiskRuleRegistry = {
  HIGH_AMOUNT: RiskRuleEvaluator<HighAmountConfig>;
  HIGH_FREQUENCY: RiskRuleEvaluator<HighFrequencyConfig>;
  REPEATED_FAILURES: RiskRuleEvaluator<RepeatedFailureConfig>;
};
