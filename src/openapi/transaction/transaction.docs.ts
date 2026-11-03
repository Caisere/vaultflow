import { registry } from "../registry";

registry.registerPath({
  method: "post",
  path: "api/v1/transactions",
  tags: ["Transactions"],
  security: [{ BearerAuth: [] }],
  summary: "",
  request: {},
  responses: {},
});
