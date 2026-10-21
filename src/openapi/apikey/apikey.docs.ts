import {
  AuthenticationErrorSchema,
  ForbiddenErrorSchema,
  ServerErrorSchema,
  ValidationErrorSchema,
  json,
} from "../common";
import { GetMerchantMembersParams } from "../merchant/merchant.schema";
import { registry } from "../registry";
import { ApiKeySuccessResponse, CreateApiKeySchema } from "./apikey.schema";

registry.registerPath({
  method: "post",
  path: "/api/v1/merchants/{merchantId}/api-key",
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
