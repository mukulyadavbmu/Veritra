import { z } from "zod";

export const reportTypeSchema = z.enum([
  "CASE_SUMMARY",
  "EVIDENCE_REPORT",
  "TIMELINE_REPORT",
  "WITNESS_REPORT",
  "OFFICER_ACTIVITY_REPORT",
  "INVESTIGATION_REPORT",
  "COURT_SUBMISSION_PACKAGE"
]);

export const generateReportSchema = z.object({
  body: z.object({
    caseId: z.string().regex(/^CASE-\d{4}-\d{6}$/),
    reportType: reportTypeSchema
  })
});

export const reportParamsSchema = z.object({
  params: z.object({
    id: z.string().uuid()
  })
});

export const exportReportSchema = z.object({
  params: z.object({
    id: z.string().uuid()
  }),
  body: z.object({
    format: z.enum(["PDF", "JSON"])
  })
});

export const reportSearchSchema = z.object({
  query: z.object({
    caseId: z.string().regex(/^CASE-\d{4}-\d{6}$/).optional(),
    reportType: reportTypeSchema.optional()
  })
});
