import { env } from "../config/env";
import { AppError } from "../lib/appError";
import { comparePassword, hashPassword } from "../lib/bcrypt";
import { generateAuthToken, hashRefreshToken } from "../lib/cookies";
import {
  generateOtp,
  hashOtp,
  otpCodeExpireAt,
  verifyOtp,
} from "../lib/helper";
import { userCreationVerificaitonJob } from "../queues/verificationCode.queue";
import { userWelcomeEmailJob } from "../queues/welcome.email.queue";
import {
  confirmEmail,
  createNewSession,
  createRefreshSession,
  createUser,
  createVerification,
  fetchCurrentUser,
  findSessionByTokenHash,
  findUserByEmail,
  findUserByEmailWithPassword,
  findUserById,
  getVerificationDataByUserId,
  increaseVerificationAttempts,
  revokeCurrentSession,
  revokeFamily,
  revokeSessionFamily,
  supersededVerificationCode,
} from "../respositories/auth.respository";
import { User, VerificationData } from "../types";
import { loginSchema, registerSchema } from "../validations/auth.validation";
import { buildRefreshSessionData } from "../lib/jwt";
import { RefreshPaylaod } from "../routes/auth.routes";
import { pool } from "../lib/db";
import { refreshMaxAge } from "../constants/cookies";

// =====================================
// create verfication-code service
// =====================================
async function createVerificationCodeForUser(
  userId: string,
): Promise<{ otp: string; verificationData: VerificationData }> {
  const otp = generateOtp();
  const otpHash = hashOtp(otp);
  const otpExpireAt = otpCodeExpireAt();

  const verificationData = await createVerification(
    userId,
    otpHash,
    otpExpireAt,
  );

  if (!verificationData) {
    throw new AppError(500, "Server Error: failed to create verification code");
  }

  return { otp, verificationData };
}

// ==================================
// user registration service
// ==================================
export async function registerUser(
  name: string,
  email: string,
  password: string,
) {
  const parsedPayload = registerSchema.safeParse({ name, email, password });

  // sanitize user inputs
  if (!parsedPayload.success) {
    const fieldError = parsedPayload.error.flatten().fieldErrors;
    const errorMessages = Object.values(fieldError).flat().join(". ");
    throw new AppError(400, errorMessages);
  }

  // normalized email again uppercase values
  const normalizedEmail = parsedPayload.data.email.toLowerCase();

  // find user with the same email in db
  const existingUser = await findUserByEmail(normalizedEmail);

  // return error is user with email already exist
  if (existingUser) {
    throw new AppError(400, "User with email already exist");
  }

  // hash user password
  const hashedPassword = await hashPassword(parsedPayload.data.password);

  // create user
  const user = await createUser(
    (name = parsedPayload.data.name),
    normalizedEmail,
    hashedPassword,
  );

  if (!user) {
    throw new AppError(500, "Unable to register user, please try again");
  }

  const { otp, verificationData } = await createVerificationCodeForUser(
    user.id,
  );

  await userCreationVerificaitonJob(user.email, otp, verificationData.id);

  return {
    userId: user.id,
    userEmail: user.email,
  };
}

// ===================================
// email verification service
// ===================================
export async function verifyEmail(
  userId: string,
  otpCode: string,
): Promise<void> {
  const user = await findUserById(userId);

  if (!user) {
    throw new AppError(404, "email verification failed - user not found");
  }

  const verificationData = await getVerificationDataByUserId(userId);

  if (!verificationData) {
    throw new AppError(
      404,
      "Verification data not found... Please proceed to creating account",
    );
  }

  if (verificationData.expired_at <= new Date()) {
    throw new AppError(400, "Verification code expired");
  }

  if (verificationData.attempts > env.otp_verification_max_attepts) {
    throw new AppError(429, "Too many verification attempts");
  }

  const validOtp = verifyOtp(otpCode, verificationData.code_hash);

  if (!validOtp) {
    await increaseVerificationAttempts(verificationData.id);

    throw new AppError(400, "Invalid verification code");
  }

  await confirmEmail(verificationData.id, verificationData.user_id);

  await userWelcomeEmailJob(user.email);
}

