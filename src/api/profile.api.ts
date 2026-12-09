import { api } from "@/lib/axios";

const ROUTES = {
  ME: "/user/me",
  SEND_OTP: "/auth/resend-otp",
  VERIFY_OTP: "/auth/verify-otp",
};

export type Profile = {
  full_name?: string | null;
  username: string;
  email?: string | null;
  role: string;
  team_name?: string | null;
  created_at?: string | null;
  is_email_verified?: boolean;
};

// Pulls a readable message out of a FastAPI/axios error (422 lists the bad field).
export const errorDetail = (err: unknown): string | null => {
  const data = (err as { response?: { data?: { detail?: unknown; message?: unknown } } })
    ?.response?.data;
  const detail = data?.detail ?? data?.message;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((d: { loc?: unknown[]; msg?: string }) =>
        `${(d.loc ?? []).slice(1).join(".")}: ${d.msg ?? "invalid"}`,
      )
      .join(", ");
  }
  return null;
};

export const getProfile = async () =>
  (await api.get<Profile>(ROUTES.ME)).data;

export const sendEmailOtp = async (email: string) => {
  if (!email) throw new Error("No email address available for this account.");
  return (await api.post<boolean>(ROUTES.SEND_OTP, { email })).data;
};

export const verifyEmailOtp = async (email: string, otp: string) => {
  if (!email) throw new Error("No email address available for this account.");
  await api.post(ROUTES.VERIFY_OTP, { email, otp });
};
