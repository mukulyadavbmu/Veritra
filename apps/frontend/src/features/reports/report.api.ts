import { apiRequest } from "../../shared/api/http";
import type { ReportRecord, ReportType } from "../cases/case.types";

export const reportTypes: ReportType[] = [
  "CASE_SUMMARY",
  "EVIDENCE_REPORT",
  "TIMELINE_REPORT",
  "WITNESS_REPORT",
  "OFFICER_ACTIVITY_REPORT",
  "INVESTIGATION_REPORT",
  "COURT_SUBMISSION_PACKAGE"
];

export const reportApi = {
  list: (params: URLSearchParams = new URLSearchParams()) =>
    apiRequest<ReportRecord[]>(`/reports${params.toString() ? `?${params.toString()}` : ""}`),
  get: (id: string) => apiRequest<ReportRecord>(`/reports/${id}`),
  generate: (payload: { caseId: string; reportType: ReportType }) =>
    apiRequest<ReportRecord>("/reports", { method: "POST", body: JSON.stringify(payload) }),
  generateCourtPackage: (caseId: string) =>
    apiRequest<ReportRecord>("/reports/court-package", {
      method: "POST",
      body: JSON.stringify({ caseId, reportType: "COURT_SUBMISSION_PACKAGE" })
    }),
  export: (id: string, format: "PDF" | "JSON") =>
    apiRequest(`/reports/${id}/exports`, { method: "POST", body: JSON.stringify({ format }) })
};
