import { Queue } from "bullmq";
import { bgJobConstants } from "../constants/background-job-names";
import { bullmqConnection } from "../lib/bullmq-connection";

type WelcomeEmailJobData = {
  email: string;
};

export const welcomeEmailQueue = new Queue(
  bgJobConstants.userCreateJob.WELCOME_EMAIL_QUEUE_NAME,
  {
    connection: bullmqConnection,
  },
);

// welcome email job
export async function userWelcomeEmailJob(email: string): Promise<void> {
  const jobData: WelcomeEmailJobData = {
    email,
  };

  await welcomeEmailQueue.add(
    bgJobConstants.userCreateJob.WELCOME_EMAIL_JOB_NAME,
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
