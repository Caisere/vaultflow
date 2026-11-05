import { Job, Worker } from "bullmq";
import { bgJobConstants } from "../constants/background-job-names";
import { bullmqConnection } from "../lib/bullmq-connection";
import { TransactionRiskCheckJobRiskCheckJobData } from "../queues/transaction.risk.check.queue";
import { logger } from "../lib/logger";

logger.info(
  `${bgJobConstants.transactionJob.TRANSACTION_RISK_CHECK_JOB_NAME} worker started`,
);

export const transactionRiskCheckWorker = new Worker(
  bgJobConstants.transactionJob.TRANSACTION_RISK_CHECK_QUEUE_NAME,
  async (job: Job) => {
    if (
      job.name !== bgJobConstants.transactionJob.TRANSACTION_RISK_CHECK_JOB_NAME
    ) {
      return;
    }

    const { transactionId, client } =
      job.data as TransactionRiskCheckJobRiskCheckJobData;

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
