import { z } from "zod";

const uuid = z.string().uuid();
const locationSchema = z.object({
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  coordinates: z.object({ lat: z.number(), lng: z.number() }).optional()
}).passthrough();

export const missingPersonParamsSchema = z.object({ params: z.object({ id: uuid }) });
export const leadParamsSchema = z.object({ params: z.object({ id: uuid, leadId: uuid }) });
export const caseParamsSchema = z.object({ params: z.object({ caseId: z.string().min(3) }) });

export const createMissingPersonSchema = z.object({
  body: z.object({
    caseId: z.string().min(3),
    fullName: z.string().min(2),
    age: z.number().int().positive().optional(),
    gender: z.string().optional(),
    photoUrl: z.string().url().optional(),
    lastKnownLocation: locationSchema,
    lastSeenAt: z.string().datetime(),
    physicalDescription: z.string().optional(),
    clothingDescription: z.string().optional()
  })
});

export const updateMissingPersonSchema = z.object({
  params: z.object({ id: uuid }),
  body: z.object({
    fullName: z.string().min(2).optional(),
    age: z.number().int().positive().optional(),
    gender: z.string().optional(),
    photoUrl: z.string().url().optional(),
    lastKnownLocation: locationSchema.optional(),
    lastSeenAt: z.string().datetime().optional(),
    physicalDescription: z.string().optional(),
    clothingDescription: z.string().optional(),
    status: z.enum(["MISSING", "LOCATED", "CLOSED"]).optional()
  })
});

export const createLeadSchema = z.object({
  params: z.object({ id: uuid }),
  body: z.object({
    submittedBy: z.string().min(2),
    source: z.string().min(2),
    description: z.string().min(2),
    confidence: z.number().int().min(0).max(100).default(50)
  })
});

export const updateLeadSchema = z.object({
  params: z.object({ id: uuid, leadId: uuid }),
  body: z.object({
    confidence: z.number().int().min(0).max(100).optional(),
    status: z.enum(["NEW", "UNDER_REVIEW", "VERIFIED", "REJECTED"]).optional()
  })
});

export const createSightingSchema = z.object({
  params: z.object({ id: uuid }),
  body: z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    locationDescription: z.string().min(2),
    sightedAt: z.string().datetime(),
    reportedBy: z.string().min(2),
    notes: z.string().optional()
  })
});

export const portalSubmissionSchema = z.object({
  params: z.object({ id: uuid }),
  body: z.object({
    source: z.string().min(2).default("Family Portal"),
    description: z.string().min(2),
    confidence: z.number().int().min(0).max(100).default(50)
  })
});

export const portalSightingSchema = z.object({
  params: z.object({ id: uuid }),
  body: createSightingSchema.shape.body.omit({ reportedBy: true })
});
