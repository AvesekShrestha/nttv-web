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
  Copy,
  Check,
  Calendar,
  Layers,
  Pencil,
  X,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";

import { useAuthStore } from "@/store/auth.store";
import {
  useResendOtpMutation,
  useVerifyOtpMutation,
} from "@/api/auth.api";

import {
  useChangeAvailabilityMutation,
  useUpdateUserMutation,
} from "@/api/user.api";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";

import { localstorageUtil } from "@/lib/localstorage";

import type {
  OTPResendDTO,
  OTPVerifyDTO,
} from "@/types/auth.type";
import type {
  ChangeAvailabilityDTO,
  UpdateUserDTO,
} from "@/types/user.type";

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

const formatDateTime = (value?: string) => {
  if (!value) return "N/A";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "N/A";

  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export function ProfilePage() {
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();

  const resendOtpMutation = useResendOtpMutation();
  const verifyOtpMutation = useVerifyOtpMutation();
  const changeAvailabilityMutation = useChangeAvailabilityMutation();
  const updateUserMutation = useUpdateUserMutation();

  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpError, setOtpError] = useState("");

  const [secondsLeft, setSecondsLeft] = useState(0);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [attemptsUsed, setAttemptsUsed] = useState(0);
  const [copiedId, setCopiedId] = useState(false);

  const [isEditing, setIsEditing] = useState(false);
  const [editUsername, setEditUsername] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editError, setEditError] = useState("");

  const isSending = resendOtpMutation.isPending;
  const isVerifying = verifyOtpMutation.isPending;
  const isUpdatingAvailability = changeAvailabilityMutation.isPending;
  const isSavingProfile = updateUserMutation.isPending;

  const email = user?.email || "";
  const isVerified = Boolean(user?.is_active);
  const isAgent = user?.role === "AGENT";
  const isAvailable = Boolean(user?.is_available);

  const isLocked = attemptsUsed >= OTP_MAX_ATTEMPTS;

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

  const handleStartEdit = () => {
    setEditUsername(user.username || "");
    setEditEmail(user.email || "");
    setEditError("");
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setEditError("");
    setIsEditing(false);
  };

  const handleSaveProfile = async (
    e: React.FormEvent<HTMLFormElement>,
  ) => {
    e.preventDefault();
    if (!user.id || isSavingProfile) return;

    const trimmedUsername = editUsername.trim();
    const trimmedEmail = editEmail.trim();

    if (!trimmedUsername || !trimmedEmail) {
      setEditError("Username and email are required");
      return;
    }

    const payload: UpdateUserDTO = {};
    if (trimmedUsername !== user.username) {
      payload.username = trimmedUsername;
    }
    if (trimmedEmail !== user.email) {
      payload.email = trimmedEmail;
    }

    if (Object.keys(payload).length === 0) {
      setIsEditing(false);
      return;
    }

    setEditError("");

    try {
      await updateUserMutation.mutateAsync({
        userId: user.id,
        payload,
      });
      setIsEditing(false);
    } catch (err) {
      setEditError(getErrorMessage(err, "Failed to update profile"));
    }
  };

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

  const handleCopyId = async () => {
    const textToCopy = String(user.id ?? "");
    if (!textToCopy) return;

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(textToCopy);
      } else {
        throw new Error("Clipboard API unavailable");
      }
    } catch {
      const textArea = document.createElement("textarea");
      textArea.value = textToCopy;
      textArea.style.position = "fixed";
      textArea.style.left = "-9999px";
      textArea.style.top = "-9999px";
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      document.execCommand("copy");
      document.body.removeChild(textArea);
    }

    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1800);
  };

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

  const initials = (user.username || "U")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 sm:p-6 lg:p-10 text-slate-900 dark:text-slate-100 transition-colors">
      <div className="max-w-5xl mx-auto space-y-6">
        <section className="relative overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <div className="relative h-28 sm:h-32 w-full bg-linear-to-r from-indigo-600 via-blue-600 to-sky-500 dark:from-indigo-700 dark:via-blue-700 dark:to-slate-900 overflow-hidden">
            <div
              aria-hidden="true"
              className="absolute inset-0 opacity-20"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 20% 50%, rgba(255,255,255,0.6) 0%, transparent 45%), radial-gradient(circle at 80% 20%, rgba(255,255,255,0.45) 0%, transparent 40%)",
              }}
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 opacity-[0.08]"
              style={{
                backgroundImage:
                  "linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)",
                backgroundSize: "28px 28px",
              }}
            />
          </div>

          <div className="px-6 sm:px-8 pb-7">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5 -mt-12 sm:-mt-14 relative z-10">
              <div className="flex flex-col sm:flex-row sm:items-start gap-4 sm:gap-5">
                <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-linear-to-br from-indigo-600 to-blue-600 text-white flex items-center justify-center text-3xl sm:text-4xl font-bold tracking-tight ring-4 ring-white dark:ring-slate-900 shadow-lg shrink-0 select-none">
                  {initials}
                  <span
                    title={isVerified ? "Verified Account" : "Pending Verification"}
                    className={`absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full ring-4 ring-white dark:ring-slate-900 shadow-sm ${isVerified
                      ? "bg-emerald-500 text-white"
                      : "bg-amber-500 text-white"
                      }`}
                  >
                    {isVerified ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5" />
                    )}
                  </span>
                </div>

                <div className="space-y-1.5 sm:pt-16">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
                      {user.username}
                    </h1>

                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-semibold rounded-full ${isVerified
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 ring-1 ring-emerald-500/25"
                        : "bg-amber-500/10 text-amber-700 dark:text-amber-400 ring-1 ring-amber-500/25"
                        }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${isVerified ? "bg-emerald-500" : "bg-amber-500 animate-pulse"
                          }`}
                      />
                      {isVerified ? "Verified" : "Unverified"}
                    </span>
                  </div>

                  <p className="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{user.email}</span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:pt-16">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/70 text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                  <Shield className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                  {user.role}
                </span>

                {user.level && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200/70 dark:border-indigo-500/25 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                    <Layers className="w-3.5 h-3.5" />
                    {user.level}
                  </span>
                )}
              </div>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <section className="lg:col-span-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Account Details
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Your portal identity, access level, and system metadata
                </p>
              </div>

              {!isEditing && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleStartEdit}
                  className="h-8 px-3 text-xs font-semibold gap-1.5 rounded-lg border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit
                </Button>
              )}
            </div>

            <form onSubmit={handleSaveProfile}>
              <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="group rounded-xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 p-4 transition-colors hover:border-indigo-200 dark:hover:border-indigo-500/30">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                      <User className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <label
                        htmlFor={isEditing ? "profile-edit-username" : undefined}
                        className="text-[11px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500 block"
                      >
                        Username
                      </label>
                      {isEditing ? (
                        <input
                          id="profile-edit-username"
                          type="text"
                          disabled={isSavingProfile}
                          value={editUsername}
                          onChange={(e) => {
                            setEditUsername(e.target.value);
                            setEditError("");
                          }}
                          className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-50"
                        />
                      ) : (
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate mt-0.5">
                          {user.username}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="group rounded-xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 p-4 transition-colors hover:border-indigo-200 dark:hover:border-indigo-500/30">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <label
                        htmlFor={isEditing ? "profile-edit-email" : undefined}
                        className="text-[11px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500 block"
                      >
                        Email Address
                      </label>
                      {isEditing ? (
                        <input
                          id="profile-edit-email"
                          type="email"
                          disabled={isSavingProfile}
                          value={editEmail}
                          onChange={(e) => {
                            setEditEmail(e.target.value);
                            setEditError("");
                          }}
                          className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-50"
                        />
                      ) : (
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate mt-0.5">
                          {user.email}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="group rounded-xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 p-4 transition-colors hover:border-indigo-200 dark:hover:border-indigo-500/30">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-50 dark:bg-violet-500/10 text-violet-600 dark:text-violet-400">
                      <Shield className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                        Access Role
                      </p>
                      <p className="text-sm font-semibold uppercase tracking-wide text-slate-900 dark:text-slate-100 mt-0.5">
                        {user.role}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="group rounded-xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 p-4 transition-colors hover:border-indigo-200 dark:hover:border-indigo-500/30">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-50 dark:bg-sky-500/10 text-sky-600 dark:text-sky-400">
                      <Award className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                        Level
                      </p>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate mt-0.5">
                        {user.level || "N/A"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="sm:col-span-2 rounded-xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 p-4 flex items-center justify-between gap-3 transition-colors hover:border-indigo-200 dark:hover:border-indigo-500/30">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      <Hash className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                        User ID
                      </p>
                      <p className="text-xs sm:text-[13px] font-mono text-slate-700 dark:text-slate-300 truncate mt-0.5">
                        {user.id}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyId}
                    className="cursor-pointer inline-flex items-center gap-1.5 shrink-0 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:border-indigo-300 dark:hover:border-indigo-500/40 transition-all"
                    title="Copy User ID"
                  >
                    {copiedId ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                        <span className="text-emerald-600 dark:text-emerald-400">
                          Copied
                        </span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Copy</span>
                      </>
                    )}
                  </button>
                </div>

                {isEditing && (
                  <div className="sm:col-span-2 space-y-3 pt-1">
                    {editError && (
                      <div
                        role="alert"
                        className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300 leading-relaxed"
                      >
                        {editError}
                      </div>
                    )}

                    <div className="flex items-center justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={isSavingProfile}
                        onClick={handleCancelEdit}
                        className="h-9 px-3.5 text-xs font-semibold gap-1.5 rounded-xl border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={isSavingProfile}
                        className="h-9 px-4 text-xs font-semibold gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        {isSavingProfile ? "Saving..." : "Save Changes"}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </form>

            <div className="px-6 py-3.5 bg-slate-50/80 dark:bg-slate-950/60 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                Created: {formatDateTime(user.created_at)}
              </span>

              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                Updated: {formatDateTime(user.updated_at)}
              </span>
            </div>
          </section>

          <aside className="space-y-6">
            {isAgent && (
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Availability Status
                  </h3>

                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${isAvailable
                      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 ring-1 ring-emerald-500/20"
                      : "bg-slate-500/10 text-slate-600 dark:text-slate-400 ring-1 ring-slate-500/20"
                      }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${isAvailable ? "bg-emerald-500 animate-pulse" : "bg-slate-400"
                        }`}
                    />
                    {isAvailable ? "Online" : "Offline"}
                  </span>
                </div>

                <div className="p-5 flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <label
                      htmlFor="profile-availability-switch"
                      className="text-sm font-semibold text-slate-900 dark:text-slate-100 cursor-pointer select-none block"
                    >
                      {isUpdatingAvailability
                        ? "Updating status..."
                        : isAvailable
                          ? "Available for tickets"
                          : "Currently unavailable"}
                    </label>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      {isAvailable
                        ? "New tickets can be assigned to you."
                        : "You won't receive new ticket assignments."}
                    </p>
                  </div>

                  <Switch
                    id="profile-availability-switch"
                    checked={isAvailable}
                    disabled={isUpdatingAvailability}
                    onCheckedChange={handleToggleAvailability}
                    className="shrink-0"
                  />
                </div>
              </div>
            )}

            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Security & Verification
                </h3>

                {secondsLeft > 0 && !isVerified && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200/60 dark:border-indigo-500/20 text-[11px] font-mono font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                    <Clock className="w-3 h-3" />
                    {formatSeconds(secondsLeft)}
                  </span>
                )}
              </div>

              <div className="p-5 space-y-4">
                {isVerified ? (
                  <div className="rounded-xl bg-linear-to-br from-emerald-50 to-teal-50/50 dark:from-emerald-500/10 dark:to-teal-500/5 border border-emerald-200/70 dark:border-emerald-500/20 p-5 text-center space-y-3">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 ring-8 ring-emerald-500/5">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>

                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-300">
                        Email Verified
                      </p>
                      <p className="text-xs text-emerald-700/90 dark:text-emerald-400/80 leading-relaxed">
                        Your email address ownership is confirmed and your account is fully active.
                      </p>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-start gap-3 rounded-xl bg-amber-50/80 dark:bg-amber-500/10 border border-amber-200/70 dark:border-amber-500/20 p-3.5 text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                      <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      <p>
                        Verify{" "}
                        <span className="font-semibold text-amber-950 dark:text-amber-200 break-all">
                          {user.email}
                        </span>{" "}
                        with a 6-digit code. Codes expire after 5 minutes.
                      </p>
                    </div>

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
                              Verification code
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
                            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-center font-mono text-lg font-semibold tracking-[0.4em] text-slate-900 dark:text-slate-100 outline-none transition-all focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 disabled:opacity-50"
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
                          className="w-full h-10 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-xs cursor-pointer"
                        >
                          {isVerifying ? "Verifying..." : "Confirm Code"}
                        </Button>
                      </form>
                    )}

                    {otpError && (
                      <div
                        role="alert"
                        className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300 leading-relaxed"
                      >
                        {otpError}
                      </div>
                    )}

                    <Button
                      type="button"
                      variant={otpSent ? "outline" : "default"}
                      disabled={isSending || resendCooldown > 0}
                      onClick={handleRequestCode}
                      className={`w-full h-10 text-xs font-semibold gap-2 rounded-xl cursor-pointer ${!otpSent
                        ? "bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs"
                        : "border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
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
                      <p className="text-xs text-rose-600 dark:text-rose-400 leading-relaxed">
                        Maximum verification attempts reached. Request a new code when the resend cooldown expires.
                      </p>
                    )}
                  </>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

export default ProfilePage;
