import { env } from "../config/env";
import { AppError } from "../lib/appError";
import { hashPassword } from "../lib/bcrypt";
import {
  generateOtp,
  hashOtp,
  otpCodeExpireAt,
  verifyOtp,
} from "../lib/helper";
import { userCreationVerificaitonJob } from "../queues/verificationCode.queue";
import {
  confirmEmail,
  createUser,
  createVerification,
  findUserByEmail,
  getVerificationDataByUserId,
  increaseVerificationAttempts,
} from "../respositories/auth.respository";
import { registerSchema } from "../validations/auth.validation";

// user registration service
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
    throw new AppError(400, "Unable to register user, please try again");
  }

  const otp = generateOtp();

  const otpHash = hashOtp(otp);

  const otpExpireAt = otpCodeExpireAt();

  const verificationCode = await createVerification(
    user.id,
    otpHash,
    otpExpireAt,
  );

  await userCreationVerificaitonJob(user.email, otp, verificationCode.id);

  return {
    userId: user.id,
    userEmail: user.email,
  };
}

// email verification service
export async function verifyEmail(
  userId: string,
  otpCode: string,
): Promise<void> {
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

  await confirmEmail(verificationData.id);
}
