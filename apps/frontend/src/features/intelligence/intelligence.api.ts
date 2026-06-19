import { apiRequest } from "../../shared/api/http";
import type {
  BuildResult,
  EntityLinkRow,
  GraphResponse,
  IntelligenceEntity,
  InvestigationRecommendation,
  SimilarCasesResponse,
  CreatePublicSearchPayload,
  PublicIntelligenceReport,
  PublicIntelligenceSearch,
  PublicResultStatus
} from "./intelligence.types";

export const intelligenceApi = {
  /** Trigger full intelligence analysis pipeline for a case */
  build: (caseId: string) =>
    apiRequest<BuildResult>(`/intelligence/cases/${caseId}/build`, {
      method: "POST"
    }),

  /** Get scored similar cases */
  getSimilarCases: (caseId: string) =>
    apiRequest<SimilarCasesResponse>(`/intelligence/cases/${caseId}/similar`),

  /** Get all entity links for a case with related cases */
  getCaseLinks: (caseId: string) =>
    apiRequest<EntityLinkRow[]>(`/intelligence/cases/${caseId}/links`),

  /** Get graph nodes + edges for a case (cached or fresh) */
  getGraph: (caseId: string) =>
    apiRequest<GraphResponse>(`/intelligence/cases/${caseId}/graph`),

  /** Get investigation recommendations for a case */
  getRecommendations: (caseId: string) =>
    apiRequest<InvestigationRecommendation[]>(
      `/intelligence/cases/${caseId}/recommendations`
    ),

  /** Get a single entity by ID with all related cases */
  getEntity: (entityId: string) =>
    apiRequest<IntelligenceEntity>(`/intelligence/entities/${entityId}`),

  listPublicSearches: (caseId?: string) =>
    apiRequest<PublicIntelligenceSearch[]>(`/intelligence/public${caseId ? `?caseId=${encodeURIComponent(caseId)}` : ""}`),

  createPublicSearch: (payload: CreatePublicSearchPayload) =>
    apiRequest<PublicIntelligenceSearch>("/intelligence/public", {
      method: "POST",
      body: JSON.stringify(payload)
    }),

  getPublicSearch: (id: string) =>
    apiRequest<PublicIntelligenceSearch>(`/intelligence/public/${id}`),

  reviewPublicResult: (resultId: string, payload: { reviewStatus: Exclude<PublicResultStatus, "PENDING_REVIEW">; reviewNotes?: string }) =>
    apiRequest(`/intelligence/public/results/${resultId}/review`, {
      method: "PATCH",
      body: JSON.stringify(payload)
    }),

  generatePublicReport: (searchId: string) =>
    apiRequest<PublicIntelligenceReport>(`/intelligence/public/${searchId}/reports`, {
      method: "POST"
    }),

  getPublicReport: (reportId: string) =>
    apiRequest<PublicIntelligenceReport>(`/intelligence/public/reports/${reportId}`),

  attachPublicReport: (reportId: string, caseId: string) =>
    apiRequest<PublicIntelligenceReport>(`/intelligence/public/reports/${reportId}/attach`, {
      method: "POST",
      body: JSON.stringify({ caseId })
    })
};
