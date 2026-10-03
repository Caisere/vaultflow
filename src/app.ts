import express from "express";
import { errorHandler } from "./middlewares/error-handler";
import { notFound } from "./middlewares/not-found";
import { apiRouters } from "./routes";
import cookieParser from "cookie-parser";
import { buildOpenApiDoc } from "./openapi/generate";
import { apiReference } from "@scalar/express-api-reference";
import swaggerUi from "swagger-ui-express";

export function createApp() {
  const app = express();

  app.use(cookieParser());
  app.use(express.json());

  // Scalar
  const doc = buildOpenApiDoc();
  app.get("/openapi.json", (_req, res) => res.json(doc));
  app.use("/docs", apiReference({ url: "/openapi.json" }));

  // swagger
  app.use("/swagger-docs", swaggerUi.serve, swaggerUi.setup(doc));

  //
  app.use("/api/v1", apiRouters);

  // error and notFound middleware
  app.use(errorHandler);
  app.use(notFound);

  return app;
}
