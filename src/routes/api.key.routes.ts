import { Router } from "express";
import { csrfTokenMiddleware } from "../middlewares/csrf.token.middleware";
import {
  merchantParamsSchema,
  validationErrorsFormat,
} from "../validations/merchant.validation";
import { validateParams } from "../middlewares/validate.params.middleware";
import {
  createApiKeySchema,
  getApiKeysQuerySchema,
} from "../validations/api.key.validation";
import { createApiKey, getApiKeys } from "../services/api.key.services";

export const apiKeyRouters = Router({ mergeParams: true });

apiKeyRouters.post(
  "/",
  validateParams(merchantParamsSchema),
  csrfTokenMiddleware,
  async (req, res, next) => {
    try {
      const userId = req.user!.id;
      const { merchantId } = req.params as { merchantId: string };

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

apiKeyRouters.get(
  "/",
  validateParams(merchantParamsSchema),
  async (req, res, next) => {
    try {
      const userId = req.user!.id;
      const { merchantId } = req.params as { merchantId: string };

      const parsedQuery = getApiKeysQuerySchema.safeParse(req.query);

      if (!parsedQuery.success) {
        validationErrorsFormat(parsedQuery.error);
      }

      const query = parsedQuery.data!;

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
