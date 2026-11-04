import {
  AuthenticationErrorSchema,
  ConflictErrorSchema,
  ForbiddenErrorSchema,
  InvalidInputErrorSchema,
  ServerErrorSchema,
  ValidationErrorSchema,
  json,
} from "../common";
import { registry } from "../registry";
import {
  CreateTransactionSchema,
  CreateTransactionSuccessResponse,
  IdempotencyKeyHeaderSchema,
} from "./transaction.schema";

registry.registerPath({
  method: "post",
  path: "/api/v1/transactions",
  tags: ["Transactions"],
  operationId: "createTransaction",
  security: [{ BearerAuth: [] }],
  summary: "Submit a payment transaction",
  description:
    "Authenticated with a merchant API key. Requires Idempotency-Key. On success the transaction is accepted (202) and processed asynchronously. Replaying the same key and body returns the original result and sets Idempotent-Replayed: true, in the response header",
  request: {
    headers: IdempotencyKeyHeaderSchema,
    body: {
      required: true,
      content: json(CreateTransactionSchema),
    },
  },
  responses: {
    202: {
      description: "Transaction accepted",
      headers: {
        "Idempotent-Replayed": {
          description:
            "Present and set to true when this Idempotency-Key was already completed with the same request body",
          schema: { type: "string", example: "true" },
        },
      },
      content: json(CreateTransactionSuccessResponse),
    },
    400: {
      description: "Missing Idempotency-Key or invalid request body",
      content: json(ValidationErrorSchema),
    },
    401: {
      description: "Missing, invalid, inactive, or expired API key",
      content: json(AuthenticationErrorSchema),
    },
    403: {
      description: "Merchant account is not active",
      content: json(ForbiddenErrorSchema),
    },
    409: {
      description: "Idempotency conflict; retry the request",
      content: json(ConflictErrorSchema),
    },
    422: {
      description:
        "Idempotency-Key was already used with a different request body",
      content: json(InvalidInputErrorSchema),
    },
    500: {
      description: "Failed to persist the transaction or idempotency record",
      content: json(ServerErrorSchema),
    },
  },
});
