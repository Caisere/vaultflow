import {
  highAmountConfigSchema,
  highFrequencyConfigSchema,
  repeatedFailuresConfigSchema,
} from "../../src/validations/risk.validation";
import { z } from "../lib/zod";

import type { RiskRuleType } from "./risk.types";

export const riskConfigSchemaRegistry = {
  HIGH_AMOUNT: highAmountConfigSchema,
  HIGH_FREQUENCY: highFrequencyConfigSchema,
  REPEATED_FAILURES: repeatedFailuresConfigSchema,
} satisfies Record<RiskRuleType, z.ZodType>;
