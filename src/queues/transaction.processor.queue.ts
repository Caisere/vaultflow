import { Queue } from "bullmq";
import { bgJobConstants } from "../constants/background-job-names";
import { bullmqConnection } from "../lib/bullmq-connection";

export const transactionProcessorQueue = new Queue(
  bgJobConstants.transactionProcessor.TRANSACTION_PROCESSOR_QUEUE_NAME,
  { connection: bullmqConnection },
);
