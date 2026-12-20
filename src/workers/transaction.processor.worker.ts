import { Job, Worker } from "bullmq";
import { bgJobConstants } from "../constants/background-job-names";
import { bullmqConnection } from "../lib/bullmq-connection";
import { logger } from "../lib/logger";
import { processPayment } from "../services/payment.services";
import { StimulatePaymentProcessor } from "../processors/payment.processor.interface";

const paymentProcessor = new StimulatePaymentProcessor();

export const transactionProcessorWorker = new Worker(
  bgJobConstants.transactionProcessor.TRANSACTION_PROCESSOR_QUEUE_NAME,
  async (job: Job<{ transactionId: string }>) => {
    if (
      job.name !==
      bgJobConstants.transactionProcessor.TRANSACTION_PROCESSOR_JOB_NAME
    ) {
      return;
    }

    const { transactionId } = job.data;

    if (!transactionId) {
      throw new Error("Transaction ID is required");
    }

    logger.info(`trnId: ${transactionId}`);

    const result = await processPayment(paymentProcessor, transactionId);
    return result;
  },
  {
    connection: bullmqConnection,
    concurrency: 5,
  },
);

logger.info(
  `${bgJobConstants.transactionProcessor.TRANSACTION_PROCESSOR_QUEUE_NAME} worker started`,
);

transactionProcessorWorker.on("completed", (job) => {
  logger.info(
    `${bgJobConstants.transactionProcessor.TRANSACTION_PROCESSOR_JOB_NAME} job completed ${job.id}`,
  );
});

transactionProcessorWorker.on("error", (error) => {
  logger.error(
    { err: error },
    `${bgJobConstants.transactionProcessor.TRANSACTION_PROCESSOR_JOB_NAME} job error`,
  );
});

transactionProcessorWorker.on("failed", (job, error) => {
  logger.error(
    { err: error, jobId: job?.id },
    `${bgJobConstants.transactionProcessor.TRANSACTION_PROCESSOR_JOB_NAME} job failed`,
  );
});
