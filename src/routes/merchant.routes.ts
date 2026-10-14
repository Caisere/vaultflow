import { Router } from "express";
import { authenticateMiddleware } from "../middlewares/authenticate.middleware";
import {
  createMerchantService,
  getMyMerchants,
  membershipInvitation,
} from "../services/merchant.services";
import {
  createMerchantInvitationSchema,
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

// ===============================
// merchant membership invitation
// ===============================

merchantRouters.post(
  "/membership-invitation",
  authenticateMiddleware,
  csrfTokenMiddleware,
  async (req, res, next) => {
    try {
      const parsedBody = createMerchantInvitationSchema.safeParse(req.body);

      if (!parsedBody.success) {
        validationErrorsFormat(parsedBody.error);
      }

      const { merchantId, email, role, expiresAt } = parsedBody.data!;
      const userId = req.user!.id;

      await membershipInvitation(merchantId, email, role, expiresAt, userId);

      res.status(201).json({
        success: true,
        message: `Membership invitation successfully sent to ${email}.`,
      });
    } catch (error) {
      next(error);
    }
  },
);
