import { Queue } from "bullmq";
import { bgJobConstants } from "../constants/background-job-names";
import { bullmqConnection } from "../lib/bullmq-connection";

export type SendInvitationMailJobData = {
  name: string;
  email: string;
  role: string;
  token: string;
  expiresAt: Date;
};

export const merchantMembershipInvitationQueue = new Queue(
  bgJobConstants.merchantsJob.INVITATION_EMAIL_QUEUE_NAME,
  {
    connection: bullmqConnection,
  },
);

export async function sendInvitationMail(
  name: string,
  email: string,
  role: string,
  token: string,
  expiresAt: Date,
): Promise<void> {
  const jobData: SendInvitationMailJobData = {
    name,
    email,
    role,
    token,
    expiresAt,
  };

  await merchantMembershipInvitationQueue.add(
    bgJobConstants.merchantsJob.INVITAION_EMAIL_JOB_NAME,
    jobData,
    {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 5000,
      },
      removeOnComplete: true,
      removeOnFail: false,
    },
  );
}
