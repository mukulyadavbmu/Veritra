import type { Request, RequestHandler } from "express";
import { AppError } from "../../errors/app-error.js";
import { caseAccess } from "../../security/case-access.service.js";
import { EvidenceService } from "./evidence.service.js";

const service = new EvidenceService();

function actorFromRequest(req: Request) {
  return {
    userId: req.user?.id ?? "",
    ipAddress: req.ip,
    userAgent: req.get("user-agent")
  };
}

export const searchEvidence: RequestHandler = async (req, res, next) => {
  try {
    const evidence = await service.search({
      caseId: req.query.caseId?.toString(),
      q: req.query.q?.toString(),
      evidenceType: req.query.evidenceType?.toString(),
      status: req.query.status?.toString()
    }, req.user!, req.query);
    return res.status(200).json(evidence);
  } catch (error) {
    return next(error);
  }
};

export const listCaseEvidence: RequestHandler = async (req, res, next) => {
  try {
    return res.status(200).json(await service.listByCase(String(req.params.caseId), req.user!, req.query));
  } catch (error) {
    return next(error);
  }
};

export const createEvidence: RequestHandler = async (req, res, next) => {
  try {
    await caseAccess.assertCanAccessPublicCaseId(String(req.body.caseId), req.user);
    return res.status(201).json({ data: await service.createEvidence(req.body, actorFromRequest(req)) });
  } catch (error) {
    return next(error);
  }
};

export const updateEvidence: RequestHandler = async (req, res, next) => {
  try {
    await service.getDetails(String(req.params.evidenceId), req.user!);
    return res.status(200).json({
      data: await service.updateEvidence(String(req.params.evidenceId), req.body, actorFromRequest(req))
    });
  } catch (error) {
    return next(error);
  }
};

export const getEvidenceDetails: RequestHandler = async (req, res, next) => {
  try {
    return res.status(200).json({ data: await service.getDetails(String(req.params.evidenceId), req.user!) });
  } catch (error) {
    return next(error);
  }
};

export const uploadEvidenceFile: RequestHandler = async (req, res, next) => {
  try {
    if (!req.file) {
      throw new AppError(400, "FILE_REQUIRED", "Evidence file is required.");
    }
    await service.getDetails(String(req.params.evidenceId), req.user!);
    return res.status(201).json({
      data: await service.uploadFile(String(req.params.evidenceId), req.file, actorFromRequest(req))
    });
  } catch (error) {
    return next(error);
  }
};

export const transferEvidence: RequestHandler = async (req, res, next) => {
  try {
    await service.getDetails(String(req.params.evidenceId), req.user!);
    return res.status(201).json({
      data: await service.transferEvidence(String(req.params.evidenceId), req.body, actorFromRequest(req))
    });
  } catch (error) {
    return next(error);
  }
};
