import { z } from "zod";

const uuidParam = z.object({ id: z.string().uuid() });
const itemParam = z.object({ itemId: z.string().uuid() });
const photoParam = z.object({ photoId: z.string().uuid() });
const voiceNoteParam = z.object({ voiceNoteId: z.string().uuid() });

const gpsSchema = z.object({ lat: z.number(), lng: z.number() });

export const startSessionSchema = z.object({
  body: z.object({
    caseId: z.string().regex(/^CASE-\d{4}-\d{6}$/),
    officerId: z.string().uuid().optional(),
    crimeType: z.enum(["Murder", "Theft", "Assault", "Missing Person", "Fraud"]),
    gpsLocation: gpsSchema.optional(),
    notes: z.string().max(4000).optional()
  })
});

export const sessionParamsSchema = z.object({ params: uuidParam });

export const updateSessionNotesSchema = z.object({
  params: uuidParam,
  body: z.object({
    notes: z.string().max(6000),
    status: z.enum(["STARTED", "IN_PROGRESS", "COMPLETED", "SYNC_PENDING"]).optional()
  })
});

export const updateChecklistItemSchema = z.object({
  params: uuidParam.merge(itemParam),
  body: z.object({
    isCompleted: z.boolean()
  })
});

export const uploadPhotoSchema = z.object({
  params: uuidParam,
  body: z.object({
    gpsLocation: z.string().optional(),
    notes: z.string().max(2000).optional()
  })
});

export const uploadVoiceNoteSchema = z.object({
  params: uuidParam,
  body: z.object({
    duration: z.coerce.number().int().nonnegative().optional(),
    notes: z.string().max(2000).optional()
  })
});

export const syncQueueSchema = z.object({
  body: z.object({
    actionType: z.string().min(2).max(120),
    payload: z.record(z.unknown())
  })
});

export const convertPhotoSchema = z.object({ params: photoParam });
export const convertVoiceNoteSchema = z.object({ params: voiceNoteParam });
export const convertObservationSchema = z.object({ params: uuidParam });
