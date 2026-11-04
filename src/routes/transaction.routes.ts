import { Router } from "express";
import { authenticateApiKey } from "../middlewares/authenticateApiKey.middleware";
import { AuthenticatedMerchant } from "../types";
import { idempotencyKeyMiddleware } from "../middlewares/idempotencyKey.middleware";
import {
  CreateTransactionRequestType,
  createTransactionSchema,
} from "../validations/transaction.validation";
import { validationErrorsFormat } from "../validations/merchant.validation";
import { createTransaction } from "../services/transaction.services";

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

      const transaction = await createTransaction({
        transactionData,
        idempotencyKey,
        merchantId,
      });

      res.status(202).json({
        success: true,
        message: "transaction submitted",
        data: {
          transaction,
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

export const merchantTransactionRouters = Router({ mergeParams: true });

merchantTransactionRouters.get("/", async (req, res, next) => {
  try {
  } catch (error) {
    next(error);
  }
});
merchantTransactionRouters.get("/:transactionId", async (req, res, next) => {
  try {
  } catch (error) {
    next(error);
  }
});
