import { apiKeyParamsSchema } from "../../validations/api.key.validation";
import {
  AuthenticationErrorSchema,
  ConflictErrorSchema,
  ForbiddenErrorSchema,
  NotFoundErrorSchema,
  ServerErrorSchema,
  ValidationErrorSchema,
  json,
} from "../common";
import { GetMerchantMembersParams } from "../merchant/merchant.schema";
import { registry } from "../registry";
import {
  ApiKeySuccessResponse,
  CreateApiKeySchema,
  GetApiKetQuerySchema,
  GetApiKeysSuccessResponse,
  GetApiKeySuccessResponse,
  RevokeSuccessResponse,
  UpdateApiKeyMetadataSchema,
} from "./apikey.schema";

registry.registerPath({
  method: "post",
  path: "/api/v1/merchants/{merchantId}/api-keys",
  tags: ["Api-Key"],
  operationId: "createApiKey",
  security: [{ csrf_token: [] }],
  summary:
    "Allow merchant to create api-key (TEST or LIVE KEY) for different operation",
  request: {
    params: GetMerchantMembersParams,
    body: {
      required: true,
      content: json(CreateApiKeySchema),
    },
  },
  responses: {
    201: {
      description: "API_KEY successfully created",
      content: json(ApiKeySuccessResponse),
    },
    400: {
      description: "Validation failed",
      content: json(ValidationErrorSchema),
    },
    401: {
      description: "Unauthorized or Invalid csrf token",
      content: json(AuthenticationErrorSchema),
    },
    403: {
      description:
        "You do not have the permission to create api-key for this merchant.",
      content: json(ForbiddenErrorSchema),
    },
    500: {
      description: "Failed to create API_KEY. Please, try again later",
      content: json(ServerErrorSchema),
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/merchants/{merchantId}/api-keys",
  tags: ["Api-Key"],
  operationId: "getApiKeys",
  summary: "Return the api-keys created by merchant",
  request: {
    params: GetMerchantMembersParams,
    query: GetApiKetQuerySchema,
  },
  responses: {
    200: {
      description: "Merchant API_KEYs retrieved",
      content: json(GetApiKeysSuccessResponse),
    },
    400: {
      description: "Validation failed",
      content: json(ValidationErrorSchema),
    },
    401: {
      description: "Unauthorized or Invalid csrf token",
      content: json(AuthenticationErrorSchema),
    },
    403: {
      description:
        "You do not have the permission to view api-keys of this merchant.",
      content: json(ForbiddenErrorSchema),
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/merchants/{merchantId}/api-keys/{apiKeyId}",
  tags: ["Api-Key"],
  operationId: "getApiKey",
  summary: "Return the details for the selected api-key",
  request: {
    params: apiKeyParamsSchema,
  },
  responses: {
    200: {
      description: "Api key details successfully retrieved",
      content: json(GetApiKeySuccessResponse),
    },
    400: {
      description: "Validation failed",
      content: json(ValidationErrorSchema),
    },
    401: {
      description: "Unauthorized or Invalid csrf token",
      content: json(AuthenticationErrorSchema),
    },
    403: {
      description:
        "You do not have the permission to view api-keys of this merchant.",
      content: json(ForbiddenErrorSchema),
    },
    404: {
      description: "Api-Key not found. Might have been deleted",
      content: json(NotFoundErrorSchema),
    },
  },
});

registry.registerPath({
  method: "patch",
  path: "/api/v1/merchants/{merchantId}/api-keys/{apiKeyId}/revoke",
  tags: ["Api-Key"],
  security: [{ csrf_token: [] }],
  operationId: "revokeApiKey",
  summary:
    "Update the status of an api-key to revoked and recorded who initiated the revocation",
  request: {
    params: apiKeyParamsSchema,
  },
  responses: {
    200: {
      description:
        "Api key successfully revoked or API key was already revoked",
      content: json(RevokeSuccessResponse),
    },
    400: {
      description: "Validation failed",
      content: json(ValidationErrorSchema),
    },
    401: {
      description: "Unauthorized or Invalid csrf token",
      content: json(AuthenticationErrorSchema),
    },
    403: {
      description:
        "You do not have the permission to view api-keys of this merchant.",
      content: json(ForbiddenErrorSchema),
    },
    404: {
      description: "Api-Key not found",
      content: json(NotFoundErrorSchema),
    },
    500: {
      description: "Api-key could not be revoked",
      content: json(ServerErrorSchema),
    },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/v1/merchants/{merchantId}/api-keys/{apiKeyId}/rotate",
  tags: ["Api-Key"],
  operationId: "rotateApiKey",
  summary: "Rotate an active API Key",
  security: [{ csrf_token: [] }],
  description:
    "Invalidates an existing active API Key and provisions a fresh replacement key. To prevent sudden production service crashes, the old key remains usable in a transient grace window (configured via `graceHours`) before dying.",
  request: {
    params: apiKeyParamsSchema,
  },
  responses: {
    201: {
      description: "API_KEY successfully created",
      content: json(ApiKeySuccessResponse),
    },
    400: {
      description: "Validation failed",
      content: json(ValidationErrorSchema),
    },
    401: {
      description: "Unauthorized or Invalid csrf token",
      content: json(AuthenticationErrorSchema),
    },
    403: {
      description:
        "You do not have the permission to rotate this api_key for this merchant.",
      content: json(ForbiddenErrorSchema),
    },
    404: {
      description: "Api_keys not found for rotation",
      content: json(NotFoundErrorSchema),
    },
    409: {
      description: "Only active API keys can be rotated",
      content: json(ConflictErrorSchema),
    },
    500: {
      description: "Failed to create API_KEY. Please, try again later",
      content: json(ServerErrorSchema),
    },
  },
});

registry.registerPath({
  method: "patch",
  path: "/api/v1/merchants/{merchantId}/api-keys/{apiKeyId}",
  tags: ["Api-Key"],
  security: [{ csrf_token: [] }],
  operationId: "updateApiKeyMetadata",
  summary: "Update the metadata of an api-key",
  request: {
    params: apiKeyParamsSchema,
    body: {
      required: true,
      content: json(UpdateApiKeyMetadataSchema),
    },
  },
  responses: {
    200: {
      description: "Api_key details (Metadata) successfully updated",
      content: json(ApiKeySuccessResponse),
    },
    400: {
      description: "Validation failed",
      content: json(ValidationErrorSchema),
    },
    401: {
      description: "Unauthorized or Invalid csrf token",
      content: json(AuthenticationErrorSchema),
    },
    403: {
      description:
        "You do not have the permission to update the metadata of this api_key for this merchant.",
      content: json(ForbiddenErrorSchema),
    },
    404: {
      description: "Api_Key not found",
      content: json(NotFoundErrorSchema),
    },
    409: {
      description: "Only active API keys can be updated",
      content: json(ConflictErrorSchema),
    },
    500: {
      description: "Failed to update Api_key metadata",
      content: json(ServerErrorSchema),
    },
  },
});
