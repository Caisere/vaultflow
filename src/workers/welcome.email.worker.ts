import { Job, Worker } from "bullmq";
import { bgJobConstants } from "../constants/background-job-names";
import { bullmqConnection } from "../lib/bullmq-connection";
import { SendEmail } from "../lib/resend";
import { findUserByEmail } from "../respositories/auth.respository";
import { MailBody } from "../email-contents";
import { logger } from "../lib/logger";

logger.info(
  `${bgJobConstants.userCreateJob.WELCOME_EMAIL_JOB_NAME} worker started`,
);

export const welcomeEmailWorker = new Worker(
  bgJobConstants.userCreateJob.WELCOME_EMAIL_QUEUE_NAME,
  async (job: Job) => {
    const { email } = job.data;

    const user = await findUserByEmail(email);

    if (!user) {
      return;
    }

    await SendEmail(
      email,
      MailBody.welcomeEmail.subject(user.name),
      MailBody.welcomeEmail.htmlT(user.name),
      "Welcome",
    );
  },
  { connection: bullmqConnection },
);

welcomeEmailWorker.on("completed", (job) => {
  logger.info(
    `${bgJobConstants.userCreateJob.WELCOME_EMAIL_JOB_NAME} job completed ${job.id}`,
  );
});

welcomeEmailWorker.on("failed", (job, error) => {
  logger.error(
    { err: error, jobId: job?.id },
    `${bgJobConstants.userCreateJob.WELCOME_EMAIL_JOB_NAME} job failed`,
  );
});
