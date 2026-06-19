import { apiRequest, getApiBaseUrl } from "../../shared/api/http";

export type MissingPersonStatus = "MISSING" | "LOCATED" | "CLOSED";
export type MissingPersonLeadStatus = "NEW" | "UNDER_REVIEW" | "VERIFIED" | "REJECTED";

export type MissingPerson = {
  id: string;
  caseId: string;
  fullName: string;
  age?: number;
  gender?: string;
  photoUrl?: string;
  lastKnownLocation: { address?: string; city?: string; state?: string; coordinates?: { lat: number; lng: number } };
  lastSeenAt: string;
  physicalDescription?: string;
  clothingDescription?: string;
  status: MissingPersonStatus;
  createdAt: string;
  case?: { caseId: string; title: string };
  leads: MissingPersonLead[];
  sightings: MissingPersonSighting[];
};

export type MissingPersonLead = {
  id: string;
  missingPersonId: string;
  submittedBy: string;
  source: string;
  description: string;
  confidence: number;
  status: MissingPersonLeadStatus;
  createdAt: string;
  evidenceFile?: { id: string; originalFilename: string };
};

export type MissingPersonSighting = {
  id: string;
  latitude: number;
  longitude: number;
  locationDescription: string;
  sightedAt: string;
  reportedBy: string;
  notes?: string;
};

const portalToken = () => window.localStorage.getItem("portalToken");

async function portalRequest<T>(path: string, init: RequestInit = {}) {
  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(portalToken() ? { Authorization: `Bearer ${portalToken()}` } : {}),
      ...init.headers
    }
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error?.message ?? "Portal request failed.");
  return payload.data as T;
}

export const missingPersonApi = {
  list: () => apiRequest<MissingPerson[]>("/missing-persons"),
  listByCase: (caseId: string) => apiRequest<MissingPerson[]>(`/missing-persons/case/${caseId}`),
  get: (id: string) => apiRequest<MissingPerson>(`/missing-persons/${id}`),
  create: (input: Omit<MissingPerson, "id" | "createdAt" | "leads" | "sightings" | "caseId"> & { caseId: string }) =>
    apiRequest<MissingPerson>("/missing-persons", { method: "POST", body: JSON.stringify(input) }),
  update: (id: string, input: Partial<MissingPerson>) => apiRequest<MissingPerson>(`/missing-persons/${id}`, { method: "PATCH", body: JSON.stringify(input) }),
  addLead: (id: string, input: { submittedBy: string; source: string; description: string; confidence: number }) =>
    apiRequest<MissingPersonLead>(`/missing-persons/${id}/leads`, { method: "POST", body: JSON.stringify(input) }),
  updateLead: (id: string, leadId: string, input: { status?: MissingPersonLeadStatus; confidence?: number }) =>
    apiRequest<MissingPersonLead>(`/missing-persons/${id}/leads/${leadId}`, { method: "PATCH", body: JSON.stringify(input) }),
  attachLeadEvidence: (id: string, leadId: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return apiRequest<MissingPersonLead>(`/missing-persons/${id}/leads/${leadId}/evidence`, { method: "POST", body: form });
  },
  addSighting: (id: string, input: { latitude: number; longitude: number; locationDescription: string; sightedAt: string; reportedBy: string; notes?: string }) =>
    apiRequest<MissingPersonSighting>(`/missing-persons/${id}/sightings`, { method: "POST", body: JSON.stringify(input) }),
  portalList: () => portalRequest<MissingPerson[]>("/missing-persons/portal"),
  portalLead: (id: string, input: { source: string; description: string; confidence: number }) =>
    portalRequest<MissingPersonLead>(`/missing-persons/portal/${id}/leads`, { method: "POST", body: JSON.stringify(input) }),
  portalSighting: (id: string, input: { latitude: number; longitude: number; locationDescription: string; sightedAt: string; notes?: string }) =>
    portalRequest<MissingPersonSighting>(`/missing-persons/portal/${id}/sightings`, { method: "POST", body: JSON.stringify(input) })
};
