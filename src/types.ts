import { Job, JobState } from "bullmq";
import { RISK_DECISION_OUTCOME } from "./lib/helper";

export type ApiResponse<T> = {
  success: boolean;
  message: string;
  data?: T;
};

export type RefreshPaylaod = {
  id: string;
  email: string;
  status: string;
  jti: string;
};

export type User = {
  id: string;
  name: string;
  email: string;
  status: string;
  // created_at: Date;
};

export type DBUser = User & {
  password_hash: string;
  email_verified_at: Date;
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

export type RefreshSession = {
  id: string;
  user_id: string;
  family_id: string;
  token_hash: string;
  expires_at: Date;
  absolute_expires_at: Date;
  revoked_at: Date;
  created_at: Date;
};

export type BuildRefreshSessionDataParams = {
  refreshToken: string;
  familyId?: string;
};

export type RefreshSessionData = {
  refreshTokenHash: string;
  expiresAt: Date;
  absoluteExpiresAt: Date;
  familyId: string;
};

export type Merchant = {
  id: string;
  name: string;
  slug: string;
  status: string;
};

export type Merchants = Merchant & {
  role: string;
};

export type AcceptInvitationData = {
  id: string;
  merchant_id: string;
  email: string;
  role: string;
  expires_at: Date;
  accepted_at: Date;
};

export type MerchantMemberShip = {
  id: string;
  merchant_id: string;
  user_id: string;
  name: string;
  status: string;
  email: string;
  role: string;
  created_at: Date;
  updated_at: Date;
};

export const apiKeyEnvironments = ["TEST", "LIVE"] as const;
export const apiKeyStatus = [
  "ACTIVE",
  "INACTIVE",
  "REVOKED",
  "ROTATED",
] as const;

export type ApiKeyEnvironment = (typeof apiKeyEnvironments)[number];
export type ApiKeyStatus = (typeof apiKeyStatus)[number];

export type CreateApiKeyData = {
  id: string;
  name: string;
  environment: ApiKeyEnvironment;
  status: string;
};

export type GetApiKeysQueryType = {
  name?: string;
  status?: string;
  environment?: string;
  page: number;
  limit: number;
};

export type ApiKeysData = {
  id: string;
  name: string;
  key_prefix: string;
  environment: ApiKeyEnvironment;
  status: string;
  hours_left: number;
  // created_by: string;
  // revoked_at: Date | null;
  // expires_at: Date | null;
  // last_used_at: Date | null;
  // created_at: Date;
  total: number;
};

export type ApiKeyData = Omit<ApiKeysData, "total"> & {
  revoked_by_user_id: string | null;
  revoked_at: Date | null;
  expires_at: Date | null;
  last_used_at: Date | null;
  created_by: string | null;
  created_at: Date;
  updated_at: Date;
  hours_left: number;
};

export type RevokeApiKeyType = {
  id: string;
  name: string;
  status: ApiKeyStatus;
  revoked_at: Date;
  environment: ApiKeyEnvironment;
  expires_at: Date;
  created_at: Date;
};

export type RevokeApiKeyData = RevokeApiKeyType & {
  alreadyRevoked: boolean;
};

export type RotateApiKey = Omit<
  RevokeApiKeyType,
  "name" | "revoked_at" | "environment" | "created_at"
> & {
  rotated_at: Date;
};

export type UpdateMetadataType = Omit<
  RevokeApiKeyType,
  "revoked_at" | "environment" | "created_at"
> & {
  updated_at: Date;
};

export interface AuthenticatedMerchant {
  merchantId: string;
  apiKeyId: string;
  environment: "TEST" | "LIVE";
}

export type AuthenticateApiKeyDBData = Omit<
  RevokeApiKeyType,
  "name" | "created_at" | "id"
> & {
  api_key_id: string;
  merchant_id: string;
  secret_hash: string;
  merchant_status: "ACTIVE" | "INACTIVE" | "SUSPENDED";
};

export type CreateTransactionRecordResultType = {
  id: string;
};

export type CreateIdempotencyRecordResultType =
  CreateTransactionRecordResultType;

export type GetIdempotencyRecordResultType =
  CreateIdempotencyRecordResultType & {
    request_hash: string;
    status: string;
    response_status: number;
    response_body: string;
  };

export type CompleteIdempotencyRecordResultType = {
  status: string;
};

export type RiskDecisionOutcomeRecordKey = "REVIEW" | "REJECT" | "APPROVE";

export type Decisions = {
  status: "REQUIRES_REVIEW" | "REJECTED" | "APPROVED";
  eventType: string;
};

export type RiskDecision = keyof typeof RISK_DECISION_OUTCOME;

// export type RiskDecisionEventTypeResponse = {
//   eventType:
//     | "transaction.requires_review"
//     | "transaction.rejected"
//     | "transaction.processing.requested";
// };

export type GetTransactionDetails = {
  id: string;
  status:
    | "PENDING"
    | "PROCESSING"
    | "REQUIRES_REVIEW"
    | "APPROVED"
    | "SUCCESSFUL"
    | "FAILED";
  merchant_id: string;
  customer_reference: string;
  amount_minor: number;
  currency: "NGN" | "USD";
};
export type EvaluateTransactionRiskResult = {
  ruleName: string;
  ruleId: string;
  ruleType: string;
  triggered: boolean;
  severity: "LOW" | "MEDIUM" | "HIGH";
  scoreContribution: number;
};

export interface FinalizeRiskDecisionInput {
  transactionId: string;
  processingAttemptId: string;
  decision: string;
}

export type PendingOutboxEvent = {
  id: string;
  event_type: string;
  payload: string;
  attempts: number;
  retry_count: number;
  locked_by: string;
  transaction_id: string;
};

export type RecordPublishAttemptType = Pick<
  PendingOutboxEvent,
  "attempts" | "retry_count"
>;

export type ClaimPublishedOutboxEventType = Pick<
  PendingOutboxEvent,
  "id" | "event_type" | "payload"
> & {
  transaction_id: string;
  merchant_id: string;
};

export type WebhookEndpoints = Pick<
  ClaimPublishedOutboxEventType,
  "id" | "merchant_id"
>;

export type Delivery = {
  id: string;
};

export type IncrementDeliveryAttemptType = {
  attempt_count: number;
};

export type WebhookDeliveryEndpointDetails = {
  endpoint_url: string;
  secret: string;
  payload: string;
  event_id: string;
};

export type RecoverableDeliveries = {
  id: string;
  status: string;
};

export type ClaimRecoverableDelivery = RecoverableDeliveries & {
  recovery_attempts: number;
};

export type ExistingDeliveryJob = {
  job: Job;
  state: JobState | "unknown"; // waiting, delayed, active, completed, (failed, job not exist): enqueue
};

export type WebhookDeliveryStatus =
  | "PENDING"
  | "PROCESSING"
  | "DELIVERED"
  | "FAILED"
  | "FLAGGED"
  | "REQUIRE_ATTENTION";

export type DeliveryStatus = {
  id: string;
  status: WebhookDeliveryStatus;
  locked_at: Date;
};

export type PaymentAttempt = {
  id: string;
  transaction_id: string;
  attempt_number: number;
  status: string;
  idempotency_key: string;
  started_at: Date;
};

export type ClaimPaymentAttempt = Pick<
  PaymentAttempt,
  "id" | "transaction_id" | "idempotency_key" | "attempt_number" | "status"
> & {
  locked_by: string;
  locked_at: Date;
};
