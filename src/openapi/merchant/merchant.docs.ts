import {
  AuthenticationErrorSchema,
  json,
  ServerErrorSchema,
  ValidationErrorSchema,
} from "../common";
import { registry } from "../registry";
import {
  MerchantSchema,
  MerchantSuccessResponse,
} from "./merchant.schema";

registry.registerPath({
  method: "post",
  path: "api/v1/merchants",
  operationId: "Create Merchant Account",
  tags: ["Merchants"],
  security: [{ csrf_token: [] }],
  summary: "This endpoint create merchant account and merchant membership",
  description:
    "On success, this endpoint create a merchant and merchant membership account, based on the supplied data",
  request: {
    body: {
      required: true,
      content: json(MerchantSchema),
    },
  },
  responses: {
    201: {
      description: "Successfully created merchant and merchant membership",
      content: json(MerchantSuccessResponse),
    },
    400: {
      description: "Validation failed",
      content: json(ValidationErrorSchema),
    },
    401: {
      description: "Unauthorixed or Invalid csrf token",
      content: json(AuthenticationErrorSchema),
    },
    500: {
      description: "Unable to generate a unique merchant slug",
      content: json(ServerErrorSchema),
    },
  },
});
