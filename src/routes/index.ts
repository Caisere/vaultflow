import { Router } from "express";
import { healthCheck } from "./health.route";

export const apiRouters = Router();

apiRouters.use(healthCheck);
