export type ApiResponse<T> = {
  success: boolean;
  message: string;
  data?: T;
};

export type User = {
  id: string;
  name: string;
  email: string;
  status: string;
  created_at: Date;
};

export type DBUser = User & {
  password_hash: string;
};

export type VerificationCodeData = {
  id: string;
  status: string;
  expired_at: Date;
};

export type VerificationData = VerificationCodeData & {
  user_id: string;
  code_hash: string;
  attempts: number;
  verified_at: Date;
  created_at: Date;
};

export type UserCreationVerificaitonJobData = {
  email: string;
  otp: string;
  verificationId: string;
};

export type JwtPayload = {
  id: string;
  email: string;
  status: string;
};
