import { Router } from "express";
import { permissions } from "../../config/permissions.js";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validate } from "../../middleware/validate.js";
import {
  attachPublicReport,
  createPublicSearch,
  generatePublicReport,
  getPublicReport,
  getPublicSearch,
  listPublicSearches,
  reviewPublicResult
} from "./public-intelligence.controller.js";
import {
  attachPublicReportSchema,
  createPublicSearchSchema,
  generatePublicReportSchema,
  publicReportParamsSchema,
  publicSearchParamsSchema,
  reviewPublicResultSchema
} from "./public-intelligence.schemas.js";

export const publicIntelligenceRouter = Router();

publicIntelligenceRouter.use(authenticate);
publicIntelligenceRouter.get("/", authorize([permissions.INTELLIGENCE_READ]), listPublicSearches);
publicIntelligenceRouter.post("/", authorize([permissions.INTELLIGENCE_READ]), validate(createPublicSearchSchema), createPublicSearch);
publicIntelligenceRouter.patch("/results/:resultId/review", authorize([permissions.INTELLIGENCE_READ]), validate(reviewPublicResultSchema), reviewPublicResult);
publicIntelligenceRouter.get("/reports/:reportId", authorize([permissions.INTELLIGENCE_READ]), validate(publicReportParamsSchema), getPublicReport);
publicIntelligenceRouter.post("/reports/:reportId/attach", authorize([permissions.INTELLIGENCE_READ]), validate(attachPublicReportSchema), attachPublicReport);
publicIntelligenceRouter.get("/:id", authorize([permissions.INTELLIGENCE_READ]), validate(publicSearchParamsSchema), getPublicSearch);
publicIntelligenceRouter.post("/:id/reports", authorize([permissions.INTELLIGENCE_READ]), validate(generatePublicReportSchema), generatePublicReport);
