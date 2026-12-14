import { api, refreshClient } from "../lib/axios";

import type {
  RegisterCredentials,
  LoginCredentials,
  AuthResponse,
  OTPResendDTO,
  OTPVerifyDTO,
  AuthUser,
} from "../types/auth.type";

export const authService = {
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>(
      "/api/v1/auth/login",
      credentials,
    );

    return data;
  },

  async register(credentials: RegisterCredentials): Promise<AuthUser> {
    const { data } = await api.post<AuthUser>(
      "/api/v1/auth/register",
      credentials,
    );

    return data;
  },

  async refresh(): Promise<Pick<AuthResponse, "access_token">> {
    const { data } = await refreshClient.post<
      Pick<AuthResponse, "access_token">
    >("/api/v1/auth/refresh");

    return data;
  },

  async logout(): Promise<void> {
    await api.post("/api/v1/auth/logout");
  },

  async resendOtp(payload: OTPResendDTO): Promise<boolean> {
    const { data } = await api.post<boolean>(
      "/api/v1/auth/resend-otp",
      payload,
    );

    return data;
  },

  async verifyOtp(payload: OTPVerifyDTO): Promise<boolean> {
    const { data } = await api.post<boolean>(
      "/api/v1/auth/verify-otp",
      payload,
    );

    return data;
  },
};

