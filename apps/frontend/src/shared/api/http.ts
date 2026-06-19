declare global {
  interface Window {
    Capacitor?: {
      isNativePlatform?: () => boolean;
    };
  }
}

export function getApiBaseUrl() {
  return (
    import.meta.env.VITE_API_BASE_URL ??
    (window.Capacitor?.isNativePlatform?.() ? "http://10.0.2.2:4000/api/v1" : "http://localhost:4000/api/v1")
  );
}

async function refreshAccessToken() {
  const refreshToken = window.localStorage.getItem("refreshToken");
  if (!refreshToken) return null;

  const response = await fetch(`${getApiBaseUrl()}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken })
  });
  const payload = await response.json();
  if (!response.ok) {
    window.localStorage.removeItem("accessToken");
    window.localStorage.removeItem("refreshToken");
    return null;
  }

  window.localStorage.setItem("accessToken", payload.data.accessToken);
  window.localStorage.setItem("refreshToken", payload.data.refreshToken);
  return payload.data.accessToken as string;
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const accessToken = window.localStorage.getItem("accessToken");
  const isFormData = init.body instanceof FormData;
  const request = (token: string | null) =>
    fetch(`${getApiBaseUrl()}${path}`, {
      ...init,
      headers: {
        ...(isFormData ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers
      }
    });

  let response = await request(accessToken);
  if (response.status === 401 && accessToken && !path.startsWith("/auth/")) {
    const nextToken = await refreshAccessToken();
    if (nextToken) {
      response = await request(nextToken);
    }
  }

  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload.error?.message ?? "API request failed.");
  }

  return payload.data as T;
}

export async function apiLogout(refreshToken: string) {
  await fetch(`${getApiBaseUrl()}/auth/logout`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken })
  });
}
