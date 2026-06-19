import { z } from "zod";

const evidenceIdParam = z.object({ evidenceId: z.string().regex(/^EV-\d{6}$/) });
const caseIdParam = z.object({ caseId: z.string().regex(/^CASE-\d{4}-\d{6}$/) });

export const createEvidenceSchema = z.object({
  body: z.object({
    caseId: z.string().regex(/^CASE-\d{4}-\d{6}$/),
    title: z.string().min(2).max(160),
    description: z.string().max(4000).optional(),
    evidenceType: z.enum(["PHYSICAL", "DIGITAL", "DOCUMENT", "AUDIO", "VIDEO", "IMAGE", "FORENSIC"]),
    status: z.enum(["COLLECTED", "STORED", "SENT_TO_LAB", "UNDER_ANALYSIS", "SUBMITTED_TO_COURT", "CLOSED"]).default("COLLECTED"),
    collectionTime: z.string().datetime(),
    collectionOfficerId: z.string().uuid(),
    gpsLocation: z.object({ lat: z.number(), lng: z.number() }).optional(),
    currentHolderId: z.string().uuid(),
    storageLocation: z.string().max(500).optional()
  })
});

export const updateEvidenceSchema = z.object({
  params: evidenceIdParam,
  body: z.object({
    title: z.string().min(2).max(160).optional(),
    description: z.string().max(4000).optional(),
    status: z.enum(["COLLECTED", "STORED", "SENT_TO_LAB", "UNDER_ANALYSIS", "SUBMITTED_TO_COURT", "CLOSED"]).optional(),
    storageLocation: z.string().max(500).optional()
  })
});

export const evidenceParamsSchema = z.object({
  params: evidenceIdParam
});

export const evidenceSearchSchema = z.object({
  query: z.object({
    caseId: z.string().regex(/^CASE-\d{4}-\d{6}$/).optional(),
    q: z.string().optional(),
    evidenceType: z.enum(["PHYSICAL", "DIGITAL", "DOCUMENT", "AUDIO", "VIDEO", "IMAGE", "FORENSIC"]).optional(),
    status: z.enum(["COLLECTED", "STORED", "SENT_TO_LAB", "UNDER_ANALYSIS", "SUBMITTED_TO_COURT", "CLOSED"]).optional()
  })
});

export const caseEvidenceParamsSchema = z.object({
  params: caseIdParam
});

export const transferEvidenceSchema = z.object({
  params: evidenceIdParam,
  body: z.object({
    toOfficerId: z.string().uuid(),
    reason: z.string().min(2).max(500),
    notes: z.string().max(2000).optional()
  })
});
