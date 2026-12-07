import { Job, Worker } from "bullmq";
import { bgJobConstants } from "../constants/background-job-names";
import { bullmqConnection } from "../lib/bullmq-connection";
import { UserCreationVerificaitonJobData } from "../types";
import { logger } from "../lib/logger";
import { fetchVerificationData } from "../respositories/auth.respository";
import { SendEmail } from "../lib/resend";
import { MailBody } from "../email-contents";

logger.info(
  `${bgJobConstants.userCreateJob.VERIFICATION_CODE_JOB_NAME} worker started`,
);

export const userCreationVerificaitonWorker = new Worker(
  bgJobConstants.userCreateJob.VERIFICATION_CODE_QUEUE_NAME,
  async (job: Job<UserCreationVerificaitonJobData>) => {
    if (job.name !== bgJobConstants.userCreateJob.VERIFICATION_CODE_JOB_NAME) {
      return;
    }

    const { verificationId, email, otp } = job.data;

    const verificaitonData = await fetchVerificationData(verificationId);

    if (!verificaitonData) {
      return;
    }

    if (verificaitonData.status !== "ACTIVE") {
      return;
    }

    if (verificaitonData.expired_at <= new Date()) {
      return;
    }

    await SendEmail(
      email,
      MailBody.verificationCodeMail.subject,
      MailBody.verificationCodeMail.html(otp),
      "Verification",
    );
  },
  { connection: bullmqConnection },
);

userCreationVerificaitonWorker.on("completed", (job) => {
  logger.info(
    `${bgJobConstants.userCreateJob.VERIFICATION_CODE_JOB_NAME} job completed ${job.id}`,
  );
});

userCreationVerificaitonWorker.on("failed", (job, error) => {
  logger.error(
    { err: error, jobId: job?.id },
    `${bgJobConstants.userCreateJob.VERIFICATION_CODE_JOB_NAME} job failed`,
  );
});
