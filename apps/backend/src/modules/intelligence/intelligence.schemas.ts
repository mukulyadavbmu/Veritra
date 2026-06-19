import { z } from "zod";

const caseIdParam = z.object({
  caseId: z.string().regex(/^CASE-\d{4}-\d{6}$/, "Invalid Case ID format")
});

const entityIdParam = z.object({
  entityId: z.string().uuid("entityId must be a valid UUID")
});

export const caseIntelligenceParamsSchema = z.object({
  params: caseIdParam
});

export const entityParamsSchema = z.object({
  params: entityIdParam
});
