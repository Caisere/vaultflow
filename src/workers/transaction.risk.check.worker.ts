import { Job, Worker } from "bullmq";
import { randomUUID } from "node:crypto";
import { bgJobConstants } from "../constants/background-job-names";
import { bullmqConnection } from "../lib/bullmq-connection";
import { TransactionRiskCheckJobRiskCheckJobData } from "../queues/transaction.risk.check.queue";
import { logger } from "../lib/logger";
import {
  claimTransaction,
  evaluateTransaction,
} from "../services/transaction.services";
import {
  handleRiskDecision,
  saveRiskAssessment,
} from "../services/risk.rules.services";

logger.info(
  `${bgJobConstants.transactionJob.TRANSACTION_RISK_CHECK_JOB_NAME} worker started`,
);

const workerId = randomUUID();

export const transactionRiskCheckWorker = new Worker(
  bgJobConstants.transactionJob.TRANSACTION_RISK_CHECK_QUEUE_NAME,
  async (job: Job) => {
    if (
      job.name !== bgJobConstants.transactionJob.TRANSACTION_RISK_CHECK_JOB_NAME
    ) {
      return;
    }

    const { transactionId } =
      job.data as TransactionRiskCheckJobRiskCheckJobData;

    // find the transaction and update its status
    const claim = await claimTransaction(transactionId, workerId);

    if (!claim) {
      return;
    }

    // run the risk evaluation on the transaction
    const riskResults = await evaluateTransaction(claim.transactionId);

    // save the outcome of the risk evaluation into the respective DB table
    const assessment = await saveRiskAssessment(transactionId, riskResults);

    const handleRiskDecisionPayload = {
      transactionId,
      processingAttemptId: claim.processingAttemptId,
      decision: assessment.riskDecision,
    };

    await handleRiskDecision(handleRiskDecisionPayload);

    // logger.info({ transactionId, client });
    logger.info("Risk_Check Completed");
  },
  { connection: bullmqConnection },
);

transactionRiskCheckWorker.on("completed", (job) => {
  logger.info(
    `${bgJobConstants.transactionJob.TRANSACTION_RISK_CHECK_JOB_NAME} job completed ${job.id}`,
  );
});
transactionRiskCheckWorker.on("failed", (job, error) => {
  logger.error(
    { err: error, jobId: job?.id },
    `${bgJobConstants.transactionJob.TRANSACTION_RISK_CHECK_JOB_NAME} job failed`,
  );
});
