import { Router } from "express";
import multer from "multer";
import { permissions } from "../../config/permissions.js";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validate } from "../../middleware/validate.js";
import { secureUpload, uploadPolicies } from "../../security/upload-security.js";
import {
  createEvidence,
  getEvidenceDetails,
  listCaseEvidence,
  searchEvidence,
  transferEvidence,
  updateEvidence,
  uploadEvidenceFile
} from "./evidence.controller.js";
import {
  caseEvidenceParamsSchema,
  createEvidenceSchema,
  evidenceParamsSchema,
  evidenceSearchSchema,
  transferEvidenceSchema,
  updateEvidenceSchema
} from "./evidence.schemas.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: uploadPolicies.evidence.maxBytes
  }
});

export const evidenceRouter = Router();

evidenceRouter.use(authenticate);

evidenceRouter.get("/", authorize([permissions.CASES_READ]), validate(evidenceSearchSchema), searchEvidence);
evidenceRouter.post("/", authorize([permissions.CASES_MANAGE]), validate(createEvidenceSchema), createEvidence);
evidenceRouter.get("/case/:caseId", authorize([permissions.CASES_READ]), validate(caseEvidenceParamsSchema), listCaseEvidence);
evidenceRouter.get("/:evidenceId", authorize([permissions.CASES_READ]), validate(evidenceParamsSchema), getEvidenceDetails);
evidenceRouter.patch(
  "/:evidenceId",
  authorize([permissions.CASES_MANAGE]),
  validate(updateEvidenceSchema),
  updateEvidence
);
evidenceRouter.post(
  "/:evidenceId/files",
  authorize([permissions.CASES_MANAGE]),
  validate(evidenceParamsSchema),
  upload.single("file"),
  secureUpload("evidence"),
  uploadEvidenceFile
);
evidenceRouter.post(
  "/:evidenceId/transfers",
  authorize([permissions.CASES_MANAGE]),
  validate(transferEvidenceSchema),
  transferEvidence
);
