import {
  loginSchema,
  registerSchema,
  verifyEmailSchema,
} from "../../validations/auth.validation";
import { z } from "../../lib/zod";

export const RegisterSchema = registerSchema.openapi("RegisterRequest");
export const VerifyEmailSchema =
  verifyEmailSchema.openapi("VerifyEmailRequest");
export const ResendVerificationSchema = z.object({
  userId: z.string().openapi({ example: "dfe232-2dede7-9......" }),
});
export const LoginSchema = loginSchema.openapi("LoginRequest");

export const RegisterRequestResponseData = z
  .object({
    userId: z.string().uuid(),
    userEmail: z.string(),
  })
  .openapi("RegisterRequestResponseData");

export const LoginRequestResponseData = z
  .object({
    success: z.boolean(),
    message: z.string(),
  })
  .openapi("LoginRequestResponseData");

export const VerifyEmailRequestResponseData = z
  .object({
    success: z.boolean(),
    message: z.string(),
  })
  .openapi("VerifyEmailRequestResponseData");

export const ResendVerificationRequestResponseData = z
  .object({
    success: z.boolean(),
    message: z.string(),
  })
  .openapi("ResendVerificationRequestResponseData");

export const CurrentLoggedInUser = z
  .object({
    success: z.boolean(),
    message: z.string(),
    data: z.object({
      id: z.string().openapi({ example: "de4244-4ujds-bhgr...." }),
      name: z.string().openapi({ example: "Omoshola E" }),
      email: z.string().openapi({ example: "test@vaultflow.com" }),
      status: z.string().openapi({ example: "ACTIVE" }),
    }),
  })
  .openapi("CurrentLoggedInUser");
