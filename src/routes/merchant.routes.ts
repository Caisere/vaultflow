import { Router } from "express";
import { authenticateMiddleware } from "../middlewares/authenticate.middleware";
import {
  acceptInvitation,
  createMerchantService,
  getMerchantMembers,
  getMyMerchants,
  membershipInvitation,
  removeMerchantMember,
} from "../services/merchant.services";
import {
  AcceptInvitationPayloadType,
  acceptInvitationSchema,
  CreateMerchantInvitationPayloadType,
  createMerchantInvitationSchema,
  CreateMerchantPayloadType,
  createMerchantSchema,
  MerchantParamsPayloadType,
  merchantParamsSchema,
  merchantUserIdParamsSchema,
  merchantUserIdParamsSchemaPayloadType,
  validationErrorsFormat,
} from "../validations/merchant.validation";
import { csrfTokenMiddleware } from "../middlewares/csrf.token.middleware";
import { validateParams } from "../middlewares/validate.params.middleware";
import { apiKeyRouters } from "./api.key.routes";
import { merchantTransactionRouters } from "./transaction.routes";

export const merchantRouters = Router();

// ================
// create merchant
// ================

merchantRouters.use(authenticateMiddleware);
merchantRouters.use("/:merchantId/api-keys", apiKeyRouters);

// merchant-transaction route
merchantRouters.use("/:merchantId/transactions", merchantTransactionRouters);

merchantRouters.post("/", csrfTokenMiddleware, async (req, res, next) => {
  try {
    const parsedBody = createMerchantSchema.safeParse(req.body);

    if (!parsedBody.success) {
      validationErrorsFormat(parsedBody.error);
    }

    const userId = req.user!.id;
    const { name, role } = parsedBody.data as CreateMerchantPayloadType;

    const merchant = await createMerchantService(name, role, userId);

    res.status(201).json({
      success: true,
      message: "Merchant account successfully created",
      data: merchant,
    });
  } catch (error) {
    next(error);
  }
});

// =================
// get my merchants
// =================

merchantRouters.get(
  "/me",
  // csrfTokenMiddleware,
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
  csrfTokenMiddleware,
  async (req, res, next) => {
    try {
      const parsedBody = createMerchantInvitationSchema.safeParse(req.body);

      if (!parsedBody.success) {
        validationErrorsFormat(parsedBody.error);
      }

      const { merchantId, email, role, expiresAt } =
        parsedBody.data as CreateMerchantInvitationPayloadType;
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

merchantRouters.post(
  "/invitations/accept",
  csrfTokenMiddleware,
  async (req, res, next) => {
    try {
      const { email: userEmail, id: userId } = req.user!;

      const parsedToken = acceptInvitationSchema.safeParse(req.body);

      if (!parsedToken.success) {
        validationErrorsFormat(parsedToken.error);
      }

      const { token } = parsedToken.data as AcceptInvitationPayloadType;

      await acceptInvitation(userEmail, userId, token);

      res.status(201).json({
        success: true,
        message: "Invitation Accepted. You can proceed to dashboard",
      });
    } catch (error) {
      next(error);
    }
  },
);

// ======================
// Get merchants members
// ======================

merchantRouters.get(
  "/:merchantId/members",
  validateParams(merchantParamsSchema),
  async (req, res, next) => {
    try {
      const { merchantId } = req.params as MerchantParamsPayloadType;
      const userId = req.user!.id;

      const members = await getMerchantMembers(merchantId, userId);

      res.status(200).json({
        success: true,
        message: "Merchant members retrieved successfully",
        data: {
          members,
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

// ======================================
// Remove user from Merchant environment
// ======================================
merchantRouters.delete(
  "/:merchantId/members/:userId",
  csrfTokenMiddleware,
  validateParams(merchantUserIdParamsSchema),
  async (req, res, next) => {
    try {
      const { merchantId, userId } =
        req.params as merchantUserIdParamsSchemaPayloadType;
      const authUserId = req.user!.id;

      await removeMerchantMember(authUserId, merchantId, userId);

      res.status(200).json({
        success: true,
        message: "User removed successfully",
      });
    } catch (error) {
      next(error);
    }
  },
);
