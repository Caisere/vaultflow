import { tr } from "zod/locales";
import { highFrequencyDb } from "../../respositories/risk.rules.repository";
import { HighFrequencyConfig, RiskRuleEvaluator } from "../risk.types";

export const highFrequencyEvaluator: RiskRuleEvaluator<HighFrequencyConfig> = {
  async evaluate(transaction, config): Promise<{ triggered: boolean }> {
    if (!transaction.customerReference) {
      throw new Error(
        "Cannot evaluate HIGH_FREQUENCY without a customer reference",
      );
    }

    const { triggered } = await highFrequencyDb(
      transaction.merchantId,
      transaction.customerReference,
      config.window_minutes,
      transaction.id,
      config.max_count,
    );

    return {
      triggered,
      // scoreContribution: triggered ? 40 : 0,
    };
  },
};
