import type { Request, RequestHandler } from "express";
import { caseAccess } from "../../security/case-access.service.js";
import { CaseService } from "./case.service.js";

const service = new CaseService();

function actorFromRequest(req: Request) {
  return {
    userId: req.user?.id ?? "",
    ipAddress: req.ip,
    userAgent: req.get("user-agent")
  };
}

export const listCases: RequestHandler = async (req, res, next) => {
  try {
    const cases = await service.listCases(req.user!, req.query);
    return res.status(200).json(cases);
  } catch (error) {
    return next(error);
  }
};

export const createCase: RequestHandler = async (req, res, next) => {
  try {
    const created = await service.createCase(req.body, actorFromRequest(req));
    return res.status(201).json({ data: created });
  } catch (error) {
    return next(error);
  }
};

export const detectDuplicateComplaints: RequestHandler = async (req, res, next) => {
  try {
    return res.status(200).json({ data: await service.detectDuplicateComplaints(req.body) });
  } catch (error) {
    return next(error);
  }
};

export const suggestSimilarCases: RequestHandler = async (req, res, next) => {
  try {
    return res.status(200).json({ data: await service.suggestSimilarCases(req.body) });
  } catch (error) {
    return next(error);
  }
};

export const updateCase: RequestHandler = async (req, res, next) => {
  try {
    await caseAccess.assertCanAccessPublicCaseId(String(req.params.caseId), req.user);
    const updated = await service.updateCase(String(req.params.caseId), req.body, actorFromRequest(req));
    return res.status(200).json({ data: updated });
  } catch (error) {
    return next(error);
  }
};

export const getCaseWorkspaceShell: RequestHandler = async (req, res, next) => {
  try {
    const workspace = await service.getWorkspaceShell(String(req.params.caseId), req.user!);
    return res.status(200).json({ data: workspace });
  } catch (error) {
    return next(error);
  }
};

export const listSuspects: RequestHandler = async (req, res, next) => {
  try {
    await caseAccess.assertCanAccessPublicCaseId(String(req.params.caseId), req.user);
    return res.status(200).json({ data: await service.listSuspects(String(req.params.caseId)) });
  } catch (error) {
    return next(error);
  }
};

export const addSuspect: RequestHandler = async (req, res, next) => {
  try {
    await caseAccess.assertCanAccessPublicCaseId(String(req.params.caseId), req.user);
    return res.status(201).json({
      data: await service.addSuspect(String(req.params.caseId), req.body, actorFromRequest(req))
    });
  } catch (error) {
    return next(error);
  }
};

export const updateSuspect: RequestHandler = async (req, res, next) => {
  try {
    await caseAccess.assertCanAccessPublicCaseId(String(req.params.caseId), req.user);
    return res.status(200).json({
      data: await service.updateSuspect(String(req.params.caseId), String(req.params.id), req.body, actorFromRequest(req))
    });
  } catch (error) {
    return next(error);
  }
};

export const listWitnesses: RequestHandler = async (req, res, next) => {
  try {
    await caseAccess.assertCanAccessPublicCaseId(String(req.params.caseId), req.user);
    return res.status(200).json({ data: await service.listWitnesses(String(req.params.caseId)) });
  } catch (error) {
    return next(error);
  }
};

export const addWitness: RequestHandler = async (req, res, next) => {
  try {
    await caseAccess.assertCanAccessPublicCaseId(String(req.params.caseId), req.user);
    return res.status(201).json({
      data: await service.addWitness(String(req.params.caseId), req.body, actorFromRequest(req))
    });
  } catch (error) {
    return next(error);
  }
};

export const updateWitness: RequestHandler = async (req, res, next) => {
  try {
    await caseAccess.assertCanAccessPublicCaseId(String(req.params.caseId), req.user);
    return res.status(200).json({
      data: await service.updateWitness(String(req.params.caseId), String(req.params.id), req.body, actorFromRequest(req))
    });
  } catch (error) {
    return next(error);
  }
};

export const listVictims: RequestHandler = async (req, res, next) => {
  try {
    await caseAccess.assertCanAccessPublicCaseId(String(req.params.caseId), req.user);
    return res.status(200).json({ data: await service.listVictims(String(req.params.caseId)) });
  } catch (error) {
    return next(error);
  }
};

export const addVictim: RequestHandler = async (req, res, next) => {
  try {
    await caseAccess.assertCanAccessPublicCaseId(String(req.params.caseId), req.user);
    return res.status(201).json({
      data: await service.addVictim(String(req.params.caseId), req.body, actorFromRequest(req))
    });
  } catch (error) {
    return next(error);
  }
};

