import { z } from "../lib/zod";

export const highAmountConfigSchema = z
  .object({
    currency: z.enum(["NGN", "USD"]),
    min_amount_minor: z.number().int().positive(),
  })
  .strict();

export const highFrequencyConfigSchema = z
  .object({
    max_count: z.number().int().positive(),
    window_minutes: z.number().int().positive(),
  })
  .strict();

export const repeatedFailuresConfigSchema = z
  .object({
    min_failures: z.number().int().positive(),
    window_minutes: z.number().int().positive(),
    statuses: z.array(z.string()),
  })
  .strict();

export type HighAmountConfig = z.infer<typeof highAmountConfigSchema>;

export type HighFrequencyConfig = z.infer<typeof highFrequencyConfigSchema>;

export type RepeatedFailuresConfig = z.infer<
  typeof repeatedFailuresConfigSchema
>;
