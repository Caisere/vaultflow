import { z } from "../lib/zod";

export const ErrorSchema = z
  .object({
    code: z.string().openapi({ example: "INVALID_CREDENTIALS" }),
    message: z.string(),
  })
  .openapi("Error");

export const ValidationSchema = ErrorSchema.extend({
  details: z.array(
    z.object({
      field: z.string(),
      message: z.string(),
    }),
  ),
}).openapi("ValidationError");

export const json = (schema: z.ZodType) => ({
  "application/json": { schema },
});
