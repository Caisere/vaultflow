import type { RiskRuleRegistry } from "./risk.types";

import { highAmountEvaluator } from "./rules/high-amount.rule";
import { highFrequencyEvaluator } from "./rules/high-frequency.rule";
import { repeatedFailuresEvaluator } from "./rules/repeated-failures.rule";

export const riskRuleRegistry: RiskRuleRegistry = {
  HIGH_AMOUNT: highAmountEvaluator,
  HIGH_FREQUENCY: highFrequencyEvaluator,
  REPEATED_FAILURES: repeatedFailuresEvaluator,
}
