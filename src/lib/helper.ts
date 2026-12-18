import slugify from "slugify";
import crypto, {
  createHmac,
  randomInt,
  timingSafeEqual,
  randomBytes,
  createHash,
} from "node:crypto";
import { env } from "../config/env";
import { AppError } from "./appError";
import {
  ApiKeyEnvironment,
  Decisions,
  EvaluateTransactionRiskResult,
  RiskDecision,
  RiskDecisionOutcomeRecordKey,
} from "../types";

export function generateOtp(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

export function hashOtp(otp: string): string {
  return createHmac("sha256", env.welcome_otp_secret).update(otp).digest("hex");
}

export function otpCodeExpireAt(): Date {
  return new Date(Date.now() + 10 * 60 * 1000);
}

export function verifyOtp(otp: string, storedHash: string): boolean {
  const calculatedHash = hashOtp(otp);
  const calculatedBuffer = Buffer.from(calculatedHash, "hex");
  const storedBuffer = Buffer.from(storedHash, "hex");

  if (calculatedBuffer.length !== storedBuffer.length) {
    throw new AppError(400, "Failed to verify otp");
  }

  return timingSafeEqual(calculatedBuffer, storedBuffer);
}

export function generateSlug(name: string): string {
  return slugify(name, {
    strict: true,
    lower: true,
    trim: true,
  });
}

export function merchantSlugSuffix(): string {
  return crypto.randomBytes(4).toString("hex");
}

export function generateMerchantSlug(name: string): string {
  const basedName = generateSlug(name);
  const suffix = merchantSlugSuffix();

  return `${basedName}-${suffix}`;
}

export function isDuplicateSlugError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) {
    return false;
  }

  return (
    "code" in error &&
    error.code === "23505" &&
    "constraint" in error &&
    error.constraint === "merchants_slug_key"
  );
}

export function isDuplicateMembershipError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) {
    return false;
  }
  return (
    "code" in error &&
    error.code === "23505" &&
    "constraint" in error &&
    error.constraint === "merchant_memberships_merchant_id_user_id_key"
  );
}

export function hashSecret(secret: string): string {
  return createHash("sha256").update(secret).digest("hex");
}

export function normalizedEmail(email: string): string {
  return email.toLowerCase().trim();
}

export function generateInvitationToken() {
  const token = randomBytes(32).toString("base64url");

  const tokenHash = hashSecret(token);

  return { token, tokenHash };
}

export function buildInvitationUrl(token: string): string {
  const url = new URL("/invitations/accept", env.api_url);

  url.searchParams.set("token", token);

  return url.toString();
}

export function generateApiKey(environment: ApiKeyEnvironment) {
  const keyIdentifier = randomBytes(4).toString("hex");

  const envPrefix = environment === "TEST" ? "sk_test" : "sk_live";

  // generate secure secret token
  const secretToken = randomBytes(32).toString("base64url");

  const keyPrefix = `${envPrefix}_${keyIdentifier.substring(0, 4)}***************`;

  const fullApiKey = `${envPrefix}_${keyIdentifier}_${secretToken}`;

  const hashSecretToken = hashSecret(secretToken);

  return {
    keyIdentifier,
    keyPrefix,
    fullApiKey,
    hashSecretToken,
  };
}

export function confirmIsValidApiKey(
  secret: string,
  storedHashSecret: string,
): boolean {
  const providedTokenHash = createHash("sha256").update(secret).digest();
  const storedSecret = Buffer.from(storedHashSecret, "hex");

  const isValid =
    providedTokenHash.length === storedSecret.length &&
    timingSafeEqual(providedTokenHash, storedSecret);

  return isValid;
}

// transaction helpers
export function amountToMinorUnit(amount: string): BigInt {
  const [major, minor] = amount.split(".");

  return BigInt(major) * 100n + BigInt(minor.padEnd(2, "0"));
}

