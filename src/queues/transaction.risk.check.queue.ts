import { Queue } from "bullmq";
import { bgJobConstants } from "../constants/background-job-names";
import { bullmqConnection } from "../lib/bullmq-connection";
import { PoolClient } from "pg";
import { logger } from "../lib/logger";

export const transactionRiskCheckQueue = new Queue(
  bgJobConstants.transactionJob.TRANSACTION_RISK_CHECK_QUEUE_NAME,
  { connection: bullmqConnection },
);

export type TransactionRiskCheckJobRiskCheckJobData = {
  transactionId: string;
  client: PoolClient;
};

export async function transactionRiskCheckJob(
  transactionId: string,
  client: PoolClient,
) {
  const jobData: TransactionRiskCheckJobRiskCheckJobData = {
    transactionId,
    client,
  };

  await transactionRiskCheckQueue.add(
    bgJobConstants.transactionJob.TRANSACTION_RISK_CHECK_JOB_NAME,
    jobData,
    {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 5000,
      },
      removeOnFail: false,
      removeOnComplete: true,
    },
  );
}
