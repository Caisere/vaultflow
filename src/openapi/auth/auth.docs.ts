import { ErrorSchema, json, ValidationSchema } from "../common";
import { registry } from "../registry";
import { RegisterRequestResponseData, RegisterSchema } from "./auth.schema";

registry.registerPath({
  method: "post",
  path: "api/v1/auth/register",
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
      content: json(ValidationSchema),
    },
    500: {
      description: "Server Error",
      content: json(ErrorSchema),
    },
  },
});
