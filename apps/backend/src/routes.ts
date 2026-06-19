import { Router } from "express";
import { authRouter } from "./modules/auth/auth.routes.js";
import { analyticsRouter } from "./modules/analytics/analytics.routes.js";
import { caseRouter } from "./modules/cases/case.routes.js";
import { crimeSceneRouter } from "./modules/crime-scenes/crime-scene.routes.js";
import { evidenceRouter } from "./modules/evidence/evidence.routes.js";
import { healthRouter } from "./modules/health/health.routes.js";
import { intelligenceRouter } from "./modules/intelligence/intelligence.routes.js";
import { missingPersonRouter } from "./modules/missing-persons/missing-person.routes.js";
import { portalRouter } from "./modules/portal/portal.routes.js";
import { reportRouter } from "./modules/reports/report.routes.js";
import { userRouter } from "./modules/users/user.routes.js";

export const apiRouter = Router();

apiRouter.use("/health", healthRouter);
apiRouter.use("/analytics", analyticsRouter);
apiRouter.use("/auth", authRouter);
apiRouter.use("/cases", caseRouter);
apiRouter.use("/crime-scenes", crimeSceneRouter);
apiRouter.use("/evidence", evidenceRouter);
apiRouter.use("/intelligence", intelligenceRouter);
apiRouter.use("/missing-persons", missingPersonRouter);
apiRouter.use("/portal", portalRouter);
apiRouter.use("/reports", reportRouter);
apiRouter.use("/users", userRouter);
