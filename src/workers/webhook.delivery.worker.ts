import { Job, Worker } from "bullmq";
import { bgJobConstants } from "../constants/background-job-names";
import { bullmqConnection } from "../lib/bullmq-connection";
import { logger } from "../lib/logger";
import { EnqueueDeliveriesJobDataType } from "../queues/webhook.deliveries.queue";

logger.info(
  `${bgJobConstants.webhookDelivery.WEHBOOK_DELIVERY_JOB_NAME} worker started`,
);

const webhookDeliveryWorker = new Worker(
  bgJobConstants.merchantsJob.INVITATION_EMAIL_QUEUE_NAME,
  async (job: Job<EnqueueDeliveriesJobDataType>) => {
    if (job.name !== bgJobConstants.webhookDelivery.WEHBOOK_DELIVERY_JOB_NAME) {
      return;
    }

    const { deliveryId } = job.data;

    
  },
  {
    connection: bullmqConnection,
    concurrency: 5,
  },
);

webhookDeliveryWorker.on("completed", (job) => {
  logger.info(
    `${bgJobConstants.webhookDelivery.WEHBOOK_DELIVERY_JOB_NAME} job completed ${job.id}`,
  );
});

webhookDeliveryWorker.on("failed", (job, error) => {
  logger.error(
    { err: error, jobId: job?.id },
    `${bgJobConstants.webhookDelivery.WEHBOOK_DELIVERY_JOB_NAME} job failed`,
  );
});
