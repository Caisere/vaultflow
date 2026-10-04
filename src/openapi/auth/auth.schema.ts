import {
  registerSchema,
  verifyEmailSchema,
} from "../../validations/auth.validation";
import { z } from "../../lib/zod";

export const RegisterSchema = registerSchema.openapi("RegisterRequest");
export const VerifyEmailSchema =
  verifyEmailSchema.openapi("VerifyEmailRequest");

export const RegisterRequestResponseData = z
  .object({
    userId: z.string().uuid(),
    userEmail: z.string(),
  })
  .openapi("RegisterRequestResponseData");

export const VerifyEmailRequestResponseData = z
  .object({
    success: z.boolean(),
    message: z.string(),
  })
  .openapi("VerifyEmailRequestResponseData");
