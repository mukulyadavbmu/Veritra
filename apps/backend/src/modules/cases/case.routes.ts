import { Router } from "express";
import multer from "multer";
import { permissions } from "../../config/permissions.js";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validate } from "../../middleware/validate.js";
import { secureUpload, uploadPolicies } from "../../security/upload-security.js";
import {
  addAttachment,
  addManualTimelineEvent,
  addNote,
  addSuspect,
  addVictim,
  addWitness,
  createCase,
  createFirRecord,
  createTask,
  detectDuplicateComplaints,
  exportTimeline,
  getCaseWorkspaceShell,
  listAttachments,
  listAuditLogs,
  listCases,
  listNotes,
  listSuspects,
  listTasks,
  listTimeline,
  listVictims,
  listWitnesses,
  suggestSimilarCases,
  updateCase,
  updateNote,
  updateSuspect,
  updateTask,
  updateVictim,
  updateWitness
} from "./case.controller.js";
import {
  caseParamsSchema,
  createAttachmentSchema,
  createCaseSchema,
  createFirSchema,
  createManualTimelineSchema,
  createNoteSchema,
  createSuspectSchema,
  createTaskSchema,
  createVictimSchema,
  createWitnessSchema,
  duplicateComplaintSchema,
  similarCaseSuggestionSchema,
  timelineExportSchema,
  updateCaseSchema,
  updateNoteSchema,
  updateSuspectSchema,
  updateTaskSchema,
  updateVictimSchema,
  updateWitnessSchema
} from "./case.schemas.js";

export const caseRouter = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: uploadPolicies.evidence.maxBytes }
});

caseRouter.use(authenticate);

caseRouter.get("/", authorize([permissions.CASES_READ]), listCases);
caseRouter.post("/intake/duplicates", authorize([permissions.CASES_READ]), validate(duplicateComplaintSchema), detectDuplicateComplaints);
caseRouter.post("/intake/similar", authorize([permissions.CASES_READ]), validate(similarCaseSuggestionSchema), suggestSimilarCases);
caseRouter.post("/", authorize([permissions.CASES_MANAGE]), validate(createCaseSchema), createCase);
caseRouter.patch("/:caseId", authorize([permissions.CASES_MANAGE]), validate(updateCaseSchema), updateCase);
caseRouter.get(
  "/:caseId/workspace",
  authorize([permissions.CASES_READ]),
  validate(caseParamsSchema),
  getCaseWorkspaceShell
);

caseRouter.get("/:caseId/suspects", authorize([permissions.CASES_READ]), validate(caseParamsSchema), listSuspects);
caseRouter.post("/:caseId/suspects", authorize([permissions.CASES_MANAGE]), validate(createSuspectSchema), addSuspect);
caseRouter.patch(
  "/:caseId/suspects/:id",
  authorize([permissions.CASES_MANAGE]),
  validate(updateSuspectSchema),
  updateSuspect
);

caseRouter.get("/:caseId/witnesses", authorize([permissions.CASES_READ]), validate(caseParamsSchema), listWitnesses);
caseRouter.post("/:caseId/witnesses", authorize([permissions.CASES_MANAGE]), validate(createWitnessSchema), addWitness);
caseRouter.patch(
  "/:caseId/witnesses/:id",
  authorize([permissions.CASES_MANAGE]),
  validate(updateWitnessSchema),
  updateWitness
);

caseRouter.get("/:caseId/victims", authorize([permissions.CASES_READ]), validate(caseParamsSchema), listVictims);
caseRouter.post("/:caseId/victims", authorize([permissions.CASES_MANAGE]), validate(createVictimSchema), addVictim);
caseRouter.patch(
  "/:caseId/victims/:id",
  authorize([permissions.CASES_MANAGE]),
  validate(updateVictimSchema),
  updateVictim
);

caseRouter.get("/:caseId/notes", authorize([permissions.CASES_READ]), validate(caseParamsSchema), listNotes);
caseRouter.post("/:caseId/notes", authorize([permissions.TIMELINE_WRITE]), validate(createNoteSchema), addNote);
caseRouter.patch("/:caseId/notes/:id", authorize([permissions.TIMELINE_WRITE]), validate(updateNoteSchema), updateNote);

caseRouter.get("/:caseId/tasks", authorize([permissions.CASES_READ]), validate(caseParamsSchema), listTasks);
caseRouter.post("/:caseId/tasks", authorize([permissions.CASES_MANAGE]), validate(createTaskSchema), createTask);
caseRouter.patch("/:caseId/tasks/:id", authorize([permissions.CASES_MANAGE]), validate(updateTaskSchema), updateTask);

caseRouter.post(
  "/:caseId/fir",
  authorize([permissions.CASES_MANAGE]),
  upload.single("file"),
  secureUpload("evidence"),
  validate(createFirSchema),
  createFirRecord
);
caseRouter.get("/:caseId/attachments", authorize([permissions.CASES_READ]), validate(caseParamsSchema), listAttachments);
caseRouter.post(
  "/:caseId/attachments",
  authorize([permissions.CASES_MANAGE]),
  upload.single("file"),
  secureUpload("evidence"),
  validate(createAttachmentSchema),
  addAttachment
);
caseRouter.post(
  "/:caseId/timeline",
  authorize([permissions.TIMELINE_WRITE]),
  validate(createManualTimelineSchema),
  addManualTimelineEvent
);
caseRouter.get("/:caseId/timeline", authorize([permissions.CASES_READ]), validate(caseParamsSchema), listTimeline);
caseRouter.get("/:caseId/timeline/export", authorize([permissions.CASES_READ]), validate(timelineExportSchema), exportTimeline);
caseRouter.get("/:caseId/audit-logs", authorize([permissions.CASES_READ]), validate(caseParamsSchema), listAuditLogs);
