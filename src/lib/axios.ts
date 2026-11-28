import axios, {
  type AxiosError,
  type InternalAxiosRequestConfig,
} from "axios";

import { useAuthStore } from "../store/auth.store";

/**
 * The backend is split into three FastAPI microservices. Each one owns a
 * distinct set of path prefixes under /api/v1:
 *
 *  - authentication : /auth, /user, /team, /category
 *  - ticket         : /ticket, /assignment
 *  - notification   : /notifications
 *
 * By default every request goes to the same origin ("/api/v1") and the Vite
 * dev-server proxy (see vite.config.ts) forwards it to the right service.
 * Each base URL can be overridden with an env variable to call a service
 * directly (e.g. in production behind a gateway).
 */
type ServiceName = "auth" | "ticket" | "notification";

const DEFAULT_BASE = "/api/v1";

const SERVICE_BASE_URLS: Record<ServiceName, string> = {
  auth: import.meta.env.VITE_AUTH_API_URL || DEFAULT_BASE,
  ticket: import.meta.env.VITE_TICKET_API_URL || DEFAULT_BASE,
  notification: import.meta.env.VITE_NOTIFICATION_API_URL || DEFAULT_BASE,
};

const SERVICE_BY_PREFIX: Record<string, ServiceName> = {
  auth: "auth",
  user: "auth",
  team: "auth",
  category: "auth",
  ticket: "ticket",
  assignment: "ticket",
  notifications: "notification",
};

export function resolveService(url: string | undefined): ServiceName {
  const prefix = (url ?? "").replace(/^\/+/, "").split(/[/?]/)[0];
  return SERVICE_BY_PREFIX[prefix] ?? "auth";
}

export function getServiceBaseUrl(service: ServiceName): string {
  return SERVICE_BASE_URLS[service];
}

export const api = axios.create({
  headers: {
    "Content-Type": "application/json",
  },
});

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

api.interceptors.request.use(
  (config) => {
    const service = resolveService(config.url);

    if (!config.baseURL) {
      config.baseURL = SERVICE_BASE_URLS[service];
    }

    // Auth & ticket services use the httpOnly refresh-token cookie.
    // The notification service does not allow credentialed CORS requests
    // and only needs the bearer token.
    config.withCredentials = service !== "notification";

    const accessToken = useAuthStore.getState().accessToken;

    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }

    return config;
  },
  (error) => Promise.reject(error),
);

// ---------------------------------------------------------------------------
// Access-token refresh (shared by REST calls and the notification websocket)
// ---------------------------------------------------------------------------

interface RefreshResponse {
  access_token: string;
}

let refreshPromise: Promise<string> | null = null;

/**
 * Exchanges the httpOnly refresh-token cookie for a new access token.
 * Concurrent callers share the same in-flight request.
 */
export function refreshAccessToken(): Promise<string> {
  if (!refreshPromise) {
    refreshPromise = axios
      .post<RefreshResponse>(
        `${SERVICE_BASE_URLS.auth}/auth/refresh`,
        null,
        { withCredentials: true },
      )
      .then(({ data }) => {
        useAuthStore.getState().setAccessToken(data.access_token);
        return data.access_token;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

// Endpoints where a 401 means "bad credentials", not "expired session".
const NO_REFRESH_ENDPOINTS = [
  "/auth/login",
  "/auth/register",
  "/auth/refresh",
  "/auth/verify-otp",
  "/auth/resend-otp",
];

api.interceptors.response.use(
  (response) => response,

  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;

    if (!originalRequest || error.response?.status !== 401) {
      return Promise.reject(error);
    }

    const url = originalRequest.url ?? "";
    const skipRefresh =
      originalRequest._retry ||
      NO_REFRESH_ENDPOINTS.some((endpoint) => url.startsWith(endpoint)) ||
      !useAuthStore.getState().accessToken;

    if (skipRefresh) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      const newAccessToken = await refreshAccessToken();
      originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
      return api(originalRequest);
    } catch (refreshError) {
      useAuthStore.getState().clearAuth();

      if (window.location.pathname !== "/login") {
        window.location.assign("/login");
      }

      return Promise.reject(refreshError);
    }
  },
);
