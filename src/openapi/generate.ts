import { OpenApiGeneratorV31 } from "@asteasolutions/zod-to-openapi";
import { registry } from "./registry";
import "./auth/auth.docs";
import "./health/health.docs";
import "./merchant/merchant.docs";
import "./apikey/apikey.docs";
import "./transaction/transaction.docs";
import { env } from "../config/env";

export function buildOpenApiDoc() {
  return new OpenApiGeneratorV31(registry.definitions).generateDocument({
    openapi: "3.1.0",
    info: {
      title: "Vaultflow",
      version: "1.0.0",
      description: "A financial transaction & risk monitoring platform",
    },
    servers: [{ url: env.api_url ?? "http://localhost:5500" }],
  });
}
