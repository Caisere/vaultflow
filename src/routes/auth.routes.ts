import { NextFunction, Request, Response, Router } from "express";
import {
  getCurrentUser,
  loginUser,
  logout,
  refreshSession,
  registerUser,
  resendOtpCode,
  verifyEmail,
} from "../services/auth.services";
import { clearCookies, setAuthCookies } from "../lib/cookies";
import { refreshTokenMiddleware } from "../middlewares/refresh.token.middleware";
import { csrfTokenMiddleware } from "../middlewares/csrf.token.middleware";
import { authenticateMiddleware } from "../middlewares/authenticate.middleware";
import { REFRESH_COOKIE } from "../constants/cookies";
import {
  LoginPayloadType,
  loginSchema,
  RegisterPayloadType,
  registerSchema,
} from "../validations/auth.validation";
import { validationErrorsFormat } from "../validations/merchant.validation";
import { RefreshPaylaod } from "../types";

export const authRouters = Router();

// ========================
// user registration route
// ========================
authRouters.post(
  "/register",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsedPayload = registerSchema.safeParse(req.body);

      // sanitize user inputs
      if (!parsedPayload.success) {
        validationErrorsFormat(parsedPayload.error);
      }

      const { name, email, password } =
        parsedPayload.data as RegisterPayloadType;

      // normalized email again uppercase values
      const normalizedEmail = email.toLowerCase();

      const data = await registerUser(name, normalizedEmail, password);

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

// ==============================
// email code verification route
// ==============================
authRouters.post(
  "/verify-email",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { userId, otpCode } = req.body;

      await verifyEmail(userId, otpCode);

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

// ========================
// email resend code route
// ========================
authRouters.post(
  "/resend-code",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { userId } = req.body;

      await resendOtpCode(userId);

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

// =================
// user login route
// =================
authRouters.post("/login", async (req, res, next) => {
  try {
    const parsedPayload = loginSchema.safeParse(req.body);

    if (!parsedPayload.success) {
      validationErrorsFormat(parsedPayload.error);
    }

    const { email, password } = parsedPayload.data as LoginPayloadType;

    const normalizedEmail = email.toLowerCase().trim();

    const { accessToken, refreshToken, csrfToken } = await loginUser(
      normalizedEmail,
      password,
    );

    setAuthCookies({
      res,
      accessToken,
      refreshToken,
      csrfToken,
    });

    res.status(200).json({
      success: true,
      message:
        "Welcome back to VaultFlow! Your payments infrastructure is ready. Let's get things moving.",
    });
  } catch (error) {
    next(error);
  }
});

// =======================
// refresh token endpoint
// =======================

authRouters.post(
  "/refresh",
  refreshTokenMiddleware,
  csrfTokenMiddleware,
  async (req, res, next) => {
    try {
      const { refreshToken, refreshPayload } = req as {
        refreshToken: string;
        refreshPayload: RefreshPaylaod;
      };

      const {
        accessToken,
        refreshToken: newRefreshToken,
        csrfToken,
      } = await refreshSession(refreshToken, refreshPayload);

      setAuthCookies({
        res,
        accessToken,
        refreshToken: newRefreshToken,
        csrfToken,
      });

      res.status(201).json({
        success: true,
        message: "Token refresh successfully",
      });
    } catch (error) {
      next(error);
    }
  },
);

authRouters.get("/me", authenticateMiddleware, async (req, res, next) => {
  try {
    const userId = req.user?.id!;

    const user = await getCurrentUser(userId);

    res.status(200).json({
      success: true,
      message: "User data successfully retrieved",
      data: {
        user,
      },
    });
  } catch (error) {
    next(error);
  }
});

// =============
// logout route
// =============

authRouters.post("/logout", async (req, res, next) => {
  try {
    const refreshToken = req.cookies?.[REFRESH_COOKIE];

    await logout(refreshToken);

    clearCookies(res);

    res.status(200).json({
      success: true,
      message: "You've been signed out successfully. See you next time!",
    });
  } catch (error) {
    next(error);
  }
});
