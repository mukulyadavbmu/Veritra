import { apiRequest } from "../../shared/api/http";

export type LoginHistoryRow = {
  id: string;
  loginTime: string;
  ipAddress?: string;
  userAgent?: string;
  success: boolean;
};

export type ActiveSessionRow = {
  id: string;
  issuedAt: string;
  expiresAt: string;
  deviceInfo?: {
    ipAddress?: string;
    userAgent?: string;
  };
};

export const securityApi = {
  loginHistory: () => apiRequest<LoginHistoryRow[]>("/auth/login-history"),
  activeSessions: () => apiRequest<ActiveSessionRow[]>("/auth/sessions"),
  revokeSession: (sessionId: string) => apiRequest(`/auth/sessions/${sessionId}`, { method: "DELETE" }),
  logoutAllDevices: () => apiRequest<{ revokedCount: number }>("/auth/sessions/logout-all", { method: "POST" })
};
