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
      toast.success("Login successful");

      await queryClient.invalidateQueries({
        queryKey: ["auth"],
        refetchType: "all",
      });
    },

    onError: (err: AxiosError<ApiErrorResponse>) => {
      toast.error(getApiErrorMessage(err, "Failed to login"));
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
      toast.error(getApiErrorMessage(err, "Failed to register"));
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
      toast.error(getApiErrorMessage(err, "Failed to logout"));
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
      toast.error(getApiErrorMessage(err, "Failed to resend OTP"));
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
      toast.success(
        "If an account exists for that email, we've sent a verification code.",
      );
    },

    onError: (err: AxiosError<ApiErrorResponse>) => {
      toast.error(
        getApiErrorMessage(err, "Failed to request password reset"),
      );
    },
  });
};

export const useResetPasswordMutation = () => {
  return useMutation({
    mutationFn: resetPassword,

    onSuccess: () => {
      toast.success("Password updated. You can now sign in.");
    },

    onError: (err: AxiosError<ApiErrorResponse>) => {
      toast.error(getApiErrorMessage(err, "Failed to reset password"));
    },
  });
};