// =================================
// email OTP code resend
// =================================
export async function resendOtpCode(userId: string): Promise<void> {
  const user = await findUserById(userId);

  if (!user) {
    throw new AppError(404, "resend-code failed - user not found");
  }

  const oldVerificationCode = await getVerificationDataByUserId(userId);

  if (oldVerificationCode) {
    await supersededVerificationCode(oldVerificationCode.id);
  }

  const { otp, verificationData } = await createVerificationCodeForUser(userId);

  await userCreationVerificaitonJob(user.email, otp, verificationData.id);
}

// =================================
// login service
// =================================
export async function loginUser(email: string, password: string) {
  const parsedPayload = loginSchema.safeParse({ email, password });

  if (!parsedPayload.success) {
    const fieldError = parsedPayload.error.flatten().fieldErrors;
    const errorMessages = Object.values(fieldError).flat().join(". ");
    throw new AppError(400, errorMessages);
  }

  const normalizedEmail = parsedPayload.data.email.toLowerCase().trim();

  const user = await findUserByEmailWithPassword(normalizedEmail);

  if (!user || !user.password_hash) {
    throw new AppError(401, "Invalid email or password");
  }

  if (user.status === "SUSPENDED" || user.status === "INACTIVE") {
    throw new AppError(
      403,
      "Account is not active. Please verify your email or contact support.",
    );
  }

  if (!user.email_verified_at) {
    throw new AppError(
      403,
      "Your account hasn't been verified yet. Please verify your email to continue.",
    );
  }

  const isPasswordValid = await comparePassword(
    parsedPayload.data.password,
    user.password_hash,
  );

  if (!isPasswordValid) {
    throw new AppError(401, "Invalid email or password");
  }

  const data = {
    id: user.id,
    email: user.email,
    status: user.status,
  };

  const { accessToken, refreshToken, csrfToken } = generateAuthToken(data);

  const { refreshTokenHash, expiresAt, absoluteExpiresAt, familyId } =
    buildRefreshSessionData({ refreshToken });

  const refreshSession = await createRefreshSession(
    data.id,
    familyId,
    refreshTokenHash,
    expiresAt,
    absoluteExpiresAt,
  );

  if (!refreshSession) {
    throw new AppError(500, "Unable to create user session");
  }

  return {
    accessToken,
    refreshToken,
    csrfToken,
  };
}

// ======================
// Refresh Token Service
// ======================

export async function refreshSession(
  decodeRefreshToken: string,
  refreshPayload: RefreshPaylaod,
) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const tokenHash = hashRefreshToken(decodeRefreshToken);

    const session = await findSessionByTokenHash(client, tokenHash);

    if (!session) {
      await client.query("ROLLBACK");
      throw new AppError(404, "refresh session not found");
    }

    if (session.revoked_at) {
      await revokeFamily(client, session.family_id);

      await client.query("COMMIT");

      throw new AppError(401, "refresh token reuse detected");
    }

    if (
      new Date(session.expires_at) <= new Date() ||
      new Date(session.absolute_expires_at) <= new Date()
    ) {
      await client.query("ROLLBACK");

      throw new AppError(401, "refresh session expired");
    }

    const payload = {
      id: refreshPayload.id,
      email: refreshPayload.email,
      status: refreshPayload.status,
    };

    const { accessToken, refreshToken, csrfToken } = generateAuthToken(payload);

    const hashedRefreshToken = hashRefreshToken(refreshToken);
    const expiresAt = new Date(Date.now() + refreshMaxAge);

    // revoke current session
    await revokeCurrentSession(client, session.id);

    await createNewSession(
      session.user_id,
      session.family_id,
      hashedRefreshToken,
      expiresAt,
      session.absolute_expires_at,
    );

    await client.query("COMMIT");

    return {
      accessToken,
      refreshToken,
      csrfToken,
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to refresh session";
    await client.query("ROLLBACK");
    throw new AppError(500, message);
  } finally {
    client.release();
  }
}

// =========================
// get current user service
// =========================

export async function getCurrentUser(userId: string): Promise<User> {
  const user = await fetchCurrentUser(userId);

  if (!user) {
    throw new AppError(404, "User not found");
  }

  return user;
}

// ===============
// logout service
// ===============
export async function logout(refreshToken: string): Promise<void> {
  if (!refreshToken) return;
  const hashToken = hashRefreshToken(refreshToken);
  await revokeSessionFamily(hashToken);
}
