import { Router } from "express";
import { csrfTokenMiddleware } from "../middlewares/csrf.token.middleware";
import {
  merchantParamsSchema,
  validationErrorsFormat,
} from "../validations/merchant.validation";
import { validateParams } from "../middlewares/validate.params.middleware";
import { createApiKeySchema } from "../validations/api.key.validation";
import { createApiKey } from "../services/api.key.services";
import { logger } from "../lib/logger";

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

      logger.info(apiKeyDetails);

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
