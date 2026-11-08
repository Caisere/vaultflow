import { HighAmountConfig, RiskRuleEvaluator } from "../risk.types";

export const highAmountEvaluator: RiskRuleEvaluator<HighAmountConfig> = {
  async evaluate(transaction, config): Promise<{ triggered: boolean }> {
    const triggered = transaction.amountMinor > config.min_amount_minor;

    return {
      triggered,
    };
  },
};
