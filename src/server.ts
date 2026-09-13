import { createApp } from "./app";
import { env } from "./config/env";
import { logger } from "./lib/logger";

function serverStartUp(): void {
  const app = createApp();

  app.listen(env.port, () => {
    logger.info(`Server is now running on PORT http://localhost:${env.port}`);
  });
}

serverStartUp();
