import type { RequestHandler } from "express";
import { Router } from "express";
import multer from "multer";
import { permissions } from "../../config/permissions.js";
import { AppError } from "../../errors/app-error.js";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validate } from "../../middleware/validate.js";
import { secureUpload, uploadPolicies } from "../../security/upload-security.js";
import { PortalService } from "../portal/portal.service.js";
import {
  addLead,
  addSighting,
  attachLeadEvidence,
  createMissingPerson,
  getMissingPerson,
  listCaseMissingPersons,
  listMissingPersons,
  portalListMissingPersons,
  portalSubmitLead,
  portalSubmitSighting,
  updateLead,
  updateMissingPerson,
  type MissingPortalRequest
} from "./missing-person.controller.js";
import {
  caseParamsSchema,
  createLeadSchema,
  createMissingPersonSchema,
  createSightingSchema,
  leadParamsSchema,
  missingPersonParamsSchema,
  portalSightingSchema,
  portalSubmissionSchema,
  updateLeadSchema,
  updateMissingPersonSchema
} from "./missing-person.schemas.js";

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: uploadPolicies.missingPersonLead.maxBytes } });
const portalService = new PortalService();

const authenticatePortal: RequestHandler = async (req, _res, next) => {
  const header = req.header("authorization");
  const token = header?.startsWith("Bearer ") ? header.slice(7) : undefined;
  if (!token) return next(new AppError(401, "PORTAL_AUTH_REQUIRED", "Portal token is required."));
  try {
    const access = await portalService.requireToken(token);
    (req as MissingPortalRequest).portalUser = { id: access.portalUser.id, caseId: access.portalUser.caseId, email: access.portalUser.email };
    return next();
  } catch (error) {
    return next(error);
  }
};

export const missingPersonRouter = Router();

missingPersonRouter.get("/portal", authenticatePortal, portalListMissingPersons);
missingPersonRouter.post("/portal/:id/leads", authenticatePortal, validate(portalSubmissionSchema), portalSubmitLead);
missingPersonRouter.post("/portal/:id/sightings", authenticatePortal, validate(portalSightingSchema), portalSubmitSighting);

missingPersonRouter.use(authenticate);
missingPersonRouter.get("/", authorize([permissions.CASES_READ]), listMissingPersons);
missingPersonRouter.post("/", authorize([permissions.CASES_MANAGE]), validate(createMissingPersonSchema), createMissingPerson);
missingPersonRouter.get("/case/:caseId", authorize([permissions.CASES_READ]), validate(caseParamsSchema), listCaseMissingPersons);
missingPersonRouter.get("/:id", authorize([permissions.CASES_READ]), validate(missingPersonParamsSchema), getMissingPerson);
missingPersonRouter.patch("/:id", authorize([permissions.CASES_MANAGE]), validate(updateMissingPersonSchema), updateMissingPerson);
missingPersonRouter.post("/:id/leads", authorize([permissions.CASES_MANAGE]), validate(createLeadSchema), addLead);
missingPersonRouter.patch("/:id/leads/:leadId", authorize([permissions.CASES_MANAGE]), validate(updateLeadSchema), updateLead);
missingPersonRouter.post("/:id/leads/:leadId/evidence", authorize([permissions.CASES_MANAGE]), validate(leadParamsSchema), upload.single("file"), secureUpload("missingPersonLead"), attachLeadEvidence);
missingPersonRouter.post("/:id/sightings", authorize([permissions.CASES_MANAGE]), validate(createSightingSchema), addSighting);
