import express from "express";
import { errorHandler } from "./middlewares/error-handler";
import { notFound } from "./middlewares/not-found";

export function createApp() {
  const app = express();

  app.use(express.json());

  // error and notFound middleware
  app.use(errorHandler);
  app.use(notFound);

  return app;
}
