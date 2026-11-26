import {
  AuthenticationErrorSchema,
  ForbiddenErrorSchema,
  InvalidInputErrorSchema,
  json,
  NotFoundErrorSchema,
  RateLimitErrorSchema,
  ServerErrorSchema,
  SuccessResponse,
  ValidationErrorSchema,
} from "../common";
import { registry } from "../registry";
import {
  CurrentLoggedInUser,
  LoginRequestResponseData,
  LoginSchema,
  RegisterRequestResponseData,
  RegisterSchema,
  ResendVerificationRequestResponseData,
  ResendVerificationSchema,
  VerifyEmailRequestResponseData,
  VerifyEmailSchema,
} from "./auth.schema";

// ==============
// register path
// ==============
registry.registerPath({
  method: "post",
  path: "/api/v1/auth/register",
  operationId: "register",
  tags: ["Auth"],
  summary: "Register prospective user",
  description:
    "On success, user is created and a verification code is sent to the user email, which is for user email verification. User can not proceed to login or access the app functionalities until email verification is done, using the code sent. Verification code expires in 10minutes and user can require for a new code after the 10mins expiration exceeded",
  request: {
    body: {
      required: true,
      content: json(RegisterSchema),
    },
  },
  responses: {
    200: {
      description:
        "Account created! We've sent a verification code to your email. Enter it below to get started.",
      content: json(RegisterRequestResponseData),
    },
    400: {
      description: "Validation failed",
      content: json(ValidationErrorSchema),
    },
    500: {
      description: "Server Error",
      content: json(ServerErrorSchema),
    },
  },
});

// ==================
// verify-email path
// ==================
registry.registerPath({
  method: "post",
  path: "/api/v1/auth/verify-email",
  operationId: "Verify Email",
  tags: ["Auth"],
  summary: "Verify newly register user email",
  description:
    "On success, the email address on the newly register user get verified, and can proceed to application login and access main functionalities of the app",
  request: {
    body: {
      required: true,
      content: json(VerifyEmailSchema),
    },
  },
  responses: {
    200: {
      description:
        "User Email get verified and email_verified_at is updated to the timestamp of when it was verified",
      content: json(VerifyEmailRequestResponseData),
    },
    400: {
      description: "Verification code expired",
      content: json(InvalidInputErrorSchema),
    },
    404: {
      description: "email verification failed - user not found",
      content: json(NotFoundErrorSchema),
    },
    429: {
      description: "Too many verification attempts",
      content: json(RateLimitErrorSchema),
    },
    500: {
      description: "Server Error",
      content: json(ServerErrorSchema),
    },
  },
});

// =================
// resend-code path
// =================
registry.registerPath({
  method: "post",
  path: "/api/v1/auth/resend-code",
  tags: ["Auth"],
  operationId: "resend-verification code",
  summary: "Get new verification when verification code expired",
  description:
    "When verification code expires, this endpoint give user ability to request for new verification and the old verification code status changes status",
  request: {
    body: {
      required: true,
      content: json(ResendVerificationSchema),
    },
  },
  responses: {
    200: {
      description:
        "OTP code resend successfully, please check your email for new code",
      content: json(ResendVerificationRequestResponseData),
    },
    // 400: {
    //   description: "Verification code expired",
    //   content: json(InvalidInputErrorSchema),
    // },
    404: {
      description: "resend-code failed - user not found",
      content: json(NotFoundErrorSchema),
    },
    500: {
      description: "Server Error: failed to create verification code",
      content: json(ServerErrorSchema),
    },
  },
});

// ===========
// login path
// ===========
registry.registerPath({
  method: "post",
  path: "/api/v1/auth/login",
  operationId: "login",
  tags: ["Auth"],
  summary: "Log in and start session",
  description:
    "On success, sets the access_token, refresh_token and csrf_token cookies",
  request: {
    body: {
      required: true,
      content: json(LoginSchema),
    },
  },
  responses: {
    200: {
      description: "Logged In. Session cookies are set",
      headers: {
        "Set-Cookie": {
          description: "Session cookies",
          schema: {
            type: "string",
          },
        },
      },
      content: json(LoginRequestResponseData),
    },
    400: {
      description: "Validation failed",
      content: json(ValidationErrorSchema),
    },
    401: {
      description: "Wrong email and password",
      content: json(AuthenticationErrorSchema),
    },
    403: {
      description: "Email not verified or account suspended/inactive",
      content: json(ForbiddenErrorSchema),
    },
    500: {
      description: "Unable to create user session",
      content: json(ServerErrorSchema),
    },
  },
});

// =============
// refresh path
// =============
registry.registerPath({
  method: "post",
  path: "/api/v1/auth/refresh",
  operationId: "refresh-session",
  tags: ["Auth"],
  security: [{ csrf_token: [] }],
  summary: "Background refresh of user session",
  description: "On success, it refreshes and set new user session",
  request: {},
  responses: {
    201: {
      description: "Token refresh successfully",
      headers: {
        "Set-Cookie": {
          description: "Session cookies",
          schema: {
            type: "string",
          },
        },
      },
      content: json(LoginRequestResponseData),
    },
    401: {
      description: "Refresh operation failed",
      content: json(AuthenticationErrorSchema),
    },
    404: {
      description: "Refresh session not found",
      content: json(NotFoundErrorSchema),
    },
    500: {
      description: "Failed to refresh session",
      content: json(ServerErrorSchema),
    },
  },
});

// ======================
// get current user path
// ======================
registry.registerPath({
  method: "get",
  path: "/api/v1/auth/me",
  operationId: "Current logged-in user",
  tags: ["Auth"],
  summary: "Retrieve the current logged-in user details",
  description:
    "On success, this endpoint returns the currently logged-in user information.",
  request: {},
  responses: {
    200: {
      description: "User data successfully retrieved",
      content: json(CurrentLoggedInUser),
    },
    401: {
      description: "Unauthorized",
      content: json(AuthenticationErrorSchema),
    },
    404: {
      description: "User not found",
      content: json(NotFoundErrorSchema),
    },
  },
});

// ======================
// get current user path
// ======================
registry.registerPath({
  method: "post",
  path: "/api/v1/auth/logout",
  operationId: "log current user out",
  tags: ["Auth"],
  summary: "Current user is logged out of the application",
  description:
    "On success, this endpoint log-out the current user and clear the cookies (access, refresh and csrf cookies).",
  request: {},
  responses: {
    200: {
      description: "User signed out",
      content: json(SuccessResponse),
    },
  },
});
