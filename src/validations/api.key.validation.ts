import { z } from "../lib/zod";

export const apiKeyEnvEnum = z.enum(["TEST", "LIVE"]);

export const createApiKeySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "name is required")
    .max(100, "name cannot be more than 100 characters")
    .openapi({ example: "Payments backend" }),
  environment: z
    .string()
    .trim()
    .toUpperCase()
    .pipe(apiKeyEnvEnum)
    .openapi({ example: "TEST" }),
  expiresAt: z.iso
    .datetime()
    .optional()
    .refine((value) => value === undefined || new Date(value) > new Date(), {
      message: "expiresAt must be in the future",
    })
    .openapi({ example: "2027-12-01T00:00:00.000Z" }),
});

export const getApiKeysQuerySchema = z.object({
  name: z
    .string()
    .trim()
    .max(100)
    .optional()
    .openapi({ example: "Payments backend" }),
  status: z
    .enum(["ACTIVE", "INACTIVE"])
    .optional()
    .openapi({ example: "ACTIVE" }),
  environment: z.enum(["TEST", "LIVE"]).optional().openapi({ example: "LIVE" }),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(100)
    .default(20)
    .openapi({ example: "10" }),
  page: z.coerce.number().int().min(0).default(0).openapi({ example: "1" }),
});
