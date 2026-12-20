import axios, {
  type AxiosError,
  type InternalAxiosRequestConfig,
} from "axios";

import { useAuthStore } from "../store/auth.store";
import type { AuthResponse } from "../types/auth.type";
import type { ApiErrorResponse } from "../types/error.response.type";

const BASE_URL = import.meta.env.VITE_BASE_API_URL ?? "http://192.168.1.148:8080";
const TOKEN_REFRESH_BUFFER_SECONDS = 30;

const PUBLIC_AUTH_PATHS = new Set([
  "/api/v1/auth/register",
  "/api/v1/auth/login",
  "/api/v1/auth/refresh",
  "/api/v1/auth/resend-otp",
  "/api/v1/auth/verify-otp",
  "/api/v1/auth/forgot-password",
  "/api/v1/auth/reset-password",
]);

const PUBLIC_APP_ROUTES = new Set([
  "/login",
  "/register",
  "/verify-otp",
  "/forgot-password",
]);

export const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
});

export const refreshClient = axios.create({
  baseURL: `${BASE_URL}`,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

const isPublicAuthPath = (url?: string): boolean => {
  const cleanPath = (url ?? "").split("?")[0].replace(/\/$/, "");
  return PUBLIC_AUTH_PATHS.has(cleanPath);
};

function isTokenExpired(token: string): boolean {
  try {
    const payloadSegment = token.split(".")[1];
    if (!payloadSegment) return true;

    const base64 = payloadSegment.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      "=",
    );
    const payload = JSON.parse(atob(padded)) as { exp?: number };

    if (typeof payload.exp !== "number") return false;
    return Date.now() >= (payload.exp - TOKEN_REFRESH_BUFFER_SECONDS) * 1000;
  } catch {
    return false;
  }
}

function handleRefreshFailure(error: unknown) {
  useAuthStore.getState().clearAuth();

  const currentPath = window.location.pathname.replace(/\/$/, "") || "/";
  if (!PUBLIC_APP_ROUTES.has(currentPath)) {
    window.location.assign("/login");
  }

  return Promise.reject(error);
}

let refreshPromise: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const { data } = await refreshClient.post<
        Pick<AuthResponse, "access_token">
      >("/api/v1/auth/refresh");

      const newAccessToken = data.access_token;

      if (!newAccessToken) {
        throw new Error("Missing access token in refresh response");
      }

      useAuthStore.setState({
        accessToken: newAccessToken,
      });

      return newAccessToken;
    })().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
}

api.interceptors.request.use(
  async (config) => {
    let accessToken = useAuthStore.getState().accessToken;

    if (accessToken && !isPublicAuthPath(config.url)) {
      if (isTokenExpired(accessToken)) {
        try {
          accessToken = await refreshAccessToken();
        } catch (refreshError) {
          return handleRefreshFailure(refreshError);
        }
      }

      config.headers.Authorization = `Bearer ${accessToken}`;
    }

    if (config.data instanceof FormData) {
      delete config.headers["Content-Type"];
    } else if (!config.headers["Content-Type"]) {
      config.headers["Content-Type"] = "application/json";
    }

    return config;
  },
  (error) => Promise.reject(error),
);

api.interceptors.response.use(
  (response) => response,

  async (error: AxiosError<ApiErrorResponse>) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;

    if (!originalRequest) {
      return Promise.reject(error);
    }

    const isExpiredToken =
      error.response?.status === 401 &&
      error.response?.data?.code === "EXPIRED_ACCESS_TOKEN";

    if (
      !isExpiredToken ||
      originalRequest._retry ||
      isPublicAuthPath(originalRequest.url)
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      const newAccessToken = await refreshAccessToken();

      originalRequest.headers = originalRequest.headers ?? {};
      originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

      return api(originalRequest);
    } catch (refreshError) {
      return handleRefreshFailure(refreshError);
    }
  },
);
