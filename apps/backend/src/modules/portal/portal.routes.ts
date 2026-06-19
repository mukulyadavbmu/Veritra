import type { RequestHandler } from "express";
import { Router } from "express";
import multer from "multer";
import { permissions } from "../../config/permissions.js";
import { AppError } from "../../errors/app-error.js";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validate } from "../../middleware/validate.js";
import { secureUpload, uploadPolicies } from "../../security/upload-security.js";
import {
  contactInvestigator,
  createPortalAppointment,
  createPortalDocumentRequest,
  grantPortalAccess,
  listCasePortalUsers,
  markPortalNotificationRead,
  portalAppointments,
  portalDashboard,
  portalDocumentRequests,
  portalLogin,
  portalNotifications,
  revokePortalAccess,
  sendPortalNotice,
  uploadPortalDocument,
  type PortalRequest
} from "./portal.controller.js";
import {
  casePortalParamsSchema,
  contactInvestigatorSchema,
  createAppointmentSchema,
  createDocumentRequestSchema,
  grantPortalAccessSchema,
  portalIdParamsSchema,
  portalLoginSchema,
  sendNoticeSchema
} from "./portal.schemas.js";
import { PortalService } from "./portal.service.js";

const service = new PortalService();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: uploadPolicies.portalDocument.maxBytes }
});

const authenticatePortal: RequestHandler = async (req, _res, next) => {
  const header = req.header("authorization");
  const token = header?.startsWith("Bearer ") ? header.slice(7) : undefined;
  if (!token) return next(new AppError(401, "PORTAL_AUTH_REQUIRED", "Portal token is required."));

  try {
    const access = await service.requireToken(token);
    (req as PortalRequest).portalUser = {
      id: access.portalUser.id,
      caseId: access.portalUser.caseId
    };
    return next();
  } catch (error) {
    return next(error);
  }
};

export const portalRouter = Router();

portalRouter.post("/login", validate(portalLoginSchema), portalLogin);

portalRouter.get("/me", authenticatePortal, portalDashboard);
portalRouter.get("/appointments", authenticatePortal, portalAppointments);
portalRouter.get("/document-requests", authenticatePortal, portalDocumentRequests);
portalRouter.post(
  "/document-requests/:id/upload",
  authenticatePortal,
  validate(portalIdParamsSchema),
  upload.single("file"),
  secureUpload("portalDocument"),
  uploadPortalDocument
);
portalRouter.get("/notifications", authenticatePortal, portalNotifications);
portalRouter.post("/notifications/:id/read", authenticatePortal, validate(portalIdParamsSchema), markPortalNotificationRead);
portalRouter.post("/contact", authenticatePortal, validate(contactInvestigatorSchema), contactInvestigator);

portalRouter.use("/manage", authenticate);
portalRouter.get(
  "/manage/cases/:caseId/users",
  authorize([permissions.CASES_READ]),
  validate(casePortalParamsSchema),
  listCasePortalUsers
);
portalRouter.post("/manage/access", authorize([permissions.CASES_MANAGE]), validate(grantPortalAccessSchema), grantPortalAccess);
portalRouter.patch("/manage/users/:id/revoke", authorize([permissions.CASES_MANAGE]), validate(portalIdParamsSchema), revokePortalAccess);
portalRouter.post("/manage/appointments", authorize([permissions.CASES_MANAGE]), validate(createAppointmentSchema), createPortalAppointment);
portalRouter.post(
  "/manage/document-requests",
  authorize([permissions.CASES_MANAGE]),
  validate(createDocumentRequestSchema),
  createPortalDocumentRequest
);
portalRouter.post("/manage/notices", authorize([permissions.CASES_MANAGE]), validate(sendNoticeSchema), sendPortalNotice);
