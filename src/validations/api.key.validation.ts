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
