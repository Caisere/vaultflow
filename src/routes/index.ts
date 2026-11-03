import { Router } from "express";
import { healthCheck } from "./health.route";
import { authRouters } from "./auth.routes";
import { merchantRouters } from "./merchant.routes";
import { publicTransactionRouters } from "./transaction.routes";

export const apiRouters = Router();

apiRouters.use(healthCheck);

// authentication routes
apiRouters.use("/auth", authRouters);

// merchant routes
apiRouters.use("/merchants", merchantRouters);
apiRouters.use("/transactions", publicTransactionRouters);
