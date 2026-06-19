import { apiRequest, getApiBaseUrl } from "../../shared/api/http";
import type { CasePriority, CaseRecord, CaseStatus, UserSummary } from "./case.types";

export type CreateCasePayload = {
  title: string;
  description?: string;
  crimeType: string;
  priority: CasePriority;
  status: CaseStatus;
  location: {
    address: string;
    city: string;
    state: string;
    latitude?: number;
    longitude?: number;
  };
  complainantName?: string;
  complainantPhone?: string;
  complainantAddress?: string;
  assignedOfficerIds: string[];
};

export const caseApi = {
  listCases: () => apiRequest<CaseRecord[]>("/cases"),
  getWorkspace: (caseId: string) => apiRequest<CaseRecord>(`/cases/${caseId}/workspace`),
  createCase: (payload: CreateCasePayload) =>
    apiRequest<CaseRecord>("/cases", { method: "POST", body: JSON.stringify(payload) }),
  detectDuplicates: (payload: {
    title: string;
    description?: string;
    complainantPhone?: string;
    complainantAddress?: string;
  }) => apiRequest<Array<{ caseId: string; title: string; status: string; score: number; reasons: string[] }>>(
    "/cases/intake/duplicates",
    { method: "POST", body: JSON.stringify(payload) }
  ),
  suggestSimilarCases: (payload: {
    title: string;
    description?: string;
    crimeType: string;
    location?: { city?: string; state?: string };
  }) => apiRequest<Array<{ caseId: string; title: string; status: string; priority: string; similarityScore: number }>>(
    "/cases/intake/similar",
    { method: "POST", body: JSON.stringify(payload) }
  ),
  listAssignableUsers: () => apiRequest<UserSummary[]>("/users/assignable"),
  addPerson: (caseId: string, entity: "suspects" | "witnesses" | "victims", payload: Record<string, unknown>) =>
    apiRequest(`/cases/${caseId}/${entity}`, { method: "POST", body: JSON.stringify(payload) }),
  addNote: (caseId: string, payload: { title?: string; body: string }) =>
    apiRequest(`/cases/${caseId}/notes`, { method: "POST", body: JSON.stringify(payload) }),
  addTask: (
    caseId: string,
    payload: { title: string; description?: string; priority: CasePriority; assignedToId?: string }
  ) => apiRequest(`/cases/${caseId}/tasks`, { method: "POST", body: JSON.stringify(payload) }),
  completeTask: (caseId: string, taskId: string) =>
    apiRequest(`/cases/${caseId}/tasks/${taskId}`, { method: "PATCH", body: JSON.stringify({ status: "COMPLETED" }) }),
  createFir: (caseId: string, payload: { firDate: string; station: string; filedBy: string; file?: File }) => {
    const body = new FormData();
    body.append("firDate", payload.firDate);
    body.append("station", payload.station);
    body.append("filedBy", payload.filedBy);
    if (payload.file) body.append("file", payload.file);
    return apiRequest(`/cases/${caseId}/fir`, { method: "POST", body });
  },
  addAttachment: (caseId: string, payload: { title: string; attachmentType: "PDF" | "IMAGE" | "DOCUMENT"; file: File }) => {
    const body = new FormData();
    body.append("title", payload.title);
    body.append("attachmentType", payload.attachmentType);
    body.append("file", payload.file);
    return apiRequest(`/cases/${caseId}/attachments`, { method: "POST", body });
  },
  addTimelineEvent: (caseId: string, payload: { title: string; description?: string; occurredAt?: string }) =>
    apiRequest(`/cases/${caseId}/timeline`, { method: "POST", body: JSON.stringify(payload) }),
  listTimeline: (caseId: string, query = "") => apiRequest<unknown>(`/cases/${caseId}/timeline${query}`),
  timelineExportUrl: (caseId: string, format: "JSON" | "PDF") =>
    `${getApiBaseUrl()}/cases/${caseId}/timeline/export?format=${format}`
};
