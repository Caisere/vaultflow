import { Router } from "express";
import { authenticateMiddleware } from "../middlewares/authenticate.middleware";
import {
  acceptInvitation,
  createMerchantService,
  getMerchantMembers,
  getMyMerchants,
  membershipInvitation,
} from "../services/merchant.services";
import {
  acceptInvitationSchema,
  createMerchantInvitationSchema,
  createMerchantSchema,
  merchantParamsSchema,
  validationErrorsFormat,
} from "../validations/merchant.validation";
import { csrfTokenMiddleware } from "../middlewares/csrf.token.middleware";

export const merchantRouters = Router();

// ================
// create merchant
// ================

merchantRouters.use(authenticateMiddleware);

merchantRouters.post("/", csrfTokenMiddleware, async (req, res, next) => {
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

merchantRouters.post(
  "/invitations/accept",
  csrfTokenMiddleware,
  async (req, res, next) => {
    try {
      const { email: userEmail, id: userId } = req.user!;

      const parsedToken = acceptInvitationSchema.safeParse(req.body.token);

      if (!parsedToken.success) {
        validationErrorsFormat(parsedToken.error);
      }

      const token = parsedToken.data?.token!;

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

merchantRouters.get("/:merchantId/members", async (req, res, next) => {
  try {
    const parsedParams = merchantParamsSchema.safeParse(req.params);

    if (!parsedParams.success) {
      validationErrorsFormat(parsedParams.error);
    }

    const { merchantId } = parsedParams.data as { merchantId: string };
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
});
