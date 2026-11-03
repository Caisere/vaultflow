import { Router } from "express";
import { authenticateApiKey } from "../middlewares/authenticateApiKey.middleware";
import { AuthenticatedMerchant } from "../types";

export const publicTransactionRouters = Router();

publicTransactionRouters.post(
  "/",
  authenticateApiKey,
  async (req, res, next) => {
    try {
      const merchantDetails = req.merchant as AuthenticatedMerchant;

      res.status(201).json({
        success: true,
        message: "transaction submitted",
        data: {
          merchantDetails,
        },
      });
    } catch (error) {
      next(error);
    }
  },
);
