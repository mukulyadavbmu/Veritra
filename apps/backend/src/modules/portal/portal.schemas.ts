import { z } from "zod";

const uuid = z.string().uuid();

export const portalLoginSchema = z.object({
  body: z.object({
    token: z.string().min(24)
  })
});

export const portalIdParamsSchema = z.object({
  params: z.object({ id: uuid })
});

export const casePortalParamsSchema = z.object({
  params: z.object({ caseId: z.string().min(3) })
});

export const grantPortalAccessSchema = z.object({
  body: z.object({
    caseId: z.string().min(3),
    linkedVictimId: uuid.optional(),
    linkedWitnessId: uuid.optional(),
    email: z.string().email(),
    phone: z.string().min(5).optional(),
    expiresAt: z.string().datetime().optional()
  }).refine((value) => value.linkedVictimId || value.linkedWitnessId, {
    message: "Either linkedVictimId or linkedWitnessId is required."
  })
});

export const createAppointmentSchema = z.object({
  body: z.object({
    caseId: z.string().min(3),
    participantId: uuid,
    type: z.enum(["INTERVIEW", "STATEMENT", "EVIDENCE_REVIEW", "COURT_PREPARATION", "FOLLOW_UP"]),
    scheduledAt: z.string().datetime(),
    location: z.string().min(2),
    notes: z.string().optional()
  })
});

export const createDocumentRequestSchema = z.object({
  body: z.object({
    caseId: z.string().min(3),
    requestedFrom: uuid,
    title: z.string().min(2),
    description: z.string().optional()
  })
});

export const sendNoticeSchema = z.object({
  body: z.object({
    portalUserId: uuid,
    title: z.string().min(2),
    message: z.string().min(2),
    type: z.enum(["NOTICE", "APPOINTMENT", "DOCUMENT_REQUEST", "CASE_STATUS"]).default("NOTICE")
  })
});

export const contactInvestigatorSchema = z.object({
  body: z.object({
    subject: z.string().min(2),
    message: z.string().min(2)
  })
});
