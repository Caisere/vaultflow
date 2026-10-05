import { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";

export const registry = new OpenAPIRegistry();

registry.registerComponent("securitySchemes", "accessCookie", {
  type: "apiKey",
  in: "cookie",
  name: "access_token",
});

registry.registerComponent("securitySchemes", "refreshCookie", {
  type: "apiKey",
  in: "cookie",
  name: "refresh_token",
});

registry.registerComponent("securitySchemes", "csrfCookie", {
  type: "apiKey",
  in: "cookie",
  name: "csrf_token",
});

// registry.registerComponent("securitySchemes", "refreshCookie", {
//   type: "apiKey",
//   in: "cookie",
//   name: "refresh_token",
// });
