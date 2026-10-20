import {
  AuthenticationErrorSchema,
  ForbiddenErrorSchema,
  json,
  NotFoundErrorSchema,
  ServerErrorSchema,
  SuccessResponse,
  ValidationErrorSchema,
} from "../common";
import { registry } from "../registry";
import {
  AcceptInvitationSchema,
  CreateMerchantMembershipRequest,
  GetMerchantMembersParams,
  GetMerchantMembersSuccessResponse,
  GetMerchantsSuccessResponse,
  MerchantSchema,
  MerchantSuccessResponse,
  RemoveMerchantMembersParams,
} from "./merchant.schema";

// ================
// create merchant
// ================
registry.registerPath({
  method: "post",
  path: "api/v1/merchants",
  operationId: "Create Merchant Account",
  tags: ["Merchants"],
  security: [{ csrf_token: [] }],
  summary: "This endpoint create merchant account and merchant membership",
  description:
    "On success, this endpoint create a merchant and merchant membership account, based on the supplied data",
  request: {
    body: {
      required: true,
      content: json(MerchantSchema),
    },
  },
  responses: {
    201: {
      description: "Successfully created merchant and merchant membership",
      content: json(MerchantSuccessResponse),
    },
    400: {
      description: "Validation failed",
      content: json(ValidationErrorSchema),
    },
    401: {
      description: "Unauthorixed or Invalid csrf token",
      content: json(AuthenticationErrorSchema),
    },
    500: {
      description: "Unable to generate a unique merchant slug",
      content: json(ServerErrorSchema),
    },
  },
});

// =================
// get my merchants
// =================
registry.registerPath({
  method: "get",
  path: "api/v1/merchants/me",
  operationId: "Get my Merchants",
  tags: ["Merchants"],
  security: [{ csrf_token: [] }],
  summary: "This endpoint get the merchants the authenticated user belongs to.",
  description: "On success, returns an array of merchants",
  request: {},
  responses: {
    200: {
      description: "Merchants retrieved successfully",
      content: json(GetMerchantsSuccessResponse),
    },
    401: {
      description: "Unauthorized",
      content: json(AuthenticationErrorSchema),
    },
    404: {
      description: "Merchants not found",
      content: json(NotFoundErrorSchema),
    },
  },
});

// ===========================
// invite user to merchant WS
// ===========================
registry.registerPath({
  method: "post",
  path: "api/v1/merchants/membership-invitation",
  operationId: "Invite User to Merchant Workspace",
  tags: ["Merchants"],
  security: [{ csrf_token: [] }],
  summary:
    "This endpoint allow merchants to invite user into their organization",
  description:
    "On success, send invitation url to the user email to accept the invitation into the merchant organization and perform action based on the role been assigneg to user my the merchant organization OWNER or ADMIN",
  request: {
    body: { required: true, content: json(CreateMerchantMembershipRequest) },
  },
  responses: {
    201: {
      description: "Membership invitation successfully sent to user email",
      content: json(SuccessResponse),
    },
    400: {
      description: "Validation failed",
      content: json(ValidationErrorSchema),
    },
    401: {
      description: "Unauthorized or Invalid csrf token",
      content: json(AuthenticationErrorSchema),
    },
    403: {
      description: "You are not authorized to invite members to this merchant",
      content: json(ForbiddenErrorSchema),
    },
    500: {
      description: "failed to create invitation record",
      content: json(ServerErrorSchema),
    },
  },
});

// ===========================
// accept merchant invitation
// ===========================
registry.registerPath({
  method: "post",
  path: "/api/v1/merchants/invitations/accept",
  tags: ["Merchants"],
  operationId: "acceptInvitation",
  security: [{ csrf_token: [] }],
  summary: "Allow user to accept merchant invitation and create membership",
  request: {
    body: {
      required: true,
      content: json(AcceptInvitationSchema),
    },
  },
  responses: {
    200: {
      description: "Invitation Accepted. You can proceed to dashboard",
      content: json(SuccessResponse),
    },
    400: {
      description: "Invalid Token",
      content: json(ValidationErrorSchema),
    },
    401: {
      description: "Unauthorized",
      content: json(AuthenticationErrorSchema),
    },
    404: {
      description: "Invitation not found",
      content: json(NotFoundErrorSchema),
    },
    409: {
      description: "You're already a member of this merchant",
      // content:
    },
  },
});

// =====================
// get merchant members
// =====================
registry.registerPath({
  method: "get",
  path: "/api/v1/merchants/{merchantId}/members",
  tags: ["Merchants"],
  operationId: "getMerchantMembers",
  summary: "Get members belonging to a specific merchant",
  request: {
    params: GetMerchantMembersParams,
  },
  responses: {
    200: {
      description: "Merchant members retrieved successfully",
      content: json(GetMerchantMembersSuccessResponse),
    },
    400: {
      description: "Invalid Merchant ID Format",
      content: json(ValidationErrorSchema),
    },
    401: {
      description: "Unauthorized",
      content: json(AuthenticationErrorSchema),
    },
    403: {
      description: "You are not authorized to invite members to this merchant",
      content: json(ForbiddenErrorSchema),
    },
    404: {
      description: "Merchants not found",
      content: json(NotFoundErrorSchema),
    },
  },
});

// =======================
// remove merchant member
// =======================
registry.registerPath({
  method: "delete",
  path: "/api/v1/merchants/{merchantId}/members/{userId}",
  tags: ["Merchants"],
  operationId: "removeMerchantMember",
  summary: "Remove member from the specify merchant environment",
  request: {
    params: RemoveMerchantMembersParams,
  },
  responses: {
    200: {
      description: "User removed successfully",
      content: json(SuccessResponse),
    },
    400: {
      description: "Invalid Merchant ID Format",
      content: json(ValidationErrorSchema),
    },
    401: {
      description: "Unauthorized",
      content: json(AuthenticationErrorSchema),
    },
    403: {
      description:
        "You are not authorized to remove members from this merchant. Please, contact your organization owner to help perform this action",
      content: json(ForbiddenErrorSchema),
    },
    404: {
      description: "The specified user is not a member of this merchant",
      content: json(NotFoundErrorSchema),
    },
  },
});
