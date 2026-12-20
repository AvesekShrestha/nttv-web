import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { AxiosError } from "axios";

import { api, refreshClient } from "@/lib/axios";
import { getApiErrorMessage } from "@/lib/apiError";

import type {
  RegisterCredentials,
  LoginCredentials,
  AuthResponse,
  OTPResendDTO,
  OTPVerifyDTO,
  ForgotPasswordDTO,
  ResetPasswordDTO,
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

export const forgotPassword = async (
  payload: ForgotPasswordDTO,
): Promise<void> => {
  await api.post("/api/v1/auth/forgot-password", payload);
};

// TODO: Confirm exact path & body fields against your FastAPI /docs
export const resetPassword = async (
  payload: ResetPasswordDTO,
): Promise<void> => {
  await api.post("/api/v1/auth/reset-password", payload);
};

// ==================== MUTATION HOOKS ====================

export const useLoginMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: login,

    onSuccess: async () => {

      await queryClient.invalidateQueries({
        queryKey: ["auth"],
        refetchType: "all",
      });
    },

    onError: (err: AxiosError<ApiErrorResponse>) => {
    },
  });
};

export const useRegisterMutation = () => {
  return useMutation({
    mutationFn: register,

    onSuccess: () => {
    },

    onError: (err: AxiosError<ApiErrorResponse>) => {
    },
  });
};

export const useLogoutMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: logout,

    onSuccess: () => {
      queryClient.clear();
    },

    onError: (err: AxiosError<ApiErrorResponse>) => {
      toast.error(getApiErrorMessage(err, "Failed to logout"));
    },
  });
};

export const useResendOtpMutation = () => {
  return useMutation({
    mutationFn: resendOtp,

    onSuccess: () => {
    },

    onError: (err: AxiosError<ApiErrorResponse>) => {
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
      toast.error(getApiErrorMessage(err, "Failed to verify OTP"));
    },
  });
};

export const useForgotPasswordMutation = () => {
  return useMutation({
    mutationFn: forgotPassword,

    onSuccess: () => {
    },

    onError: (err: AxiosError<ApiErrorResponse>) => {
    },
  });
};

export const useResetPasswordMutation = () => {
  return useMutation({
    mutationFn: resetPassword,

  });
};
