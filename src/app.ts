import express from "express";
import { errorHandler } from "./middlewares/error-handler";
import { notFound } from "./middlewares/not-found";
import { apiRouters } from "./routes";

export function createApp() {
  const app = express();

  app.use(express.json());

  //
  app.use("/api/v1", apiRouters);

  // error and notFound middleware
  app.use(errorHandler);
  app.use(notFound);

  return app;
}
