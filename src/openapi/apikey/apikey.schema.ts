import {
  createApiKeySchema,
  getApiKeysQuerySchema,
  updateApiKeyMetadataSchema,
} from "../../validations/api.key.validation";
import { z } from "../../lib/zod";

// =======================
// Responses Schema
// =======================

export const CreateApiKeySchema =
  createApiKeySchema.openapi("createApiKeySchema");
export const GetApiKetQuerySchema = getApiKeysQuerySchema.openapi(
  "GetApiKetQuerySchema",
);

export const UpdateApiKeyMetadataSchema = updateApiKeyMetadataSchema.openapi(
  "UpdateApiKeyMetadataSchema",
);

const ApiKeysResponseSchema = z.object({
  id: z.string().openapi({ example: "ht4243-2342-ftgs..." }),
  name: z.string().openapi({ example: "Payments backend" }),
  key_prefix: z.string().openapi({ example: "sk_test_7fjg...." }),
  status: z.string().openapi({ example: "ACTIVE" }),
  environment: z.enum(["TEST", "LIVE"]).openapi({ example: "TEST" }),
  total: z.number().openapi({ example: 10 }),
  hours_left: z.number().openapi({ example: 24 }),
});

const ApiKeyResponseSchema = z.object({
  id: z.string().openapi({ example: "ht4243-2342-ftgs..." }),
  name: z.string().openapi({ example: "Payments backend" }),
  key_prefix: z.string().openapi({ example: "sk_test_7fjg...." }),
  status: z.string().openapi({ example: "ACTIVE" }),
  created_by: z.string().openapi({ example: "Omoshola E" }),
  environment: z.enum(["TEST", "LIVE"]).openapi({ example: "TEST" }),
  hours_left: z.number().openapi({ example: 24 }),
  expires_at: z.iso
    .datetime()
    .nullable()
    .openapi({ example: "2026-12-01T23:12:23:00" }),
  revoked_at: z.iso
    .datetime()
    .nullable()
    .openapi({ example: "2026-12-01T23:12:23:00" }),
  last_used_at: z.iso
    .datetime()
    .nullable()
    .openapi({ example: "2026-12-01T23:12:23:00" }),
  created_at: z.iso
    .datetime()
    .nullable()
    .openapi({ example: "2026-12-01T23:12:23:00" }),
  updated_at: z.iso
    .datetime()
    .nullable()
    .openapi({ example: "2026-12-01T23:12:23:00" }),
});

const RevokeResponseSchema = z.object({
  id: z.string().openapi({ example: "ht4243-2342-ftgs..." }),
  status: z.string().openapi({ example: "ACTIVE" }),
  revoked_at: z.iso
    .datetime()
    .nullable()
    .openapi({ example: "2026-12-01T23:12:23:00" }),
});

// =======================
// responses format
// =======================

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

export const GetApiKeysSuccessResponse = z.object({
  success: z.boolean().openapi({ example: true }),
  message: z.string().openapi({ example: "API_KEY successfully created" }),
  data: z.object({
    apiKeys: z.array(ApiKeysResponseSchema),
  }),
});

export const GetApiKeySuccessResponse = z.object({
  success: z.boolean().openapi({ example: true }),
  message: z
    .string()
    .openapi({ example: "Api key details successfully retrieved" }),
  data: z.object({ apiKeyDetails: ApiKeyResponseSchema }),
});

export const RevokeSuccessResponse = z.object({
  success: z.boolean().openapi({ example: true }),
  message: z.string().openapi({
    example: "API key was already revoked or Api key successfully revoked",
  }),
  data: z.object({
    RevokeResponseSchema,
  }),
});
