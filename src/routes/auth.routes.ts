import { NextFunction, Request, Response, Router } from "express";
import {
  registerUser,
  resendOtpCode,
  verifyEmail,
} from "../services/auth.services";

export const authRouters = Router();

// user registration route
authRouters.post(
  "/register",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { name, email, password } = req.body;

      const data = await registerUser(name, email, password);

      res.status(201).json({
        success: true,
        message:
          "Account created! We've sent a verification code to your email. Enter it below to get started.",
        data,
      });
    } catch (error) {
      next(error);
    }
  },
);

// email code verification route
authRouters.post(
  "/verify-email",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { userId, userEmail, otpCode } = req.body;

      await verifyEmail(userId, otpCode, userEmail);

      res.status(201).json({
        success: true,
        message:
          "Email verification successful. Proceed to login to your dashboard",
      });
    } catch (error) {
      next(error);
    }
  },
);

// email resend code route
authRouters.post(
  "/resend-code",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { userId, email } = req.body;

      await resendOtpCode(userId, email);

      res.status(201).json({
        success: true,
        message:
          "OTP code resend successfully, please check your email for new code",
      });
    } catch (error) {
      next(error);
    }
  },
);
