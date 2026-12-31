import { Router } from "express";
import { authenticateApiKey } from "../middlewares/authenticateApiKey.middleware";
import { AuthenticatedMerchant } from "../types";
import { idempotencyKeyMiddleware } from "../middlewares/idempotencyKey.middleware";
import {
  CreateTransactionRequestType,
  createTransactionSchema,
  merchantTransactionIdParamsSchema,
  merchantTransactionsParamsSchema,
} from "../validations/transaction.validation";
import { validationErrorsFormat } from "../validations/merchant.validation";
import { createTransaction } from "../services/transaction.services";
import { validateParams } from "../middlewares/validate.params.middleware";

export const publicTransactionRouters = Router();

publicTransactionRouters.post(
  "/",
  authenticateApiKey,
  idempotencyKeyMiddleware,
  async (req, res, next) => {
    try {
      const { merchantId, environment } = req.merchant as AuthenticatedMerchant;
      const idempotencyKey = req.idempotencyKey;

      const parsedPayload = createTransactionSchema.safeParse(req.body);

      if (!parsedPayload.success) {
        validationErrorsFormat(parsedPayload.error);
      }

      const transactionData =
        parsedPayload.data as CreateTransactionRequestType;

      const { replayed, body } = await createTransaction({
        transactionData,
        idempotencyKey,
        merchantId,
      });

      if (replayed) res.setHeader("Idempotent-Replayed", "true");

      res.status(202).json({
        success: true,
        message: replayed
          ? "Idempotency-Key was already used with a different request body"
          : "transaction submitted",
        data: {
          body,
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

export const merchantTransactionRouters = Router({ mergeParams: true });

merchantTransactionRouters.get(
  "/",
  validateParams(merchantTransactionsParamsSchema),
  async (req, res, next) => {
    try {
    } catch (error) {
      next(error);
    }
  },
);

merchantTransactionRouters.get(
  "/:transactionId",
  validateParams(merchantTransactionIdParamsSchema),
  async (req, res, next) => {
    try {
    } catch (error) {
      next(error);
    }
  },
);
