import type { Request, RequestHandler } from "express";
import { AppError } from "../../errors/app-error.js";
import { CrimeSceneService } from "./crime-scene.service.js";

const service = new CrimeSceneService();

function actorFromRequest(req: Request) {
  return {
    userId: req.user?.id ?? "",
    ipAddress: req.ip,
    userAgent: req.get("user-agent")
  };
}

function parseJsonField(value: unknown) {
  if (!value || typeof value !== "string") return undefined;
  return JSON.parse(value);
}

export const listSessions: RequestHandler = async (_req, res, next) => {
  try {
    return res.status(200).json({ data: await service.listSessions() });
  } catch (error) {
    return next(error);
  }
};

export const startSession: RequestHandler = async (req, res, next) => {
  try {
    return res.status(201).json({ data: await service.startSession(req.body, actorFromRequest(req)) });
  } catch (error) {
    return next(error);
  }
};

export const getSession: RequestHandler = async (req, res, next) => {
  try {
    return res.status(200).json({ data: await service.getSession(String(req.params.id)) });
  } catch (error) {
    return next(error);
  }
};

export const updateSessionNotes: RequestHandler = async (req, res, next) => {
  try {
    return res.status(200).json({
      data: await service.updateNotes(String(req.params.id), req.body, actorFromRequest(req))
    });
  } catch (error) {
    return next(error);
  }
};

export const updateChecklistItem: RequestHandler = async (req, res, next) => {
  try {
    return res.status(200).json({
      data: await service.updateChecklistItem(
        String(req.params.id),
        String(req.params.itemId),
        Boolean(req.body.isCompleted),
        actorFromRequest(req)
      )
    });
  } catch (error) {
    return next(error);
  }
};

export const uploadPhoto: RequestHandler = async (req, res, next) => {
  try {
    if (!req.file) throw new AppError(400, "FILE_REQUIRED", "Photo file is required.");
    return res.status(201).json({
      data: await service.uploadPhoto(
        String(req.params.id),
        req.file,
        { gpsLocation: parseJsonField(req.body.gpsLocation), notes: req.body.notes },
        actorFromRequest(req)
      )
    });
  } catch (error) {
    return next(error);
  }
};

export const uploadVoiceNote: RequestHandler = async (req, res, next) => {
  try {
    if (!req.file) throw new AppError(400, "FILE_REQUIRED", "Voice note file is required.");
    return res.status(201).json({
      data: await service.uploadVoiceNote(
        String(req.params.id),
        req.file,
        { duration: req.body.duration ? Number(req.body.duration) : undefined, notes: req.body.notes },
        actorFromRequest(req)
      )
    });
  } catch (error) {
    return next(error);
  }
};

export const completeSession: RequestHandler = async (req, res, next) => {
  try {
    return res.status(200).json({ data: await service.completeSession(String(req.params.id), actorFromRequest(req)) });
  } catch (error) {
    return next(error);
  }
};

export const enqueueSync: RequestHandler = async (req, res, next) => {
  try {
    return res.status(201).json({ data: await service.enqueueSync(req.body, actorFromRequest(req)) });
  } catch (error) {
    return next(error);
  }
};

export const listSyncQueue: RequestHandler = async (req, res, next) => {
  try {
    return res.status(200).json({ data: await service.listSyncQueue(actorFromRequest(req)) });
  } catch (error) {
    return next(error);
  }
};

export const convertObservationToEvidence: RequestHandler = async (req, res, next) => {
  try {
    return res.status(201).json({
      data: await service.convertObservationToEvidence(String(req.params.id), actorFromRequest(req))
    });
  } catch (error) {
    return next(error);
  }
};

export const convertPhotoToEvidence: RequestHandler = async (req, res, next) => {
  try {
    return res.status(201).json({
      data: await service.convertPhotoToEvidence(String(req.params.photoId), actorFromRequest(req))
    });
  } catch (error) {
    return next(error);
  }
};

export const convertVoiceNoteToEvidence: RequestHandler = async (req, res, next) => {
  try {
    return res.status(201).json({
      data: await service.convertVoiceNoteToEvidence(String(req.params.voiceNoteId), actorFromRequest(req))
    });
  } catch (error) {
    return next(error);
  }
};
