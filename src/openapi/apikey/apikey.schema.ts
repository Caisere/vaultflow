import { createApiKeySchema } from "../../validations/api.key.validation";
import { z } from "../../lib/zod";

export const CreateApiKeySchema =
  createApiKeySchema.openapi("createApiKeySchema");

export const ApiKeySuccessResponse = z.object({
  success: z.boolean().openapi({ example: true }),
  message: z.string().openapi({ example: "API_KEY successfully created" }),
  data: z.object({
    id: z.string().openapi({ example: "ht4243-2342-ftgs..." }),
    name: z.string().openapi({ example: "Payments backend" }),
    api_key: z
      .string()
      .openapi({ example: "sk_test_7fjg5739_hfkkdhf8492...." }),
    status: z.string().openapi({ example: "ACTIVE" }),
    environment: z.enum(["TEST", "LIVE"]).openapi({ example: "TEST" }),
  }),
});

// expires_at: z.date().openapi({ example: "2027-12-01T00:00:00.000Z" }),
// key_prefix: z.string().openapi({ example: "openapi-f65g5s9j" }),
