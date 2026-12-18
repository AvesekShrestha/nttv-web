import { useEffect, useState } from "react";
import {
  User,
  Mail,
  Shield,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Send,
  RefreshCw,
  Award,
  Hash,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";

import { useAuthStore } from "@/store/auth.store";
import {
  useResendOtpMutation,
  useVerifyOtpMutation,
} from "@/api/auth.api";

import { useChangeAvailabilityMutation } from "@/api/user.api";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";

import { localstorageUtil } from "@/lib/localstorage";

import type {
  OTPResendDTO,
  OTPVerifyDTO,
} from "@/types/auth.type";
import type { ChangeAvailabilityDTO } from "@/types/user.type";

import type { ApiErrorResponse } from "@/types/error.response.type";
import type { OtpSession } from "@/types/otp.type";

const OTP_MAX_ATTEMPTS = 5;
const OTP_EXPIRY_SECONDS = 300;
const OTP_RESEND_COOLDOWN = 60;

const getStorageKey = (email: string) => `otp_session_${email}`;

const formatSeconds = (seconds: number) => {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(
    remainingSeconds,
  ).padStart(2, "0")}`;
};

const getRemainingSeconds = (timestamp: number) =>
  Math.max(0, Math.ceil((timestamp - Date.now()) / 1000));

const getErrorMessage = (err: unknown, fallback: string) => {
  const error = err as AxiosError<ApiErrorResponse>;

  return error.response?.data?.message || fallback;
};

// ==================== PROFILE PAGE ====================

export function ProfilePage() {
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();

  console.log(user);

  const resendOtpMutation = useResendOtpMutation();
  const verifyOtpMutation = useVerifyOtpMutation();
  const changeAvailabilityMutation = useChangeAvailabilityMutation();

  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpError, setOtpError] = useState("");

  const [secondsLeft, setSecondsLeft] = useState(0);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [attemptsUsed, setAttemptsUsed] = useState(0);

  const isSending = resendOtpMutation.isPending;
  const isVerifying = verifyOtpMutation.isPending;
  const isUpdatingAvailability = changeAvailabilityMutation.isPending;

  const email = user?.email || "";
  const isVerified = Boolean(user?.is_active);
  const isAgent = user?.role === "agent";
  const isAvailable = Boolean(user?.is_available);

  const isLocked = attemptsUsed >= OTP_MAX_ATTEMPTS;

  // ==================== OTP SESSION SYNC ====================

  useEffect(() => {
    if (!email || isVerified) return;

    const sync = () => {
      const session = localstorageUtil.get<OtpSession>(
        getStorageKey(email),
      );

      if (!session || Date.now() >= session.expiresAt) {
        localstorageUtil.remove(getStorageKey(email));

        setOtpSent(false);
        setSecondsLeft(0);
        setResendCooldown(0);
        setAttemptsUsed(0);

        return;
      }

      setOtpSent(true);
      setSecondsLeft(getRemainingSeconds(session.expiresAt));
      setResendCooldown(
        getRemainingSeconds(session.resendAvailableAt),
      );
      setAttemptsUsed(session.attempts);
    };

    sync();

    const timer = setInterval(sync, 1000);

    return () => clearInterval(timer);
  }, [email, isVerified]);

  if (!user) return null;

  // ==================== TOGGLE AVAILABILITY ====================

  const handleToggleAvailability = (nextAvailable: boolean) => {
    if (!isAgent || !user.id || isUpdatingAvailability) return;

    const payload: ChangeAvailabilityDTO = {
      available: nextAvailable,
    };

    changeAvailabilityMutation.mutate(
      { userId: user.id, payload },
      {
        onSuccess: (ok) => {
          if (!ok) return;

          useAuthStore.setState((state) => ({
            user: state.user
              ? { ...state.user, is_available: nextAvailable }
              : null,
          }));
        },
      },
    );
  };

  // ==================== REQUEST OTP ====================

  const handleRequestCode = async () => {
    if (!email || isSending || resendCooldown > 0) return;

    setOtpError("");

    try {
      const payload: OTPResendDTO = {
        email,
      };

      await resendOtpMutation.mutateAsync(payload);

      const now = Date.now();

      const session: OtpSession = {
        expiresAt: now + OTP_EXPIRY_SECONDS * 1000,
        resendAvailableAt: now + OTP_RESEND_COOLDOWN * 1000,
        attempts: 0,
      };

      localstorageUtil.set<OtpSession>(
        getStorageKey(email),
        session,
      );

      setSecondsLeft(OTP_EXPIRY_SECONDS);
      setResendCooldown(OTP_RESEND_COOLDOWN);
      setAttemptsUsed(0);
      setOtpCode("");
      setOtpSent(true);
    } catch (err) {
      setOtpError(
        getErrorMessage(err, "Failed to send verification code"),
      );
    }
  };

  // ==================== VERIFY OTP ====================

  const handleVerifyCode = async (
    e: React.FormEvent<HTMLFormElement>,
  ) => {
    e.preventDefault();

    if (
      !email ||
      isVerifying ||
      otpCode.trim().length !== 6 ||
      isLocked ||
      secondsLeft <= 0
    ) {
      return;
    }

    setOtpError("");

    try {
      const payload: OTPVerifyDTO = {
        email,
        otp: otpCode.trim(),
      };

      const ok = await verifyOtpMutation.mutateAsync(payload);

      if (!ok) {
        handleFailedAttempt("Invalid verification code");
        return;
      }

      localstorageUtil.remove(getStorageKey(email));

      setOtpSent(false);
      setOtpCode("");
      setOtpError("");
      setSecondsLeft(0);
      setResendCooldown(0);
      setAttemptsUsed(0);

      useAuthStore.setState((state) => ({
        user: state.user
          ? { ...state.user, is_active: true }
          : null,
      }));

      await queryClient.invalidateQueries({
        queryKey: ["users"],
      });
    } catch (err) {
      handleFailedAttempt(
        getErrorMessage(err, "Invalid verification code"),
      );
    }
  };

  // ==================== FAILED ATTEMPT ====================

  const handleFailedAttempt = (message: string) => {
    const storageKey = getStorageKey(email);
    const session = localstorageUtil.get<OtpSession>(storageKey);

    if (session) {
      const updatedSession: OtpSession = {
        ...session,
        attempts: session.attempts + 1,
      };

      localstorageUtil.set<OtpSession>(storageKey, updatedSession);
      setAttemptsUsed(updatedSession.attempts);
    }

    setOtpError(message);
  };

  // ==================== DERIVED STATES ====================

  const initials = (user.username || "U")
    .slice(0, 2)
    .toUpperCase();

  // ==================== UI ====================

  return (
    <div className="min-h-screen bg-slate-50/80 dark:bg-slate-950 p-6 lg:p-8 space-y-6 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Full-Width Top Bar */}

      <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/80 dark:border-slate-800">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-indigo-600 text-white font-bold text-sm flex items-center justify-center shadow-xs shrink-0">
            {initials}
          </div>

          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-lg font-semibold tracking-tight">
                {user.username}
              </h1>

              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-medium rounded-full ${isVerified
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500/20"
                    : "bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-1 ring-amber-500/20"
                  }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${isVerified ? "bg-emerald-500" : "bg-amber-500"
                    }`}
                />

                {isVerified ? "Email Verified" : "Email Unverified"}
              </span>

              {isAgent && (
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-medium rounded-full ${isAvailable
                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500/20"
                      : "bg-slate-500/10 text-slate-600 dark:text-slate-400 ring-1 ring-slate-500/20"
                    }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${isAvailable ? "bg-emerald-500" : "bg-slate-400"
                      }`}
                  />

                  {isAvailable ? "Available" : "Unavailable"}
                </span>
              )}
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {user.email}
            </p>
          </div>
        </div>
      </div>

      {/* 2-Column Content */}

      <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Account Information */}

        <section className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl shadow-xs divide-y divide-slate-100 dark:divide-slate-800/80">
          <div className="px-6 py-4 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-[13px] font-semibold text-slate-900 dark:text-slate-100">
                Account Information
              </h2>

              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Your portal identity, access role, and timestamps
              </p>
            </div>

            {isAgent && (
              <div className="flex items-center gap-2.5 shrink-0">
                <label
                  htmlFor="profile-availability-switch"
                  className="text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer select-none"
                >
                  {isUpdatingAvailability
                    ? "Updating..."
                    : isAvailable
                      ? "Available"
                      : "Unavailable"}
                </label>

                <Switch
                  id="profile-availability-switch"
                  checked={isAvailable}
                  disabled={isUpdatingAvailability}
                  onCheckedChange={handleToggleAvailability}
                />
              </div>
            )}
          </div>

          <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <User className="w-3.5 h-3.5 text-indigo-500" />
                <span>Username</span>
              </div>

              <p className="text-[14px] font-medium">
                {user.username}
              </p>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <Mail className="w-3.5 h-3.5 text-indigo-500" />
                <span>Email Address</span>
              </div>

              <p className="text-[14px] font-medium">
                {user.email}
              </p>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <Shield className="w-3.5 h-3.5 text-indigo-500" />
                <span>Role</span>
              </div>

              <p className="text-[13px] font-semibold uppercase tracking-wide">
                {user.role}
              </p>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <Award className="w-3.5 h-3.5 text-indigo-500" />
                <span>Level</span>
              </div>

              <p className="text-[13px] font-medium">
                {user.level || "N/A"}
              </p>
            </div>

            <div className="space-y-1 sm:col-span-2">
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <Hash className="w-3.5 h-3.5 text-indigo-500" />
                <span>User ID</span>
              </div>

              <p className="text-xs font-mono text-slate-600 dark:text-slate-300">
                {user.id}
              </p>
            </div>
          </div>

          <div className="px-6 py-3.5 bg-slate-50/60 dark:bg-slate-950/40 rounded-b-xl flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400 font-mono">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              Created:{" "}
              {user.created_at
                ? new Date(user.created_at).toLocaleString()
                : "N/A"}
            </span>

            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              Updated:{" "}
              {user.updated_at
                ? new Date(user.updated_at).toLocaleString()
                : "N/A"}
            </span>
          </div>
        </section>

        {/* Email Verification */}

        <aside className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl shadow-xs divide-y divide-slate-100 dark:divide-slate-800/80">
          <div className="px-5 py-4 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Email Verification
            </h3>

            {secondsLeft > 0 && !isVerified && (
              <span className="inline-flex items-center gap-1 text-xs font-mono font-medium text-indigo-600 dark:text-indigo-400">
                <Clock className="w-3.5 h-3.5" />
                {formatSeconds(secondsLeft)}
              </span>
            )}
          </div>

          <div className="p-5 space-y-4">
            {isVerified ? (
              <div className="flex items-start gap-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-3.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />

                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    Verified Account
                  </p>

                  <p className="text-xs text-emerald-600/90 dark:text-emerald-400/90 leading-relaxed">
                    Your email ownership is confirmed and active.
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />

                  <p>
                    Verify{" "}
                    <span className="font-medium text-slate-900 dark:text-white">
                      {user.email}
                    </span>{" "}
                    with a 6-digit one-time code (valid for 5 minutes).
                  </p>
                </div>

                {/* OTP Input */}

                {otpSent && (
                  <form
                    onSubmit={handleVerifyCode}
                    className="space-y-3 pt-1"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <label
                          htmlFor="profile-otp"
                          className="font-medium text-slate-600 dark:text-slate-400"
                        >
                          Enter 6-digit code
                        </label>

                        {attemptsUsed > 0 && !isLocked && (
                          <span className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                            {OTP_MAX_ATTEMPTS - attemptsUsed} tries left
                          </span>
                        )}
                      </div>

                      <input
                        id="profile-otp"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        disabled={
                          isVerifying || isLocked || secondsLeft <= 0
                        }
                        value={otpCode}
                        onChange={(e) => {
                          setOtpCode(
                            e.target.value.replace(/\D/g, "").slice(0, 6),
                          );
                          setOtpError("");
                        }}
                        placeholder="000000"
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-center font-mono text-base tracking-[0.35em] text-slate-900 dark:text-slate-100 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-50"
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={
                        isVerifying ||
                        isLocked ||
                        secondsLeft <= 0 ||
                        otpCode.length < 6
                      }
                      className="w-full h-9 text-xs bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg cursor-pointer"
                    >
                      {isVerifying ? "Verifying..." : "Confirm Code"}
                    </Button>
                  </form>
                )}

                {/* OTP Error */}

                {otpError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300 leading-relaxed"
                  >
                    {otpError}
                  </div>
                )}

                {/* Request / Resend OTP */}

                <Button
                  type="button"
                  variant={otpSent ? "outline" : "default"}
                  disabled={isSending || resendCooldown > 0}
                  onClick={handleRequestCode}
                  className={`w-full h-9 text-xs gap-1.5 rounded-lg cursor-pointer ${!otpSent
                      ? "bg-indigo-600 hover:bg-indigo-700 text-white"
                      : "border-slate-200 dark:border-slate-700"
                    }`}
                >
                  {otpSent ? (
                    <>
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${isSending ? "animate-spin" : ""
                          }`}
                      />

                      {isSending
                        ? "Sending..."
                        : resendCooldown > 0
                          ? `Resend in ${resendCooldown}s`
                          : "Request New Code"}
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />

                      {isSending
                        ? "Sending Code..."
                        : "Send Verification Code"}
                    </>
                  )}
                </Button>

                {isLocked && (
                  <p className="text-xs text-rose-600 dark:text-rose-400">
                    Maximum verification attempts reached. Request a new
                    code when the resend cooldown expires.
                  </p>
                )}
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

export default ProfilePage;

