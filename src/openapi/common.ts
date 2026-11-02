import { z } from "../lib/zod";

export const SuccessResponse = z
  .object({
    sucess: z.boolean(),
    message: z.string(),
  })
  .openapi("SuccessResponse");

export const NotFoundErrorSchema = z
  .object({
    code: z.string().openapi({ example: "NOT_FOUND" }),
    message: z.string(),
  })
  .openapi("NotFoundErrorSchema");

export const InvalidInputErrorSchema = z
  .object({
    code: z.string().openapi({ example: "INVALID_INPUT" }),
    message: z.string(),
  })
  .openapi("InvalidInputErrorSchema");

export const ValidationErrorSchema = InvalidInputErrorSchema.extend({
  details: z.array(
    z.object({
      field: z.string(),
      message: z.string(),
    }),
  ),
}).openapi("ValidationErrorSchema");

export const AuthenticationErrorSchema = z
  .object({
    code: z.enum([
      "INVALID CSRF TOKEN",
      "NO REFRESH TOKEN PROVIDED",
      "REFRESH TOKEN RE-USE DETECTED",
      "REFRESH TOKEN EXPIRED",
      "WRONG EMAIL OR PASSWORD",
      "UNAUTHORIZED",
    ]),
    message: z.string(),
  })
  .openapi("AuthenticationErrorSchema");

export const ForbiddenErrorSchema = z
  .object({
    code: z.enum(["INSUFFICIENT_PERMISSION", "FORBIDDEN"]),
    message: z.string(),
  })
  .openapi("ForbiddenErrorSchema");

export const ConflictErrorSchema = z
  .object({
    code: z.enum(["CONFLICT", "DUPLICATE_DATA", "UNIQUE_CONSTRAINTS"]),
    message: z.string(),
  })
  .openapi("ConflictErrorSchema");

export const RateLimitErrorSchema = z
  .object({
    code: z.enum(["TOO_MANY-ATTEMPTS"]),
    message: z.string(),
  })
  .openapi("RateLimitErrorSchema");

export const ServerErrorSchema = z
  .object({
    code: z.string().openapi({ example: "SERVER_ERROR" }),
    message: z.string(),
  })
  .openapi("ServerErrorSchema");

export const json = (schema: z.ZodType) => ({
  "application/json": { schema },
});
