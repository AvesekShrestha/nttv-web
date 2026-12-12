import { api, refreshClient } from "../lib/axios";

import type {
  RegisterCredentials,
  LoginCredentials,
  AuthResponse,
  OTPResendDTO,
  OTPVerifyDTO,
} from "../types/auth.type";

export const authService = {
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>(
      "/auth/login",
      credentials,
    );

    return data;
  },

  async register(credentials: RegisterCredentials): Promise<AuthUser> {
    const { data } = await api.post<AuthUser>(
      "/auth/register",
      credentials,
    );

    return data;
  },

  async verifyOtp(email: string, otp: string): Promise<boolean> {
    const { data } = await api.post<boolean>("/auth/verify-otp", {
      email,
      otp,
    });

    return data;
  },

  async resendOtp(email: string): Promise<boolean> {
    const { data } = await api.post<boolean>("/auth/resend-otp", {
      email,
    });

    return data;
  },

  async refresh(): Promise<Pick<AuthResponse, "access_token">> {
    const { data } = await refreshClient.post<
      Pick<AuthResponse, "access_token">
    >("/auth/refresh");

    return data;
  },

  async logout(): Promise<void> {
    await api.post("/auth/logout");
  },

  async resendOtp(payload: OTPResendDTO): Promise<boolean> {
    const { data } = await api.post<boolean>(
      "/auth/resend-otp",
      payload,
    );

    return data;
  },

  async verifyOtp(payload: OTPVerifyDTO): Promise<boolean> {
    const { data } = await api.post<boolean>(
      "/auth/verify-otp",
      payload,
    );

    return data;
  },
};

