import { z } from "../lib/zod";

const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters long")
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
  .regex(/[0-9]/, "Password must contain at least one number")
  .regex(
    /[^A-Za-z0-9]/,
    "Password must contain at least one special character",
  );

const registerSchema = z.object({
  name: z.string().openapi({ example: "Omoshola E" }),
  email: z
    .email("Please enter a valid email address")
    .openapi({ example: "ada@example.com" }),
  password: passwordSchema.openapi({ example: "Password$1" }),
});

export const verifyEmailSchema = z.object({
  userId: z.string().openapi({ example: "dfe232-2dede7-9......" }),
  otpCode: z.string().openapi({ example: "222222" }),
});

const loginSchema = z.object({
  email: registerSchema.shape.email,
  password: z
    .string()
    .min(1, "Password is required")
    .openapi({ example: "Password@124" }),
});
export { registerSchema, loginSchema };

export type RegisterPayloadType = z.infer<typeof registerSchema>;
export type VerifyEmailType = z.infer<typeof verifyEmailSchema>;
export type LoginPayloadType = z.infer<typeof loginSchema>;
