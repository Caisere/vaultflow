import { Router } from "express";
import { healthCheck } from "./health.route";
import { authRouters } from "./auth.routes";

export const apiRouters = Router();

apiRouters.use(healthCheck);
apiRouters.use("/auth", authRouters);
