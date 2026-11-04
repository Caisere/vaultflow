import { createTransactionSchema } from "../../validations/transaction.validation";
import { z } from "../../lib/zod";

export const CreateTransactionSchema = createTransactionSchema.openapi(
  "CreateTransactionSchema",
);

export const IdempotencyKeyHeaderSchema = z
  .object({
    "Idempotency-Key": z
      .string()
      .min(1)
      .openapi({ example: "8f7e6d5c-4b3a-21f0-9e8d-7c6b5a493201" }),
  })
  .openapi("IdempotencyKeyHeaderSchema");

export const CreateTransactionSuccessResponse = z.object({
  success: z.boolean().openapi({ example: true }),
  message: z.string().openapi({ example: "transaction submitted" }),
  data: z.object({
    body: z.object({
      transactionId: z.string().openapi({ example: "ht4243-2342-ftgs..." }),
    }),
  }),
});
