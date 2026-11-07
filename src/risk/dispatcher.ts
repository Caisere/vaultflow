import { riskRuleRegistry } from "./risk.registry";
import {
  RiskRuleType,
  RiskRule,
  TransactionContext,
  RuleEvaluationResult,
} from "./risk.types";

import { riskConfigSchemaRegistry } from "./risk.schemas.registry";
import {
  highAmountConfigSchema,
  highFrequencyConfigSchema,
  repeatedFailuresConfigSchema,
} from "../validations/risk.validation";
import { highAmountEvaluator } from "./rules/high-amount.rule";
import { highFrequencyEvaluator } from "./rules/high-frequency.rule";
import { repeatedFailuresEvaluator } from "./rules/repeated-failures.rule";

export async function dispatchRule(
  rule: RiskRule,
  transaction: TransactionContext,
): Promise<RuleEvaluationResult> {
  const ruleType = rule.rule_type;

  if (!Object.hasOwn(riskRuleRegistry, ruleType)) {
    throw new Error(`Unsupported risk rule: ${ruleType}`);
  }

  if (!Object.hasOwn(riskConfigSchemaRegistry, ruleType)) {
    throw new Error(`Missing configuration schema: ${ruleType}`);
  }

  switch (rule.rule_type) {
    case "HIGH_AMOUNT": {
      const parsed = highAmountConfigSchema.safeParse(rule.configuration);

      if (!parsed.success) {
        throw new Error("Invalid HIGH_AMOUNT configuration");
      }

      return highAmountEvaluator.evaluate(transaction, parsed.data);
    }

    case "HIGH_FREQUENCY": {
      const parsed = highFrequencyConfigSchema.safeParse(rule.configuration);

      if (!parsed.success) {
        throw new Error("Invalid HIGH_FREQUENCY configuration");
      }

      return highFrequencyEvaluator.evaluate(transaction, parsed.data);
    }

    case "REPEATED_FAILURES": {
      const parsed = repeatedFailuresConfigSchema.safeParse(rule.configuration);

      if (!parsed.success) {
        throw new Error("Invalid REPEATED_FAILURES configuration");
      }

      return repeatedFailuresEvaluator.evaluate(transaction, parsed.data);
    }

    default:
      throw new Error(`Unsupported rule type: ${rule.rule_type}`);
  }

  // We'll complete the typed evaluator lookup here.
  throw new Error("Dispatcher implementation incomplete");
}

export function getEvaluator(ruleType: string) {
  if (!(ruleType in riskRuleRegistry)) {
    throw new Error(`Unsupported risk rule type: ${ruleType}`);
  }

  return riskRuleRegistry[ruleType as RiskRuleType];
}
