import { apiRequest } from "../../shared/api/http";
import type { EvidenceRecord, EvidenceStatus, EvidenceType } from "../cases/case.types";

export type CreateEvidencePayload = {
  caseId: string;
  title: string;
  description?: string;
  evidenceType: EvidenceType;
  status: EvidenceStatus;
  collectionTime: string;
  collectionOfficerId: string;
  gpsLocation?: { lat: number; lng: number };
  currentHolderId: string;
  storageLocation?: string;
};

export const evidenceApi = {
  search: (params: URLSearchParams = new URLSearchParams()) =>
    apiRequest<EvidenceRecord[]>(`/evidence${params.toString() ? `?${params.toString()}` : ""}`),
  listByCase: (caseId: string) => apiRequest<EvidenceRecord[]>(`/evidence/case/${caseId}`),
  get: (evidenceId: string) => apiRequest<EvidenceRecord>(`/evidence/${evidenceId}`),
  create: (payload: CreateEvidencePayload) =>
    apiRequest<EvidenceRecord>("/evidence", { method: "POST", body: JSON.stringify(payload) }),
  upload: (evidenceId: string, file: File) => {
    const body = new FormData();
    body.append("file", file);
    return apiRequest<{
      file: unknown;
      verification: {
        verified: boolean;
        duplicateFound: boolean;
        metadataAvailable: boolean;
        integrityStatus: string;
        authenticityStatus: string;
        hashValue: string;
      };
    }>(`/evidence/${evidenceId}/files`, { method: "POST", body });
  },
  transfer: (evidenceId: string, payload: { toOfficerId: string; reason: string; notes?: string }) =>
    apiRequest(`/evidence/${evidenceId}/transfers`, { method: "POST", body: JSON.stringify(payload) })
};
