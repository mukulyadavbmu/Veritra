import type { Request, RequestHandler } from "express";
import { PublicIntelligenceService } from "./public-intelligence.service.js";

const service = new PublicIntelligenceService();

function actorFromRequest(req: Request) {
  return {
    userId: req.user?.id,
    ipAddress: req.ip,
    userAgent: req.get("user-agent")
  };
}

export const listPublicSearches: RequestHandler = async (req, res, next) => {
  try {
    return res.status(200).json({ data: await service.list(req.user!, req.query.caseId?.toString()) });
  } catch (error) {
    return next(error);
  }
};

export const createPublicSearch: RequestHandler = async (req, res, next) => {
  try {
    return res.status(201).json({ data: await service.create(req.body, req.user!, actorFromRequest(req)) });
  } catch (error) {
    return next(error);
  }
};

export const getPublicSearch: RequestHandler = async (req, res, next) => {
  try {
    return res.status(200).json({ data: await service.get(String(req.params.id), req.user!) });
  } catch (error) {
    return next(error);
  }
};

export const reviewPublicResult: RequestHandler = async (req, res, next) => {
  try {
    return res.status(200).json({
      data: await service.reviewResult(String(req.params.resultId), req.body, req.user!, actorFromRequest(req))
    });
  } catch (error) {
    return next(error);
  }
};

export const generatePublicReport: RequestHandler = async (req, res, next) => {
  try {
    return res.status(201).json({
      data: await service.generateReport(String(req.params.id), req.user!, actorFromRequest(req))
    });
  } catch (error) {
    return next(error);
  }
};

export const getPublicReport: RequestHandler = async (req, res, next) => {
  try {
    return res.status(200).json({ data: await service.getReport(String(req.params.reportId), req.user!) });
  } catch (error) {
    return next(error);
  }
};

export const attachPublicReport: RequestHandler = async (req, res, next) => {
  try {
    return res.status(200).json({
      data: await service.attachReport(String(req.params.reportId), req.body.caseId, req.user!, actorFromRequest(req))
    });
  } catch (error) {
    return next(error);
  }
};
