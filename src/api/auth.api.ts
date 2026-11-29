import { api } from "../lib/axios";
import type {
  RegisterCredentials,
  LoginCredentials,
  AuthResponse,
  OtpVerifyPayload,
} from "../types/auth.type";
import type { UserResponseDTO } from "../types/user.type";

export const authService = {
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>("/auth/login", credentials);
    return data;
  },

  /** Registers a CUSTOMER account. An OTP is emailed for verification. */
  async register(credentials: RegisterCredentials): Promise<UserResponseDTO> {
    const { data } = await api.post<UserResponseDTO>("/auth/register", credentials);
    return data;
  },

  async logout(): Promise<void> {
    await api.post("/auth/logout");
  },

  async verifyOtp(payload: OtpVerifyPayload): Promise<boolean> {
    const { data } = await api.post<boolean>("/auth/verify-otp", payload);
    return data;
  },

  async resendOtp(email: string): Promise<boolean> {
    const { data } = await api.post<boolean>("/auth/resend-otp", { email });
    return data;
  },
};
