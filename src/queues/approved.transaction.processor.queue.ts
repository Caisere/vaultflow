import { Queue } from "bullmq";
import { bgJobConstants } from "../constants/background-job-names";
import { bullmqConnection } from "../lib/bullmq-connection";

export const approvedTransactionProcessorQueue = new Queue(
  bgJobConstants.approvedTransaction.APPROVED_TRANSACTION_PROCESSOR_QUEUE_NAME,
  { connection: bullmqConnection },
);
