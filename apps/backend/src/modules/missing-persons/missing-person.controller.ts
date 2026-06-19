import type { Request, RequestHandler } from "express";
import { caseAccess } from "../../security/case-access.service.js";
import { MissingPersonService } from "./missing-person.service.js";

const service = new MissingPersonService();

export type MissingPortalRequest = Request & { portalUser?: { id: string; caseId: string; email?: string } };

function actorFromRequest(req: Request) {
  return { userId: req.user?.id, ipAddress: req.ip, userAgent: req.get("user-agent") };
}

export const listMissingPersons: RequestHandler = async (req, res, next) => {
  try { return res.status(200).json(await service.list(req.user!, req.query)); } catch (error) { return next(error); }
};

export const listCaseMissingPersons: RequestHandler = async (req, res, next) => {
  try { return res.status(200).json(await service.listByCase(String(req.params.caseId), req.user!, req.query)); } catch (error) { return next(error); }
};

export const getMissingPerson: RequestHandler = async (req, res, next) => {
  try {
    const person = await service.get(String(req.params.id));
    await caseAccess.assertCanAccessInternalCaseId(person.caseId, req.user);
    return res.status(200).json({ data: person });
  } catch (error) { return next(error); }
};

export const createMissingPerson: RequestHandler = async (req, res, next) => {
  try {
    await caseAccess.assertCanAccessPublicCaseId(String(req.body.caseId), req.user);
    return res.status(201).json({ data: await service.create(req.body, actorFromRequest(req)) });
  } catch (error) { return next(error); }
};

export const updateMissingPerson: RequestHandler = async (req, res, next) => {
  try {
    const person = await service.get(String(req.params.id));
    await caseAccess.assertCanAccessInternalCaseId(person.caseId, req.user);
    return res.status(200).json({ data: await service.update(String(req.params.id), req.body, actorFromRequest(req)) });
  } catch (error) { return next(error); }
};

export const addLead: RequestHandler = async (req, res, next) => {
  try {
    const person = await service.get(String(req.params.id));
    await caseAccess.assertCanAccessInternalCaseId(person.caseId, req.user);
    return res.status(201).json({ data: await service.addLead(String(req.params.id), req.body, actorFromRequest(req)) });
  } catch (error) { return next(error); }
};

export const updateLead: RequestHandler = async (req, res, next) => {
  try {
    const person = await service.get(String(req.params.id));
    await caseAccess.assertCanAccessInternalCaseId(person.caseId, req.user);
    return res.status(200).json({ data: await service.updateLead(String(req.params.id), String(req.params.leadId), req.body) });
  } catch (error) { return next(error); }
};

export const attachLeadEvidence: RequestHandler = async (req, res, next) => {
  try {
    const person = await service.get(String(req.params.id));
    await caseAccess.assertCanAccessInternalCaseId(person.caseId, req.user);
    return res.status(201).json({ data: await service.attachLeadEvidence(String(req.params.id), String(req.params.leadId), req.file, actorFromRequest(req)) });
  } catch (error) { return next(error); }
};

export const addSighting: RequestHandler = async (req, res, next) => {
  try {
    const person = await service.get(String(req.params.id));
    await caseAccess.assertCanAccessInternalCaseId(person.caseId, req.user);
    return res.status(201).json({ data: await service.addSighting(String(req.params.id), req.body, actorFromRequest(req)) });
  } catch (error) { return next(error); }
};

export const portalListMissingPersons: RequestHandler = async (req, res, next) => {
  try { return res.status(200).json({ data: await service.portalList((req as MissingPortalRequest).portalUser!) }); } catch (error) { return next(error); }
};

export const portalSubmitLead: RequestHandler = async (req, res, next) => {
  try { return res.status(201).json({ data: await service.portalLead((req as MissingPortalRequest).portalUser!, String(req.params.id), req.body) }); } catch (error) { return next(error); }
};

export const portalSubmitSighting: RequestHandler = async (req, res, next) => {
  try { return res.status(201).json({ data: await service.portalSighting((req as MissingPortalRequest).portalUser!, String(req.params.id), req.body) }); } catch (error) { return next(error); }
};
