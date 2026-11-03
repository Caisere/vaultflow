import { ZodError } from "zod";
import { z } from "../lib/zod";
import { AppError } from "../lib/appError";
import { logger } from "../lib/logger";

export const createMerchantSchema = z.object({
  name: z.string().trim().min(2, "name is required").max(100),
  role: z.string().openapi({ example: "OWNER" }),
});

export const createMerchantInvitationSchema = z.object({
  merchantId: z.string(),
  email: z
    .email("Please enter a valid email address")
    .openapi({ example: "ada@example.com" }),
  role: z.string().openapi({ example: "OWNER" }),
  expiresAt: z.iso.date().openapi({ example: "2027-12-01" }),
});

export const acceptInvitationSchema = z.object({
  token: z.string().min(1, "Invalid Token"),
});

export const merchantParamsSchema = z.object({
  merchantId: z.uuid({ message: "Invalid merchant ID format" }),
});

export type merchantParamsType = z.infer<typeof merchantParamsSchema>;

export const merchantUserIdParamsSchema = z.object({
  merchantId: z.uuid({ message: "Invalid merchant ID format" }),
  userId: z.uuid({ message: "Invalid user ID format" }),
});

export function validationErrorsFormat(error: ZodError): void {
  const fieldError = error.flatten().fieldErrors;
  const errorMessages = Object.entries(fieldError).flat().join(". ");
  logger.error(errorMessages);
  throw new AppError(400, errorMessages);
}

export type CreateMerchantPayloadType = z.infer<typeof createMerchantSchema>;
export type AcceptInvitationPayloadType = z.infer<
  typeof acceptInvitationSchema
>;
export type CreateMerchantInvitationPayloadType = z.infer<
  typeof createMerchantInvitationSchema
>;
export type MerchantParamsPayloadType = z.infer<typeof merchantParamsSchema>;
export type merchantUserIdParamsSchemaPayloadType = z.infer<
  typeof merchantUserIdParamsSchema
>;
