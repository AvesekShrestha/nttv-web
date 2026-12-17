import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { AxiosError } from "axios";

import { api, refreshClient } from "@/lib/axios";

import type {
  RegisterCredentials,
  LoginCredentials,
  AuthResponse,
  OTPResendDTO,
  OTPVerifyDTO,
  AuthUser,
} from "@/types/auth.type";

interface ApiErrorResponse {
  code: string;
  status: number;
  message: string;
}

// ==================== API FUNCTIONS ====================

export const login = async (
  credentials: LoginCredentials,
): Promise<AuthResponse> => {
  const { data } = await api.post<AuthResponse>(
    "/api/v1/auth/login",
    credentials,
  );
  return data;
};

export const register = async (
  credentials: RegisterCredentials,
): Promise<AuthUser> => {
  const { data } = await api.post<AuthUser>(
    "/api/v1/auth/register",
    credentials,
  );
  return data;
};

export const refresh = async (): Promise<
  Pick<AuthResponse, "access_token">
> => {
  const { data } = await refreshClient.post<
    Pick<AuthResponse, "access_token">
  >("/api/v1/auth/refresh");
  return data;
};

export const logout = async (): Promise<void> => {
  await api.post("/api/v1/auth/logout");
};

export const resendOtp = async (
  payload: OTPResendDTO,
): Promise<boolean> => {
  const { data } = await api.post<boolean>(
    "/api/v1/auth/resend-otp",
    payload,
  );
  return data;
};

export const verifyOtp = async (
  payload: OTPVerifyDTO,
): Promise<boolean> => {
  const { data } = await api.post<boolean>(
    "/api/v1/auth/verify-otp",
    payload,
  );
  return data;
};

// ==================== MUTATION HOOKS ====================

export const useLoginMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: login,

    onSuccess: async () => {
      toast.success("Login successful");

      await queryClient.invalidateQueries({
        queryKey: ["auth"],
        refetchType: "all",
      });
    },

    onError: (err: AxiosError<ApiErrorResponse>) => {
      toast.error(err.response?.data?.message ?? "Failed to login");
    },
  });
};

export const useRegisterMutation = () => {
  return useMutation({
    mutationFn: register,

    onSuccess: () => {
      toast.success("Registration successful");
    },

    onError: (err: AxiosError<ApiErrorResponse>) => {
      toast.error(err.response?.data?.message ?? "Failed to register");
    },
  });
};

export const useLogoutMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: logout,

    onSuccess: () => {
      toast.success("Logged out successfully");
      queryClient.clear();
    },

    onError: (err: AxiosError<ApiErrorResponse>) => {
      toast.error(err.response?.data?.message ?? "Failed to logout");
    },
  });
};

export const useResendOtpMutation = () => {
  return useMutation({
    mutationFn: resendOtp,

    onSuccess: () => {
      toast.success("OTP sent successfully");
    },

    onError: (err: AxiosError<ApiErrorResponse>) => {
      toast.error(err.response?.data?.message ?? "Failed to resend OTP");
    },
  });
};

export const useVerifyOtpMutation = () => {
  return useMutation({
    mutationFn: verifyOtp,

    onSuccess: () => {
      toast.success("OTP verified successfully");
    },

    onError: (err: AxiosError<ApiErrorResponse>) => {
      toast.error(err.response?.data?.message ?? "Failed to verify OTP");
    },
  });
};

