import { Queue } from "bullmq";
import { bullmqConnection } from "../lib/bullmq-connection";
import { bgJobConstants } from "../constants/background-job-names";
import { UserCreationVerificaitonJobData } from "../types";

// create queue instance
export const userCreationVerificaitonQueue = new Queue(
  bgJobConstants.userCreateJob.VERIFICATION_CODE_QUEUE_NAME,
  {
    connection: bullmqConnection,
  },
);

// job
export async function userCreationVerificaitonJob(
  email: string,
  otp: string,
  verificationId: string,
): Promise<void> {
  
  const jobData: UserCreationVerificaitonJobData = {
    email,
    otp,
    verificationId,
  };

  await userCreationVerificaitonQueue.add(
    bgJobConstants.userCreateJob.VERIFICATION_CODE_JOB_NAME,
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
