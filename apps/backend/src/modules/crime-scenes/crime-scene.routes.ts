import { Router } from "express";
import multer from "multer";
import { permissions } from "../../config/permissions.js";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validate } from "../../middleware/validate.js";
import {
  completeSession,
  convertObservationToEvidence,
  convertPhotoToEvidence,
  convertVoiceNoteToEvidence,
  enqueueSync,
  getSession,
  listSessions,
  listSyncQueue,
  startSession,
  updateChecklistItem,
  updateSessionNotes,
  uploadPhoto,
  uploadVoiceNote
} from "./crime-scene.controller.js";
import {
  convertObservationSchema,
  convertPhotoSchema,
  convertVoiceNoteSchema,
  sessionParamsSchema,
  startSessionSchema,
  syncQueueSchema,
  updateChecklistItemSchema,
  updateSessionNotesSchema
} from "./crime-scene.schemas.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 }
});

export const crimeSceneRouter = Router();

crimeSceneRouter.use(authenticate);

crimeSceneRouter.get("/", authorize([permissions.CASES_READ]), listSessions);
crimeSceneRouter.post("/", authorize([permissions.CASES_MANAGE]), validate(startSessionSchema), startSession);
crimeSceneRouter.get("/sync-queue", authorize([permissions.CASES_READ]), listSyncQueue);
crimeSceneRouter.post("/sync-queue", authorize([permissions.CASES_MANAGE]), validate(syncQueueSchema), enqueueSync);
crimeSceneRouter.post("/photos/:photoId/convert-to-evidence", authorize([permissions.CASES_MANAGE]), validate(convertPhotoSchema), convertPhotoToEvidence);
crimeSceneRouter.post(
  "/voice-notes/:voiceNoteId/convert-to-evidence",
  authorize([permissions.CASES_MANAGE]),
  validate(convertVoiceNoteSchema),
  convertVoiceNoteToEvidence
);
crimeSceneRouter.get("/:id", authorize([permissions.CASES_READ]), validate(sessionParamsSchema), getSession);
crimeSceneRouter.patch("/:id", authorize([permissions.CASES_MANAGE]), validate(updateSessionNotesSchema), updateSessionNotes);
crimeSceneRouter.post("/:id/complete", authorize([permissions.CASES_MANAGE]), validate(sessionParamsSchema), completeSession);
crimeSceneRouter.post(
  "/:id/observations/convert-to-evidence",
  authorize([permissions.CASES_MANAGE]),
  validate(convertObservationSchema),
  convertObservationToEvidence
);
crimeSceneRouter.patch(
  "/:id/checklist-items/:itemId",
  authorize([permissions.CASES_MANAGE]),
  validate(updateChecklistItemSchema),
  updateChecklistItem
);
crimeSceneRouter.post("/:id/photos", authorize([permissions.CASES_MANAGE]), validate(sessionParamsSchema), upload.single("file"), uploadPhoto);
crimeSceneRouter.post(
  "/:id/voice-notes",
  authorize([permissions.CASES_MANAGE]),
  validate(sessionParamsSchema),
  upload.single("file"),
  uploadVoiceNote
);
