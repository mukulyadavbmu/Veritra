import type { Request, RequestHandler } from "express";
import { caseAccess } from "../../security/case-access.service.js";
import { ReportService } from "./report.service.js";

const service = new ReportService();

function actorFromRequest(req: Request) {
  return {
    userId: req.user?.id ?? "",
    ipAddress: req.ip,
    userAgent: req.get("user-agent")
  };
}

export const listReports: RequestHandler = async (req, res, next) => {
  try {
    return res.status(200).json({
      ...(await service.list({
        caseId: req.query.caseId?.toString(),
        reportType: req.query.reportType?.toString()
      }, req.user!, req.query))
    });
  } catch (error) {
    return next(error);
  }
};

export const getReport: RequestHandler = async (req, res, next) => {
  try {
    const report = await service.get(String(req.params.id));
    if (report) await caseAccess.assertCanAccessInternalCaseId(report.caseId, req.user);
    return res.status(200).json({ data: report });
  } catch (error) {
    return next(error);
  }
};

export const generateReport: RequestHandler = async (req, res, next) => {
  try {
    await caseAccess.assertCanAccessPublicCaseId(String(req.body.caseId), req.user);
    return res.status(201).json({ data: await service.generate(req.body, actorFromRequest(req)) });
  } catch (error) {
    return next(error);
  }
};

export const generateCourtPackage: RequestHandler = async (req, res, next) => {
  try {
    await caseAccess.assertCanAccessPublicCaseId(String(req.body.caseId), req.user);
    return res.status(201).json({
      data: await service.generate(
        { caseId: req.body.caseId, reportType: "COURT_SUBMISSION_PACKAGE" },
        actorFromRequest(req)
      )
    });
  } catch (error) {
    return next(error);
  }
};

export const exportReport: RequestHandler = async (req, res, next) => {
  try {
    const report = await service.get(String(req.params.id));
    if (report) await caseAccess.assertCanAccessInternalCaseId(report.caseId, req.user);
    return res.status(201).json({
      data: await service.export(String(req.params.id), req.body.format, actorFromRequest(req))
    });
  } catch (error) {
    return next(error);
  }
};
