import express, { Request } from "express";
import { errorHandler } from "./middlewares/error-handler";
import { notFound } from "./middlewares/not-found";
import { apiRouters } from "./routes";
import cookieParser from "cookie-parser";
import { buildOpenApiDoc } from "./openapi/generate";
import { apiReference, Scalar } from "@scalar/express-api-reference";
import swaggerUi from "swagger-ui-express";

export function createApp() {
  const app = express();

  app.use(cookieParser());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Scalar
  const doc = buildOpenApiDoc();
  app.get("/openapi.json", (_req, res) => res.json(doc));
  app.use(
    "/docs",
    Scalar({
      url: "/openapi.json",
      // content: doc,
      customFetch: (
        input: string | URL | globalThis.Request,
        init?: RequestInit,
      ) => {
        const csrfMatch = document.cookie.match(/(?:^|;\s*)csrf_token=([^;]*)/);

        const headers = new Headers(
          input instanceof Request ? input.headers : undefined,
        );

        if (init?.headers) {
          new Headers(init.headers).forEach((value, key) => {
            headers.set(key, value);
          });
        }

        if (csrfMatch) {
          headers.set("x-csrf-token", decodeURIComponent(csrfMatch[1]));
        }

        return fetch(input, {
          ...init,
          headers,
          credentials: "include",
        });
      },
    }),
  );

  // app.use(
  //   "/docs",
  //   Scalar({
  //     content: doc,
  //     customFetch: `(input, init) => {
  //     const csrfMatch = document.cookie.match(/(?:^|;\\s*)csrf_token=([^;]*)/);
  //     const headers = new Headers(input instanceof Request ? input.headers : undefined);

  //     if (init?.headers) {
  //       new Headers(init.headers).forEach((value, key) => {
  //         headers.set(key, value);
  //       });
  //     }

  //     if (csrfMatch) {
  //       headers.set("x-csrf-token", decodeURIComponent(csrfMatch[1]));
  //     }

  //     return fetch(input, {
  //       ...init,
  //       headers,
  //       credentials: "include",
  //     });
  //   }`,
  //   }),
  // );

  // swagger
  app.use("/swagger-docs", swaggerUi.serve, swaggerUi.setup(doc));

  //
  app.use("/api/v1", apiRouters);

  // error and notFound middleware
  app.use(errorHandler);
  app.use(notFound);

  return app;
}
