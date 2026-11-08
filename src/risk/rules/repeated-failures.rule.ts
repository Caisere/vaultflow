import { repeatedFailureDb } from "../../respositories/risk.rules.repository";
import { RepeatedFailureConfig, RiskRuleEvaluator } from "../risk.types";

export const repeatedFailuresEvaluator: RiskRuleEvaluator<RepeatedFailureConfig> =
  {
    async evaluate(transaction, config): Promise<{ triggered: boolean }> {
      if (!transaction.customerReference) {
        throw new Error(
          "Cannot evaluate REPEATED_FAILURES without a customer reference",
        );
      }

      const { triggered } = await repeatedFailureDb(
        transaction.merchantId,
        transaction.customerReference,
        config.window_minutes,
        transaction.id,
        config.min_failures,
      );

      return {
        triggered,
        // scoreContribution: triggered ? 40 : 0,
      };
    },
  };