export const updateVictim: RequestHandler = async (req, res, next) => {
  try {
    await caseAccess.assertCanAccessPublicCaseId(String(req.params.caseId), req.user);
    return res.status(200).json({
      data: await service.updateVictim(String(req.params.caseId), String(req.params.id), req.body, actorFromRequest(req))
    });
  } catch (error) {
    return next(error);
  }
};

export const listNotes: RequestHandler = async (req, res, next) => {
  try {
    await caseAccess.assertCanAccessPublicCaseId(String(req.params.caseId), req.user);
    return res.status(200).json({ data: await service.listNotes(String(req.params.caseId)) });
  } catch (error) {
    return next(error);
  }
};

export const addNote: RequestHandler = async (req, res, next) => {
  try {
    await caseAccess.assertCanAccessPublicCaseId(String(req.params.caseId), req.user);
    return res.status(201).json({
      data: await service.addNote(String(req.params.caseId), req.body, actorFromRequest(req))
    });
  } catch (error) {
    return next(error);
  }
};

export const updateNote: RequestHandler = async (req, res, next) => {
  try {
    await caseAccess.assertCanAccessPublicCaseId(String(req.params.caseId), req.user);
    return res.status(200).json({
      data: await service.updateNote(String(req.params.caseId), String(req.params.id), req.body, actorFromRequest(req))
    });
  } catch (error) {
    return next(error);
  }
};

export const listTasks: RequestHandler = async (req, res, next) => {
  try {
    await caseAccess.assertCanAccessPublicCaseId(String(req.params.caseId), req.user);
    return res.status(200).json({ data: await service.listTasks(String(req.params.caseId)) });
  } catch (error) {
    return next(error);
  }
};

export const createFirRecord: RequestHandler = async (req, res, next) => {
  try {
    await caseAccess.assertCanAccessPublicCaseId(String(req.params.caseId), req.user);
    return res.status(201).json({
      data: await service.createFirRecord(String(req.params.caseId), req.body, req.file, actorFromRequest(req))
    });
  } catch (error) {
    return next(error);
  }
};

export const listAttachments: RequestHandler = async (req, res, next) => {
  try {
    await caseAccess.assertCanAccessPublicCaseId(String(req.params.caseId), req.user);
    return res.status(200).json({ data: await service.listAttachments(String(req.params.caseId)) });
  } catch (error) {
    return next(error);
  }
};

export const addAttachment: RequestHandler = async (req, res, next) => {
  try {
    await caseAccess.assertCanAccessPublicCaseId(String(req.params.caseId), req.user);
    if (!req.file) {
      return res.status(400).json({ error: { code: "FILE_REQUIRED", message: "Attachment file is required." } });
    }
    return res.status(201).json({
      data: await service.addAttachment(String(req.params.caseId), req.body, req.file, actorFromRequest(req))
    });
  } catch (error) {
    return next(error);
  }
};

export const addManualTimelineEvent: RequestHandler = async (req, res, next) => {
  try {
    await caseAccess.assertCanAccessPublicCaseId(String(req.params.caseId), req.user);
    return res.status(201).json({
      data: await service.addManualTimelineEvent(String(req.params.caseId), req.body, actorFromRequest(req))
    });
  } catch (error) {
    return next(error);
  }
};

export const createTask: RequestHandler = async (req, res, next) => {
  try {
    await caseAccess.assertCanAccessPublicCaseId(String(req.params.caseId), req.user);
    return res.status(201).json({
      data: await service.createTask(String(req.params.caseId), req.body, actorFromRequest(req))
    });
  } catch (error) {
    return next(error);
  }
};

export const updateTask: RequestHandler = async (req, res, next) => {
  try {
    await caseAccess.assertCanAccessPublicCaseId(String(req.params.caseId), req.user);
    return res.status(200).json({
      data: await service.updateTask(String(req.params.caseId), String(req.params.id), req.body, actorFromRequest(req))
    });
  } catch (error) {
    return next(error);
  }
};

export const listTimeline: RequestHandler = async (req, res, next) => {
  try {
    return res.status(200).json(await service.listTimeline(String(req.params.caseId), req.user!, req.query));
  } catch (error) {
    return next(error);
  }
};

export const exportTimeline: RequestHandler = async (req, res, next) => {
  try {
    const format = String(req.query.format ?? "JSON").toUpperCase() === "PDF" ? "PDF" : "JSON";
    const exported = await service.exportTimeline(String(req.params.caseId), req.user!, format, actorFromRequest(req));
    res.setHeader("Content-Type", exported.contentType);
    res.setHeader("Content-Disposition", `attachment; filename="${exported.filename}"`);
    return res.status(200).send(exported.body);
  } catch (error) {
    return next(error);
  }
};

export const listAuditLogs: RequestHandler = async (req, res, next) => {
  try {
    return res.status(200).json(await service.listAuditLogs(String(req.params.caseId), req.user!, req.query));
  } catch (error) {
    return next(error);
  }
};
