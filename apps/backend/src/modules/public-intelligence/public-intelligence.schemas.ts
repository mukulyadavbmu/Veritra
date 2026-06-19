import { z } from "zod";

const sourceType = z.enum([
  "PUBLIC_NEWS_MENTION",
  "PUBLIC_COURT_MENTION",
  "PUBLIC_REGISTRY",
  "PUBLIC_DIRECTORY",
  "PUBLIC_DOCUMENT"
]);

const caseId = z.string().regex(/^CASE-\d{4}-\d{6}$/, "Invalid Case ID format");

export const createPublicSearchSchema = z.object({
  body: z.object({
    caseId: caseId.optional(),
    name: z.string().trim().min(2).optional(),
    phoneNumber: z.string().trim().min(4).optional(),
    email: z.string().email().optional(),
    username: z.string().trim().min(2).optional(),
    vehicleNumber: z.string().trim().min(2).optional(),
    alias: z.string().trim().min(2).optional(),
    location: z.string().trim().min(2).optional(),
    sources: z.array(
      z.object({
        sourceName: z.string().trim().min(2),
        sourceUrl: z.string().url(),
        sourceType,
        title: z.string().trim().optional(),
        summary: z.string().trim().optional(),
        extractedEntities: z.record(z.unknown()).optional()
      })
    ).min(1)
  }).refine((body) => Boolean(body.name || body.phoneNumber || body.email || body.username || body.vehicleNumber || body.alias), {
    message: "At least one search input is required.",
    path: ["name"]
  })
});

export const publicSearchParamsSchema = z.object({
  params: z.object({ id: z.string().uuid() })
});

export const publicResultParamsSchema = z.object({
  params: z.object({ resultId: z.string().uuid() })
});

export const publicReportParamsSchema = z.object({
  params: z.object({ reportId: z.string().uuid() })
});

export const reviewPublicResultSchema = z.object({
  params: z.object({ resultId: z.string().uuid() }),
  body: z.object({
    reviewStatus: z.enum(["APPROVED", "REJECTED"]),
    reviewNotes: z.string().trim().optional()
  })
});

export const generatePublicReportSchema = z.object({
  params: z.object({ id: z.string().uuid() })
});

export const attachPublicReportSchema = z.object({
  params: z.object({ reportId: z.string().uuid() }),
  body: z.object({
    caseId
  })
});
