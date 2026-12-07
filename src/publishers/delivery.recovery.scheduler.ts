import { randomUUID } from "node:crypto";
import { claimRecoverableDeliveries } from "../respositories/webhook.deliveries.repository";
import { recoverDelivery } from "../services/webhook.services";
import { logger } from "../lib/logger";
import { registerGracefulShutdown } from "../lib/helper";
import { bullmqConnection } from "../lib/bullmq-connection";
import { pool } from "../lib/db";

const schedulerId = `webhook-recovery-${randomUUID()}`;

let isRecovering = false;
let isShuttingDown = false;

async function runDeliveryRecoveryScheduler() {
  if (isRecovering) return;

  isRecovering = true;

  try {
    const deliveries = await claimRecoverableDeliveries(schedulerId);

    if (deliveries.length === 0) return;

    for (const delivery of deliveries) {
      try {
        await recoverDelivery(delivery, schedulerId);
      } catch (error) {
        logger.error(
          { error },
          `Failed to schedule recovered delivery for deliveriId: ${delivery.id}`,
        );
      }
    }
  } catch (error) {
    logger.error({ error }, "Recovery scheduler failed");
  } finally {
    isRecovering = false;
  }
}

void runDeliveryRecoveryScheduler();

const recoveryInterval = setInterval(() => {
  if (!isShuttingDown) {
    void runDeliveryRecoveryScheduler();
  }
}, 5_000);

registerGracefulShutdown(async () => {
  logger.info(`Received Graceful shutdown starting...`);
  clearInterval(recoveryInterval);
  await pool.end();
}, isShuttingDown);
