import { logger } from "../lib/logger";
import { publishPendingOutboxEvents } from "../queues/wehbook.outbox.event.queue";

let isPublishing = false;

async function startOutboxPublisher() {
  // Run immediately on startup.
  await publishPendingOutboxEvents();

  // Then run every 3 seconds.
  setInterval(async () => {
    if (isPublishing) return;

    isPublishing = true;
    logger.info("Continuous running");
    try {
      await publishPendingOutboxEvents();
    } catch (error) {
      console.error(error);
    } finally {
      isPublishing = false;
    }
  }, 3000);
}

startOutboxPublisher();

logger.info("outbox-publisher started");

// setInterval(async () => {
//   if (isPublishing) return;

//   isPublishing = true;

//   try {
//     const count = await publishPendingOutboxEvents();

//     if (count === undefined) {
//       logger.info(`No Outbox events to be published`);
//       return;
//     }

//     if (count > 0) {
//       logger.info(`Published ${count} outbox events`);
//     }
//   } catch (error) {
//     logger.error(error, "Outbox publishing failed:");
//   } finally {
//     isPublishing = false;
//   }
// }, 3000);
