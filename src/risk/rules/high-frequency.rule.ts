import { HighFrequencyConfig, RiskRuleEvaluator } from "../risk.types";

export const highFrequencyEvaluator: RiskRuleEvaluator<HighFrequencyConfig> = {
  async evaluate(transaction, config) {
    const triggered = transaction.amountMinor > config.max_count;
    
    return {
      triggered,
      scoreContribution: triggered ? 40 : 0,
    };
  },
};
