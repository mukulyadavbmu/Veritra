import { Router } from "express";
import { permissions } from "../../config/permissions.js";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { cases, crime, investigations, officers, overview, refreshAnalytics } from "./analytics.controller.js";

export const analyticsRouter = Router();

analyticsRouter.use(authenticate);
analyticsRouter.get("/overview", authorize([permissions.CASES_READ]), overview);
analyticsRouter.get("/cases", authorize([permissions.CASES_READ]), cases);
analyticsRouter.get("/officers", authorize([permissions.CASES_READ]), officers);
analyticsRouter.get("/investigations", authorize([permissions.CASES_READ]), investigations);
analyticsRouter.get("/crime", authorize([permissions.CASES_READ]), crime);
analyticsRouter.post("/refresh", authorize([permissions.CASES_MANAGE]), refreshAnalytics);
