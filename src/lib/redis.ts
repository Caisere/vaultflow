import { Redis } from "ioredis";
import { env } from "../config/env";
import { logger } from "./logger";

export const redisClient = new Redis(env.redis_url);

redisClient.on("connect", () => {
  logger.info("Redis Client Connected Successfully");
});

redisClient.on("error", (error) => {
  logger.error({ error }, `Redis Client Error: ${error}`);
});

export async function disconnectRedis(): Promise<void> {
  if (redisClient.status === "connect" || redisClient.status === "connecting") {
    await redisClient.quit();
    logger.info("Redis Client Disconnected Gracefully");
  }
}
