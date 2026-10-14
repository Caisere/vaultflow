import { Job, Worker } from "bullmq";
import { bgJobConstants } from "../constants/background-job-names";
import { bullmqConnection } from "../lib/bullmq-connection";
import { logger } from "../lib/logger";
import { buildInvitationUrl } from "../lib/helper";
import { SendEmail } from "../lib/resend";
import { MailBody } from "../email-contents";
import { SendInvitationMailJobData } from "../queues/invitation.email.queue";

logger.info(
  `${bgJobConstants.merchantsJob.INVITAION_EMAIL_JOB_NAME} worker started`,
);

export const invitationEmailWorker = new Worker(
  bgJobConstants.merchantsJob.INVITATION_EMAIL_QUEUE_NAME,
  async (job: Job) => {
    if (job.name !== bgJobConstants.merchantsJob.INVITAION_EMAIL_JOB_NAME) {
      return;
    }

    const {
      name: merchantName,
      email,
      role,
      token,
      expiresAt,
    } = job.data as SendInvitationMailJobData;

    const url = buildInvitationUrl(token);

    await SendEmail(
      email,
      MailBody.invitationEmail.subject(merchantName),
      MailBody.invitationEmail.merchantInvitation(
        merchantName,
        role,
        url,
        expiresAt,
      ),
      "Invitation Mail",
    );
  },
  {
    connection: bullmqConnection,
  },
);

invitationEmailWorker.on("completed", (job) => {
  logger.info(
    `${bgJobConstants.merchantsJob.INVITAION_EMAIL_JOB_NAME} job completed ${job.id}`,
  );
});
invitationEmailWorker.on("failed", (job, error) => {
  logger.error(
    { err: error, jobId: job?.id },
    `${bgJobConstants.merchantsJob.INVITAION_EMAIL_JOB_NAME} job failed`,
  );
});
