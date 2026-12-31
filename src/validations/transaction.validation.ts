import { z } from "../lib/zod";

const CurrencyEnum = z.enum(["NGN", "USD"]);

export const createTransactionSchema = z.object({
  externalReference: z.string().openapi({ example: "ht4243-2342-ftgs..." }),
  amount: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/)
    .openapi({ example: "1500.04" }),
  currency: CurrencyEnum.openapi({ example: "NGN" }),
  customerReference: z.string().openapi({ example: "dgts4243-2342-ftgs..." }),
});

export const merchantTransactionIdParamsSchema = z.object({
  merchantId: z.uuid({ message: "Invalid merchant ID format" }),
  transactionId: z.uuid({ message: "Invalid transaction ID format" }),
});

export const merchantTransactionsParamsSchema = z.object({
  merchantId: z.uuid({ message: "Invalid merchant ID format" }),
});

export type CreateTransactionRequestType = z.infer<
  typeof createTransactionSchema
>;

export type MerchantTransactionIdParamsType = z.infer<
  typeof merchantTransactionIdParamsSchema
>;

export type MerchantTransactionsParamsType = z.infer<
  typeof merchantTransactionsParamsSchema
>;
