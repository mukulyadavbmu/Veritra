import type { Request, RequestHandler } from "express";
import { caseAccess } from "../../security/case-access.service.js";
import { IntelligenceService } from "./intelligence.service.js";

const service = new IntelligenceService();

function actorFromRequest(req: Request) {
  return {
    userId: req.user?.id ?? "",
    ipAddress: req.ip,
    userAgent: req.get("user-agent")
  };
}

/** POST /api/v1/intelligence/cases/:caseId/build */
export const buildIntelligence: RequestHandler = async (req, res, next) => {
  try {
    await caseAccess.assertCanAccessPublicCaseId(String(req.params.caseId), req.user);
    const result = await service.buildIntelligenceForCase(
      String(req.params.caseId),
      actorFromRequest(req)
    );
    return res.status(200).json({ data: result });
  } catch (error) {
    return next(error);
  }
};

/** GET /api/v1/intelligence/cases/:caseId/similar */
export const getSimilarCases: RequestHandler = async (req, res, next) => {
  try {
    await caseAccess.assertCanAccessPublicCaseId(String(req.params.caseId), req.user);
    const result = await service.getSimilarCases(String(req.params.caseId));
    return res.status(200).json({ data: result });
  } catch (error) {
    return next(error);
  }
};

/** GET /api/v1/intelligence/cases/:caseId/links */
export const getCaseLinks: RequestHandler = async (req, res, next) => {
  try {
    await caseAccess.assertCanAccessPublicCaseId(String(req.params.caseId), req.user);
    const result = await service.getCaseLinks(String(req.params.caseId));
    return res.status(200).json({ data: result });
  } catch (error) {
    return next(error);
  }
};

/** GET /api/v1/intelligence/cases/:caseId/graph */
export const getGraphForCase: RequestHandler = async (req, res, next) => {
  try {
    await caseAccess.assertCanAccessPublicCaseId(String(req.params.caseId), req.user);
    const result = await service.getGraphForCase(String(req.params.caseId));
    return res.status(200).json({ data: result });
  } catch (error) {
    return next(error);
  }
};

/** GET /api/v1/intelligence/cases/:caseId/recommendations */
export const getRecommendations: RequestHandler = async (req, res, next) => {
  try {
    await caseAccess.assertCanAccessPublicCaseId(String(req.params.caseId), req.user);
    const result = await service.getRecommendations(String(req.params.caseId));
    return res.status(200).json({ data: result });
  } catch (error) {
    return next(error);
  }
};

/** GET /api/v1/intelligence/entities/:entityId */
export const getEntityById: RequestHandler = async (req, res, next) => {
  try {
    const result = await service.getEntityById(String(req.params.entityId));
    if (result?.links?.length) {
      const allowedLinks = [];
      for (const link of result.links) {
        try {
          await caseAccess.assertCanAccessInternalCaseId(link.caseId, req.user);
          allowedLinks.push(link);
        } catch {
          // Hide case links outside the user's case scope.
        }
      }
      return res.status(200).json({ data: { ...result, links: allowedLinks } });
    }
    return res.status(200).json({ data: result });
  } catch (error) {
    return next(error);
  }
};

/** GET /api/v1/intelligence/entities */
export const listIntelligenceEntities: RequestHandler = async (req, res, next) => {
  try {
    return res.status(200).json(await service.listEntities(req.user!, req.query));
  } catch (error) {
    return next(error);
  }
};