export function amountToMajotUnit(amount: string): string {
  const value = BigInt(amount);

  const major = value / 100n;
  const minor = (value % 100n).toString().padStart(2, "0");

  return `${major}.${minor}`;
}

// export function idempotencyRequestHash(payload: object): string {
//   return createHash
// }

export function calculateRiskScore(
  risks: EvaluateTransactionRiskResult[],
): number {
  return Math.min(
    100,
    risks.reduce((total, risk) => total + risk.scoreContribution, 0),
  );
}

export function generateRiskLevel(riskScore: number): string {
  return riskScore >= 80
    ? "CRITICAL"
    : riskScore >= 60
      ? "HIGH"
      : riskScore >= 40
        ? "MEDIUM"
        : "LOW";
}

export function generateRiskDecision(riskScore: number): string {
  return riskScore >= 80 ? "REJECT" : riskScore >= 60 ? "REVIEW" : "APPROVE";
}

export function generateRiskEvaluated(
  riskResults: EvaluateTransactionRiskResult[],
): string {
  const evaluatedRiskType = riskResults
    .filter((riskResult) => riskResult.triggered)
    .map((r) => r.ruleType);

  return JSON.stringify(evaluatedRiskType);
}

// export function riskDecisionStatus(
//   decision: "APPROVE" | "REVIEW" | "REJECT",
// ): RiskDecisionStatusResponse {
//   const status =
//     decision === "REVIEW"
//       ? "REQUIRES_REVIEW"
//       : decision === "REJECT"
//         ? "REJECTED"
//         : "APPROVED";

//   return { status };
// }

// export function riskDecisionEventType(
//   decision: "APPROVE" | "REVIEW" | "REJECT",
// ): RiskDecisionEventTypeResponse {
//   const eventType =
//     decision === "REVIEW"
//       ? "transaction.requires_review"
//       : decision === "REJECT"
//         ? "transaction.rejected"
//         : "transaction.processing.requested";

//   return { eventType };
// }

export const RISK_DECISION_OUTCOME: Record<
  RiskDecisionOutcomeRecordKey,
  Decisions
> = {
  APPROVE: {
    status: "APPROVED",
    eventType: "transaction.processing_requested",
  },
  REVIEW: {
    status: "REQUIRES_REVIEW",
    eventType: "transactions.requires_review",
  },
  REJECT: {
    status: "REJECTED",
    eventType: "transaction.rejected",
  },
} as const;

export function riskDecisionOutcome(decision: RiskDecision) {
  return RISK_DECISION_OUTCOME[decision];
}

export function generateRiskAssessmentResults(
  riskResults: EvaluateTransactionRiskResult[],
) {
  const riskScore = calculateRiskScore(riskResults);

  const riskLevel = generateRiskLevel(riskScore);

  const evaluatedRules = generateRiskEvaluated(riskResults);

  const riskDecision = generateRiskDecision(riskScore);

  return {
    riskScore,
    riskLevel,
    evaluatedRules,
    riskDecision,
  };
}

export function failedEventRetryDelay(eventAttempt: number) {
  const retryDelay = Math.min(1000 * 2 ** (eventAttempt - 1), 5 * 60 * 1000);
  return retryDelay;
}

// register shutdown
export async function registerGracefulShutdown(
  shutdownfn: () => Promise<void>,
  isShuttingDown: boolean,
) {
  async function handleShutdown() {
    if (isShuttingDown) return;
    isShuttingDown = true;

    try {
      await shutdownfn();
      process.exit(0);
    } catch (error) {
      console.error("Graceful shutdown failed:", error);
      process.exit(1);
    }
  }

  process.on("SIGTERM", () => void handleShutdown());
  process.on("SIGINT", () => void handleShutdown());
}

export function generatePaymentAttemptIdempotencyKey(
  transactionId: string,
  attemptNumber: number,
): string {
  return `payment:${transactionId}:${attemptNumber}`;
}
