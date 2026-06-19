import { apiRequest, getApiBaseUrl } from "../../shared/api/http";

const PORTAL_TOKEN_KEY = "portalToken";

export type PortalUser = {
  id: string;
  email: string;
  phone?: string;
  status: string;
  displayName: string;
};

export type PortalDashboard = {
  user: PortalUser;
  case: {
    caseId: string;
    title: string;
    publicStatus: string;
    progress: Array<{ title: string; occurredAt: string }>;
    investigatorContact?: { name: string; email: string; phone?: string } | null;
  };
};

export type PortalAppointment = {
  id: string;
  type: string;
  scheduledAt: string;
  location: string;
  status: string;
  notes?: string;
};

export type PortalNotification = {
  id: string;
  title: string;
  message: string;
  type: string;
  readAt?: string;
  createdAt: string;
};

export type PortalDocumentRequest = {
  id: string;
  title: string;
  description?: string;
  status: string;
  createdAt: string;
  uploadedFile?: { id: string; originalFilename: string; uploadedAt: string };
};

export type ManagedPortalUser = PortalUser & {
  linkedVictim?: { id: string; fullName: string };
  linkedWitness?: { id: string; fullName: string };
  accessTokens: Array<{ id: string; token: string; expiresAt: string; usedAt?: string }>;
  appointments: PortalAppointment[];
  documentRequests: PortalDocumentRequest[];
  notifications: PortalNotification[];
};

async function portalRequest<T>(path: string, init: RequestInit = {}) {
  const token = window.localStorage.getItem(PORTAL_TOKEN_KEY);
  const isFormData = init.body instanceof FormData;
  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    ...init,
    headers: {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers
    }
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error?.message ?? "Portal request failed.");
  return payload.data as T;
}

export const portalSession = {
  getToken: () => window.localStorage.getItem(PORTAL_TOKEN_KEY),
  setToken: (token: string) => window.localStorage.setItem(PORTAL_TOKEN_KEY, token),
  clear: () => window.localStorage.removeItem(PORTAL_TOKEN_KEY)
};

export const portalApi = {
  login: async (token: string) => {
    const result = await portalRequest<{ portalToken: string; user: PortalUser; dashboard: PortalDashboard }>("/portal/login", {
      method: "POST",
      body: JSON.stringify({ token })
    });
    portalSession.setToken(result.portalToken);
    return result;
  },
  dashboard: () => portalRequest<PortalDashboard>("/portal/me"),
  appointments: () => portalRequest<PortalAppointment[]>("/portal/appointments"),
  documentRequests: () => portalRequest<PortalDocumentRequest[]>("/portal/document-requests"),
  uploadDocument: (id: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return portalRequest<PortalDocumentRequest>(`/portal/document-requests/${id}/upload`, {
      method: "POST",
      body: form
    });
  },
  notifications: () => portalRequest<PortalNotification[]>("/portal/notifications"),
  markNotificationRead: (id: string) => portalRequest<PortalNotification>(`/portal/notifications/${id}/read`, { method: "POST" }),
  contactInvestigator: (input: { subject: string; message: string }) =>
    portalRequest<{ received: boolean }>("/portal/contact", { method: "POST", body: JSON.stringify(input) }),

  listCasePortalUsers: (caseId: string) => apiRequest<ManagedPortalUser[]>(`/portal/manage/cases/${caseId}/users`),
  grantAccess: (input: { caseId: string; linkedVictimId?: string; linkedWitnessId?: string; email: string; phone?: string; expiresAt?: string }) =>
    apiRequest<{ portalUser: ManagedPortalUser; accessToken: { token: string; expiresAt: string } }>("/portal/manage/access", {
      method: "POST",
      body: JSON.stringify(input)
    }),
  revokeAccess: (id: string) => apiRequest<ManagedPortalUser>(`/portal/manage/users/${id}/revoke`, { method: "PATCH" }),
  createAppointment: (input: { caseId: string; participantId: string; type: string; scheduledAt: string; location: string; notes?: string }) =>
    apiRequest<PortalAppointment>("/portal/manage/appointments", { method: "POST", body: JSON.stringify(input) }),
  requestDocument: (input: { caseId: string; requestedFrom: string; title: string; description?: string }) =>
    apiRequest<PortalDocumentRequest>("/portal/manage/document-requests", { method: "POST", body: JSON.stringify(input) }),
  sendNotice: (input: { portalUserId: string; title: string; message: string; type: string }) =>
    apiRequest<PortalNotification>("/portal/manage/notices", { method: "POST", body: JSON.stringify(input) })
};
