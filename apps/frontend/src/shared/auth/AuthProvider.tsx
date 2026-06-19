import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { apiLogout, apiRequest } from "../api/http";
import type { AuthState, AuthUser } from "./auth.types";

type LoginResponse = {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
};

type AuthContextValue = AuthState & {
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>(() => ({
    user: null,
    accessToken: window.localStorage.getItem("accessToken"),
    refreshToken: window.localStorage.getItem("refreshToken")
  }));

  const login = useCallback(async (email: string, password: string) => {
    const result = await apiRequest<LoginResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password })
    });

    window.localStorage.setItem("accessToken", result.accessToken);
    window.localStorage.setItem("refreshToken", result.refreshToken);
    setState(result);
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = window.localStorage.getItem("refreshToken");
    if (refreshToken) {
      try {
        await apiLogout(refreshToken);
      } catch {
        // Local logout must still complete if the server is unavailable.
      }
    }
    window.localStorage.removeItem("accessToken");
    window.localStorage.removeItem("refreshToken");
    setState({ user: null, accessToken: null, refreshToken: null });
  }, []);

  const value = useMemo(() => ({ ...state, login, logout }), [state, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider.");
  }
  return context;
}
