import { Router } from "express";
import { permissions } from "../../config/permissions.js";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validate } from "../../middleware/validate.js";
import {
  exportReport,
  generateCourtPackage,
  generateReport,
  getReport,
  listReports
} from "./report.controller.js";
import {
  exportReportSchema,
  generateReportSchema,
  reportParamsSchema,
  reportSearchSchema
} from "./report.schemas.js";

export const reportRouter = Router();

reportRouter.use(authenticate);
reportRouter.get("/", authorize([permissions.CASES_READ]), validate(reportSearchSchema), listReports);
reportRouter.post("/", authorize([permissions.CASES_MANAGE]), validate(generateReportSchema), generateReport);
reportRouter.post("/court-package", authorize([permissions.CASES_MANAGE]), validate(generateReportSchema), generateCourtPackage);
reportRouter.get("/:id", authorize([permissions.CASES_READ]), validate(reportParamsSchema), getReport);
reportRouter.post("/:id/exports", authorize([permissions.CASES_MANAGE]), validate(exportReportSchema), exportReport);
