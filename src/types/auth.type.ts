export type UserRole =
  | "ADMIN"
  | "SUPERVISOR"
  | "AGENT"
  | "STAFF"
  | "CUSTOMER";

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  role: string;
  level: string | null;
  is_active: boolean;
  is_verified?: boolean;
  created_at: string | null;
  updated_at: string | null;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  username: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  access_token: string;
  user: AuthUser;
}

export interface OtpVerifyPayload {
  email: string;
  otp: string;
}
