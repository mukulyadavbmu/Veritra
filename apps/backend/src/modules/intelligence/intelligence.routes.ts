import { Router } from "express";
import { permissions } from "../../config/permissions.js";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validate } from "../../middleware/validate.js";
import {
  buildIntelligence,
  getCaseLinks,
  getEntityById,
  getGraphForCase,
  getRecommendations,
  listIntelligenceEntities,
  getSimilarCases
} from "./intelligence.controller.js";
import {
  caseIntelligenceParamsSchema,
  entityParamsSchema
} from "./intelligence.schemas.js";
import { publicIntelligenceRouter } from "../public-intelligence/public-intelligence.routes.js";

export const intelligenceRouter = Router();

intelligenceRouter.use(authenticate);
intelligenceRouter.use("/public", publicIntelligenceRouter);

// Case-scoped intelligence endpoints
intelligenceRouter.post(
  "/cases/:caseId/build",
  authorize([permissions.INTELLIGENCE_READ]),
  validate(caseIntelligenceParamsSchema),
  buildIntelligence
);

intelligenceRouter.get(
  "/cases/:caseId/similar",
  authorize([permissions.INTELLIGENCE_READ]),
  validate(caseIntelligenceParamsSchema),
  getSimilarCases
);

intelligenceRouter.get(
  "/cases/:caseId/links",
  authorize([permissions.INTELLIGENCE_READ]),
  validate(caseIntelligenceParamsSchema),
  getCaseLinks
);

intelligenceRouter.get(
  "/cases/:caseId/graph",
  authorize([permissions.INTELLIGENCE_READ]),
  validate(caseIntelligenceParamsSchema),
  getGraphForCase
);

intelligenceRouter.get(
  "/cases/:caseId/recommendations",
  authorize([permissions.INTELLIGENCE_READ]),
  validate(caseIntelligenceParamsSchema),
  getRecommendations
);

// Entity explorer endpoint
intelligenceRouter.get(
  "/entities",
  authorize([permissions.INTELLIGENCE_READ]),
  listIntelligenceEntities
);

intelligenceRouter.get(
  "/entities/:entityId",
  authorize([permissions.INTELLIGENCE_READ]),
  validate(entityParamsSchema),
  getEntityById
);
