import { Router } from "express";
import { csrfTokenMiddleware } from "../middlewares/csrf.token.middleware";
import {
  merchantParamsSchema,
  merchantParamsType,
  validationErrorsFormat,
} from "../validations/merchant.validation";
import { validateParams } from "../middlewares/validate.params.middleware";
import {
  apiKeyParamsSchema,
  createApiKeySchema,
  getApiKeysQuerySchema,
  GetApiKeyDetailsParamsType,
  updateApiKeyMetadataSchema,
  UpdateApiKeyMetadataType,
  GetApiKeysQueryType,
} from "../validations/api.key.validation";
import {
  createApiKey,
  getApiKey,
  getApiKeys,
  revokeApiKey,
  rotateApiKey,
  updateApiKeyMetadata,
} from "../services/api.key.services";
import { authenticateMiddleware } from "../middlewares/authenticate.middleware";

export const apiKeyRouters = Router({ mergeParams: true });

// ==================
// create api key
// ==================
apiKeyRouters.post(
  "/",
  validateParams(merchantParamsSchema),
  csrfTokenMiddleware,
  async (req, res, next) => {
    try {
      const userId = req.user!.id;
      const { merchantId } = req.params as merchantParamsType;

      const parsedBody = createApiKeySchema.safeParse(req.body);

      if (!parsedBody.success) {
        validationErrorsFormat(parsedBody.error);
      }

      const { name, environment, expiresAt } = parsedBody.data!;

      const apiKeyDetails = await createApiKey(
        name,
        environment,
        expiresAt,
        userId,
        merchantId,
      );

      res.setHeader("Cache-Control", "no-store");
      res.status(201).json({
        success: true,
        message: "API_KEY successfully created",
        data: {
          apiKeyDetails,
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

// ===============
// get api-keys
// ===============

apiKeyRouters.get(
  "/",
  validateParams(merchantParamsSchema),
  async (req, res, next) => {
    try {
      const userId = req.user!.id;
      const { merchantId } = req.params as merchantParamsType;

      const parsedQuery = getApiKeysQuerySchema.safeParse(req.query);

      if (!parsedQuery.success) {
        validationErrorsFormat(parsedQuery.error);
      }

      const query = parsedQuery.data as GetApiKeysQueryType;

      const { apiKeys, total } = await getApiKeys(userId, merchantId, query);

      res.status(200).json({
        success: true,
        message: "Merchant API_KEYS retrieved",
        data: {
          apiKeys,
          total,
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

// =============
// get api key
// =============

apiKeyRouters.get(
  "/:apiKeyId",
  validateParams(apiKeyParamsSchema),
  async (req, res, next) => {
    try {
      const userId = req.user!.id;
      const { merchantId, apiKeyId } = req.params as GetApiKeyDetailsParamsType;

      const apiKeyDetails = await getApiKey(userId, merchantId, apiKeyId);

      res.status(200).json({
        success: true,
        message: "Api key details successfully retrieved",
        data: {
          apiKeyDetails,
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

apiKeyRouters.patch(
  "/:apiKeyId",
  authenticateMiddleware,
  csrfTokenMiddleware,
  validateParams(apiKeyParamsSchema),
  async (req, res, next) => {
    try {
      const userId = req.user!.id;
      const { merchantId, apiKeyId } = req.params as GetApiKeyDetailsParamsType;

      const parsedBody = updateApiKeyMetadataSchema.safeParse(req.body);

      if (!parsedBody.success) {
        validationErrorsFormat(parsedBody.error);
      }

      const { name, expiresAt } = parsedBody.data as UpdateApiKeyMetadataType;

      const updatedApiKey = await updateApiKeyMetadata(
        userId,
        merchantId,
        apiKeyId,
        name,
        expiresAt,
      );

      res.status(201).json({
        success: true,
        message: "Api key details (Metadata) successfully updated",
        data: {
          updatedApiKey,
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

// ===============
// revoke api-key
// ===============
apiKeyRouters.patch(
  "/:apiKeyId/revoke",
  authenticateMiddleware,
  csrfTokenMiddleware,
  validateParams(apiKeyParamsSchema),
  async (req, res, next) => {
    try {
      const userId = req.user!.id;
      const { merchantId, apiKeyId } = req.params as GetApiKeyDetailsParamsType;

      const revokedKey = await revokeApiKey(userId, merchantId, apiKeyId);

      res.status(200).json({
        success: true,
        message: revokedKey.alreadyRevoked
          ? "API key was already revoked"
          : "Api key successfully revoked",
        data: {
          id: revokedKey.id,
          status: revokedKey.status,
          revoked_at: revokedKey.revoked_at,
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

// ===============
// rotate api-key
// ===============

apiKeyRouters.post(
  "/:apiKeyId/rotate",
  authenticateMiddleware,
  csrfTokenMiddleware,
  validateParams(apiKeyParamsSchema),
  async (req, res, next) => {
    try {
      const userId = req.user!.id;
      const { merchantId, apiKeyId } = req.params as GetApiKeyDetailsParamsType;

      const rotatedApiKey = await rotateApiKey(userId, merchantId, apiKeyId);

      res.setHeader("Cache-Control", "no-store");
      res.status(201).json({
        success: true,
        message:
          "API key rotated. Store the new key now; it won't be shown again.",
        data: {
          rotatedApiKey,
        },
      });
    } catch (error) {
      next(error);
    }
  },
);
