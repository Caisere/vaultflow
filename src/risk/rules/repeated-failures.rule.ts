import { RepeatedFailureConfig, RiskRuleEvaluator } from "../risk.types";

export const repeatedFailuresEvaluator: RiskRuleEvaluator<RepeatedFailureConfig> =
  {
    async evaluate(transaction, config) {
      const triggered = transaction.amountMinor > config.window_minutes;

      return {
        triggered,
        scoreContribution: triggered ? 40 : 0,
      };
    },
  };
