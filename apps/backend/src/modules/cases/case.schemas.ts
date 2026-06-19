import { z } from "zod";

const prioritySchema = z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]);
const statusSchema = z.enum([
  "DRAFT",
  "OPEN",
  "UNDER_INVESTIGATION",
  "ON_HOLD",
  "CLOSED",
  "ARCHIVED",
  "FIR_REGISTERED",
  "CRIME_SCENE_VISITED",
  "EVIDENCE_COLLECTION_ONGOING",
  "SUSPECT_IDENTIFIED",
  "SUSPECT_ARRESTED",
  "CHARGESHEET_PREPARED",
  "SENT_TO_COURT",
  "CASE_CLOSED"
]);
const personStatusSchema = z.enum(["ACTIVE", "CLEARED", "UNAVAILABLE"]);
const taskStatusSchema = z.enum(["TODO", "IN_PROGRESS", "COMPLETED", "CANCELLED"]);

const caseIdParam = z.object({
  caseId: z.string().regex(/^CASE-\d{4}-\d{6}$/)
});

const idParam = z.object({
  id: z.string().uuid()
});

const locationSchema = z.object({
  address: z.string().min(1),
  city: z.string().min(1),
  state: z.string().min(1),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  coordinates: z
    .object({
      lat: z.number(),
      lng: z.number()
    })
    .optional()
});

export const createCaseSchema = z.object({
  body: z.object({
    title: z.string().min(3).max(160),
    description: z.string().max(4000).optional(),
    crimeType: z.string().min(2).max(120),
    priority: prioritySchema.default("MEDIUM"),
    status: statusSchema.default("OPEN"),
    location: locationSchema,
    complainantName: z.string().max(160).optional(),
    complainantPhone: z.string().max(40).optional(),
    complainantAddress: z.string().max(500).optional(),
    assignedOfficerIds: z.array(z.string().uuid()).default([])
  })
});

export const updateCaseSchema = z.object({
  params: caseIdParam,
  body: z.object({
    title: z.string().min(3).max(160).optional(),
    description: z.string().max(4000).optional(),
    crimeType: z.string().min(2).max(120).optional(),
    priority: prioritySchema.optional(),
    status: statusSchema.optional(),
    location: locationSchema.optional(),
    complainantName: z.string().max(160).optional(),
    complainantPhone: z.string().max(40).optional(),
    complainantAddress: z.string().max(500).optional(),
    assignedOfficerIds: z.array(z.string().uuid()).optional()
  })
});

export const duplicateComplaintSchema = z.object({
  body: z.object({
    title: z.string().min(3).max(160),
    description: z.string().max(4000).optional(),
    complainantPhone: z.string().max(40).optional(),
    complainantAddress: z.string().max(500).optional()
  })
});

export const similarCaseSuggestionSchema = z.object({
  body: z.object({
    title: z.string().min(3).max(160),
    description: z.string().max(4000).optional(),
    crimeType: z.string().min(2).max(120),
    location: z.object({ city: z.string().optional(), state: z.string().optional() }).optional()
  })
});

export const caseParamsSchema = z.object({
  params: caseIdParam
});

const personBaseSchema = z.object({
  fullName: z.string().min(2).max(160),
  phone: z.string().max(40).optional(),
  address: z.string().max(500).optional(),
  status: personStatusSchema.default("ACTIVE"),
  metadata: z.record(z.unknown()).optional()
});

export const createSuspectSchema = z.object({
  params: caseIdParam,
  body: personBaseSchema.extend({
    alias: z.string().max(120).optional(),
    age: z.number().int().min(0).max(130).optional(),
    gender: z.string().max(80).optional(),
    description: z.string().max(2000).optional()
  })
});

export const updateSuspectSchema = z.object({
  params: caseIdParam.merge(idParam),
  body: createSuspectSchema.shape.body.partial()
});

export const createWitnessSchema = z.object({
  params: caseIdParam,
  body: personBaseSchema.extend({
    statement: z.string().max(4000).optional()
  })
});

export const updateWitnessSchema = z.object({
  params: caseIdParam.merge(idParam),
  body: createWitnessSchema.shape.body.partial()
});

export const createVictimSchema = z.object({
  params: caseIdParam,
  body: personBaseSchema.extend({
    impactNote: z.string().max(4000).optional()
  })
});

export const updateVictimSchema = z.object({
  params: caseIdParam.merge(idParam),
  body: createVictimSchema.shape.body.partial()
});

export const createNoteSchema = z.object({
  params: caseIdParam,
  body: z.object({
    title: z.string().max(160).optional(),
    body: z.string().min(1).max(6000)
  })
});

export const updateNoteSchema = z.object({
  params: caseIdParam.merge(idParam),
  body: createNoteSchema.shape.body.partial()
});

export const createTaskSchema = z.object({
  params: caseIdParam,
  body: z.object({
    title: z.string().min(2).max(160),
    description: z.string().max(4000).optional(),
    priority: prioritySchema.default("MEDIUM"),
    assignedToId: z.string().uuid().optional(),
    dueAt: z.string().datetime().optional()
  })
});

export const updateTaskSchema = z.object({
  params: caseIdParam.merge(idParam),
  body: z.object({
    title: z.string().min(2).max(160).optional(),
    description: z.string().max(4000).optional(),
    status: taskStatusSchema.optional(),
    priority: prioritySchema.optional(),
    assignedToId: z.string().uuid().nullable().optional(),
    dueAt: z.string().datetime().nullable().optional()
  })
});

export const createFirSchema = z.object({
  params: caseIdParam,
  body: z.object({
    firDate: z.string().datetime(),
    station: z.string().min(2).max(160),
    filedBy: z.string().min(2).max(160)
  })
});

export const createAttachmentSchema = z.object({
  params: caseIdParam,
  body: z.object({
    title: z.string().min(2).max(160),
    attachmentType: z.enum(["PDF", "IMAGE", "DOCUMENT"])
  })
});

export const createManualTimelineSchema = z.object({
  params: caseIdParam,
  body: z.object({
    title: z.string().min(2).max(160),
    description: z.string().max(2000).optional(),
    occurredAt: z.string().datetime().optional(),
    metadata: z.record(z.unknown()).optional()
  })
});

export const timelineExportSchema = z.object({
  params: caseIdParam,
  query: z.object({
    format: z.enum(["PDF", "JSON"]).optional()
  })
});

export const entityParamsSchema = z.object({
  params: caseIdParam.merge(idParam)
});
