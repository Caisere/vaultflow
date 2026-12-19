import { Job, Worker } from "bullmq";
import { bgJobConstants } from "../constants/background-job-names";
import { bullmqConnection } from "../lib/bullmq-connection";
import { logger } from "../lib/logger";
import {
  processPayment,
  startPaymentAttempt,
} from "../services/payment.services";
import { PaymentProcessor } from "../processors/payment.processor.interface";

export const approvedTransactionProcessorWorker = new Worker(
  bgJobConstants.approvedTransaction.APPROVED_TRANSACTION_PROCESSOR_QUEUE_NAME,
  async (job: Job<{ transactionId: string }>) => {
    const { transactionId } = job.data;
    logger.info(`trnId: ${transactionId}`);
    await processPayment(new PaymentProcessor(), transactionId);
  },
  {
    connection: bullmqConnection,
    concurrency: 5,
  },
);

logger.info(
  `${bgJobConstants.approvedTransaction.APPROVED_TRANSACTION_PROCESSOR_QUEUE_NAME} worker started`,
);

approvedTransactionProcessorWorker.on("completed", (job) => {
  logger.info(
    `${bgJobConstants.approvedTransaction.APPROVED_TRANSACTION_PROCESSOR_JOB_NAME} job completed ${job.id}`,
  );
});

approvedTransactionProcessorWorker.on("error", (error) => {
  logger.error(
    { err: error },
    `${bgJobConstants.approvedTransaction.APPROVED_TRANSACTION_PROCESSOR_JOB_NAME} job error`,
  );
});

approvedTransactionProcessorWorker.on("failed", (job, error) => {
  logger.error(
    { err: error, jobId: job?.id },
    `${bgJobConstants.approvedTransaction.APPROVED_TRANSACTION_PROCESSOR_JOB_NAME} job failed`,
  );
});
