import { Router } from "express";
import { authenticateMiddleware } from "../middlewares/authenticate.middleware";
import {
  createMerchantService,
  getMyMerchants,
} from "../services/merchant.services";
import {
  createMerchantSchema,
  validationErrorsFormat,
} from "../validations/merchant.validation";
import { csrfTokenMiddleware } from "../middlewares/csrf.token.middleware";

export const merchantRouters = Router();

// ================
// create merchant
// ================

merchantRouters.post(
  "/",
  authenticateMiddleware,
  csrfTokenMiddleware,
  async (req, res, next) => {
    try {
      const parsedBody = createMerchantSchema.safeParse(req.body);

      if (!parsedBody.success) {
        validationErrorsFormat(parsedBody.error);
      }

      const userId = req.user!.id;
      const { name, role } = parsedBody.data!;

      const merchant = await createMerchantService(name, role, userId);

      res.status(201).json({
        success: true,
        message: "Merchant account successfully created",
        data: merchant,
      });
    } catch (error) {
      next(error);
    }
  },
);

// =================
// get my merchants
// =================

merchantRouters.get(
  "/me",
  authenticateMiddleware,
  csrfTokenMiddleware,
  async (req, res, next) => {
    try {
      const userId = req.user!.id;
      const merchants = await getMyMerchants(userId);

      res.status(200).json({
        success: true,
        message: "Merchants retrieved successfully",
        data: {
          merchants,
        },
      });
    } catch (error) {
      next(error);
    }
  },
);
