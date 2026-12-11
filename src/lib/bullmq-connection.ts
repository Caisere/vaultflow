import { JobsOptions, Queue } from "bullmq";
import { env } from "../config/env";

const redisUrl = new URL(env.redis_url);

export const bullmqConnection = {
  host: redisUrl.hostname,
  port: Number(redisUrl.port),
  maxRetriesRequest: null,
};

export async function enqueueJob<TData>({
  jobQueue,
  jobName,
  jobData,
  options,
}: {
  jobQueue: Queue;
  jobName: string;
  jobData: TData;
  options?: JobsOptions;
}) {
  return await jobQueue.add(jobName, jobData, options);
}
