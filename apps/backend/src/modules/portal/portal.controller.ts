import type { Request, RequestHandler } from "express";
import { AppError } from "../../errors/app-error.js";
import { PortalService } from "./portal.service.js";

const service = new PortalService();

export type PortalRequest = Request & {
  portalUser?: {
    id: string;
    caseId: string;
  };
};

function actorFromRequest(req: Request) {
  return {
    userId: req.user?.id,
    ipAddress: req.ip,
    userAgent: req.get("user-agent")
  };
}

function portalFromRequest(req: Request) {
  const portalUser = (req as PortalRequest).portalUser;
  if (!portalUser) throw new AppError(401, "PORTAL_AUTH_REQUIRED", "Portal authentication is required.");
  return portalUser;
}

export const portalLogin: RequestHandler = async (req, res, next) => {
  try {
    return res.status(200).json({ data: await service.login(req.body.token) });
  } catch (error) {
    return next(error);
  }
};

export const portalDashboard: RequestHandler = async (req, res, next) => {
  try {
    return res.status(200).json({ data: await service.getDashboard(portalFromRequest(req)) });
  } catch (error) {
    return next(error);
  }
};

export const portalAppointments: RequestHandler = async (req, res, next) => {
  try {
    return res.status(200).json({ data: await service.listAppointments(portalFromRequest(req)) });
  } catch (error) {
    return next(error);
  }
};

export const portalDocumentRequests: RequestHandler = async (req, res, next) => {
  try {
    return res.status(200).json({ data: await service.listDocumentRequests(portalFromRequest(req)) });
  } catch (error) {
    return next(error);
  }
};

export const portalNotifications: RequestHandler = async (req, res, next) => {
  try {
    return res.status(200).json({ data: await service.listNotifications(portalFromRequest(req)) });
  } catch (error) {
    return next(error);
  }
};

export const markPortalNotificationRead: RequestHandler = async (req, res, next) => {
  try {
    return res.status(200).json({ data: await service.markNotificationRead(portalFromRequest(req), String(req.params.id)) });
  } catch (error) {
    return next(error);
  }
};

export const uploadPortalDocument: RequestHandler = async (req, res, next) => {
  try {
    return res.status(201).json({
      data: await service.uploadDocument(portalFromRequest(req), String(req.params.id), req.file, actorFromRequest(req))
    });
  } catch (error) {
    return next(error);
  }
};

export const contactInvestigator: RequestHandler = async (req, res, next) => {
  try {
    return res.status(201).json({
      data: await service.contactInvestigator(portalFromRequest(req), req.body, actorFromRequest(req))
    });
  } catch (error) {
    return next(error);
  }
};

export const listCasePortalUsers: RequestHandler = async (req, res, next) => {
  try {
    return res.status(200).json({ data: await service.listCasePortalUsers(String(req.params.caseId)) });
  } catch (error) {
    return next(error);
  }
};

export const grantPortalAccess: RequestHandler = async (req, res, next) => {
  try {
    return res.status(201).json({ data: await service.grantAccess(req.body, actorFromRequest(req)) });
  } catch (error) {
    return next(error);
  }
};

export const revokePortalAccess: RequestHandler = async (req, res, next) => {
  try {
    return res.status(200).json({ data: await service.revokeAccess(String(req.params.id), actorFromRequest(req)) });
  } catch (error) {
    return next(error);
  }
};

export const createPortalAppointment: RequestHandler = async (req, res, next) => {
  try {
    return res.status(201).json({ data: await service.createAppointment(req.body, actorFromRequest(req)) });
  } catch (error) {
    return next(error);
  }
};

export const createPortalDocumentRequest: RequestHandler = async (req, res, next) => {
  try {
    return res.status(201).json({ data: await service.requestDocument(req.body, actorFromRequest(req)) });
  } catch (error) {
    return next(error);
  }
};

export const sendPortalNotice: RequestHandler = async (req, res, next) => {
  try {
    return res.status(201).json({ data: await service.sendNotice(req.body, actorFromRequest(req)) });
  } catch (error) {
    return next(error);
  }
};
