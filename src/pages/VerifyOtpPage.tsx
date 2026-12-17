import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
} from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ShieldCheck,
  Clock,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  Mail,
} from "lucide-react";
import type { AxiosError } from "axios";

import {
  useResendOtpMutation,
  useVerifyOtpMutation,
} from "@/api/auth.api";

import { localstorageUtil } from "@/lib/localstorage";

import type { ApiErrorResponse } from "@/types/error.response.type";
import type { OtpSession } from "@/types/otp.type";

import ntcLogo from "@/assets/ntc_logo.png";

const OTP_LENGTH = 6;
const OTP_MAX_ATTEMPTS = 5;
const OTP_EXPIRY_SECONDS = 300;
const OTP_RESEND_COOLDOWN = 60;

type FormSubmitEvent = Parameters<
  NonNullable<React.ComponentProps<"form">["onSubmit"]>
>[0];

type OtpErrorReason = "wrong" | "expired" | "locked" | "other" | null;

const getStorageKey = (email: string) =>
  `otp_session_${email.trim().toLowerCase()}`;

const formatSeconds = (seconds: number) => {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(
    remainingSeconds,
  ).padStart(2, "0")}`;
};

const getRemainingSeconds = (timestamp: number) =>
  Math.max(0, Math.ceil((timestamp - Date.now()) / 1000));

const createOtpSession = (): OtpSession => {
  const now = Date.now();

  return {
    expiresAt: now + OTP_EXPIRY_SECONDS * 1000,
    resendAvailableAt: now + OTP_RESEND_COOLDOWN * 1000,
    attempts: 0,
  };
};

const getFriendlyOtpError = (error: unknown) => {
  const axiosError = error as AxiosError<ApiErrorResponse>;

  const message =
    axiosError.response?.data?.message ??
    "Something went wrong. Please try again.";

  const normalizedMessage = message.toLowerCase();
  const errorCode = axiosError.response?.data?.code?.toLowerCase() ?? "";

  let reason: Exclude<OtpErrorReason, null> = "other";

  if (
    errorCode.includes("expired") ||
    normalizedMessage.includes("expired")
  ) {
    reason = "expired";
  } else if (
    errorCode.includes("locked") ||
    normalizedMessage.includes("too many") ||
    normalizedMessage.includes("maximum attempts")
  ) {
    reason = "locked";
  } else if (
    errorCode.includes("invalid") ||
    normalizedMessage.includes("invalid") ||
    normalizedMessage.includes("incorrect") ||
    normalizedMessage.includes("wrong")
  ) {
    reason = "wrong";
  }

  return { message, reason };
};

const getInitialOtpState = (email: string) => {
  if (!email.trim()) {
    return {
      secondsLeft: 0,
      resendCooldown: 0,
      attemptsUsed: 0,
    };
  }

  const session = localstorageUtil.get<OtpSession>(
    getStorageKey(email),
  );

  if (!session) {
    return {
      secondsLeft: 0,
      resendCooldown: 0,
      attemptsUsed: 0,
    };
  }

  return {
    secondsLeft: getRemainingSeconds(session.expiresAt),
    resendCooldown: getRemainingSeconds(session.resendAvailableAt),
    attemptsUsed: session.attempts,
  };
};

export function VerifyOtpPage() {
  const location = useLocation();
  const initialEmail: unknown = location.state?.email;

  const [email, setEmail] = useState(
    typeof initialEmail === "string" ? initialEmail : "",
  );

  const [digits, setDigits] = useState<string[]>(
    Array(OTP_LENGTH).fill(""),
  );

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const resendOtpMutation = useResendOtpMutation();
  const verifyOtpMutation = useVerifyOtpMutation();

  const [pending, setPending] = useState<"verify" | "resend" | null>(null);

  const [error, setError] = useState("");
  const [errorReason, setErrorReason] = useState<OtpErrorReason>(null);
  const [infoMessage, setInfoMessage] = useState("");
  const [verified, setVerified] = useState(false);

  const [secondsLeft, setSecondsLeft] = useState(
    () => getInitialOtpState(
      typeof initialEmail === "string" ? initialEmail : "",
    ).secondsLeft,
  );

  const [resendCooldown, setResendCooldown] = useState(
    () => getInitialOtpState(
      typeof initialEmail === "string" ? initialEmail : "",
    ).resendCooldown,
  );

  const [attemptsUsed, setAttemptsUsed] = useState(
    () => getInitialOtpState(
      typeof initialEmail === "string" ? initialEmail : "",
    ).attemptsUsed,
  );

  const busy = pending !== null;
  const code = digits.join("");

  const isLocked =
    attemptsUsed >= OTP_MAX_ATTEMPTS || errorReason === "locked";

  const isExpired = errorReason === "expired";

  // Synchronize countdown timers with localStorage.
  useEffect(() => {
    const normalizedEmail = email.trim();

    const syncTimers = () => {
      if (!normalizedEmail || verified) {
        return;
      }

      const session = localstorageUtil.get<OtpSession>(
        getStorageKey(normalizedEmail),
      );

      if (!session) {
        setSecondsLeft(0);
        setResendCooldown(0);
        setAttemptsUsed(0);
        return;
      }

      const remaining = getRemainingSeconds(session.expiresAt);
      const cooldown = getRemainingSeconds(session.resendAvailableAt);

      setSecondsLeft(remaining);
      setResendCooldown(cooldown);
      setAttemptsUsed(session.attempts);

      if (remaining === 0) {
        setError("Your verification code has expired. Request a new code.");
        setErrorReason("expired");
      }
    };

    const interval = setInterval(syncTimers, 1000);

    return () => clearInterval(interval);
  }, [email, verified]);

  const handleDigitChange = (index: number, value: string) => {
    const clean = value.replace(/\D/g, "").slice(-1);

    const next = [...digits];
    next[index] = clean;

    setDigits(next);
    setError("");
    setErrorReason(null);

    if (clean && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleDigitKeyDown = (
    index: number,
    event: KeyboardEvent<HTMLInputElement>,
  ) => {
    if (
      event.key === "Backspace" &&
      !digits[index] &&
      index > 0
    ) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();

    const pasted = event.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, OTP_LENGTH);

    if (!pasted) return;

    const next = Array(OTP_LENGTH).fill("");

    pasted.split("").forEach((digit, index) => {
      next[index] = digit;
    });

    setDigits(next);
    setError("");
    setErrorReason(null);

    const focusIndex = Math.min(pasted.length, OTP_LENGTH - 1);

    inputRefs.current[focusIndex]?.focus();
  };

  // Update failed verification attempts in localStorage.
  const handleFailedAttempt = (
    message: string,
    reason: Exclude<OtpErrorReason, null> = "wrong",
  ) => {
    const storageKey = getStorageKey(email);
    const session = localstorageUtil.get<OtpSession>(storageKey);

    if (session) {
      const updatedSession: OtpSession = {
        ...session,
        attempts: session.attempts + 1,
      };

      localstorageUtil.set<OtpSession>(storageKey, updatedSession);

      setAttemptsUsed(updatedSession.attempts);

      if (updatedSession.attempts >= OTP_MAX_ATTEMPTS) {
        setError("Too many incorrect attempts. Request a new code.");
        setErrorReason("locked");
        return;
      }
    }

    setError(message);
    setErrorReason(reason);
  };

  async function handleVerify(event: FormSubmitEvent) {
    event.preventDefault();

    if (busy) return;

    setError("");
    setErrorReason(null);
    setInfoMessage("");

    const normalizedEmail = email.trim();

    if (!normalizedEmail) {
      setError("Please enter your email address.");
      return;
    }

    if (code.length !== OTP_LENGTH) {
      setError("Enter all 6 digits from your verification email.");
      return;
    }

    const storageKey = getStorageKey(normalizedEmail);

    const session = localstorageUtil.get<OtpSession>(storageKey);

    if (!session) {
      setError("Your verification session has expired. Request a new code.");
      setErrorReason("expired");
      return;
    }

    if (session.expiresAt <= Date.now()) {
      setSecondsLeft(0);
      setError("Your verification code has expired. Request a new code.");
      setErrorReason("expired");
      return;
    }

    if (session.attempts >= OTP_MAX_ATTEMPTS) {
      setAttemptsUsed(session.attempts);
      setError("Too many incorrect attempts. Request a new code.");
      setErrorReason("locked");
      return;
    }

    setPending("verify");

    try {
      const result = await verifyOtpMutation.mutateAsync({
        email: normalizedEmail,
        otp: code,
      });

      if (!result) {
        handleFailedAttempt(
          "Verification was not completed. Please try again.",
        );
        return;
      }

      localstorageUtil.remove(storageKey);

      setDigits(Array(OTP_LENGTH).fill(""));
      setSecondsLeft(0);
      setResendCooldown(0);
      setAttemptsUsed(0);

      setVerified(true);
    } catch (err: unknown) {
      const parsed = getFriendlyOtpError(err);

      if (parsed.reason === "expired" || parsed.reason === "locked") {
        setError(parsed.message);
        setErrorReason(parsed.reason);
      } else {
        handleFailedAttempt(parsed.message, parsed.reason);
      }
    } finally {
      setPending(null);
    }
  }

  async function handleResend() {
    if (busy || resendCooldown > 0) return;

    const normalizedEmail = email.trim();

    if (!normalizedEmail) {
      setError("Enter your email address first.");
      return;
    }

    setError("");
    setErrorReason(null);
    setInfoMessage("");

    setPending("resend");

    try {
      const result = await resendOtpMutation.mutateAsync({
        email: normalizedEmail,
      });

      if (!result) {
        setError("Could not send verification code. Please try again.");
        return;
      }

      const freshSession = createOtpSession();

      localstorageUtil.set<OtpSession>(
        getStorageKey(normalizedEmail),
        freshSession,
      );

      setSecondsLeft(OTP_EXPIRY_SECONDS);
      setResendCooldown(OTP_RESEND_COOLDOWN);
      setAttemptsUsed(0);

      setDigits(Array(OTP_LENGTH).fill(""));
      setErrorReason(null);

      setInfoMessage("A fresh 6-digit code was sent to your inbox.");

      inputRefs.current[0]?.focus();
    } catch (err: unknown) {
      const parsed = getFriendlyOtpError(err);

      setError(parsed.message);
      setErrorReason(parsed.reason);
    } finally {
      setPending(null);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50/90 p-6 dark:bg-slate-950 transition-colors">
      <section className="w-full max-w-md rounded-2xl border border-slate-200/90 bg-white p-8 shadow-xl dark:border-slate-800 dark:bg-slate-900 space-y-6">
        {/* Brand Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 p-1.5 ring-1 ring-blue-500/20 dark:bg-blue-500/10">
              <img
                src={ntcLogo}
                alt="Nepal Telecom"
                className="h-full w-full object-contain"
              />
            </div>

            <div>
              <span className="block text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                NTC PORTAL
              </span>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                Identity Verification
              </span>
            </div>
          </div>

          {secondsLeft > 0 && !verified && (
            <div
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-mono font-medium ${secondsLeft <= 60
                  ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-1 ring-amber-500/20"
                  : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                }`}
            >
              <Clock className="w-3.5 h-3.5" />
              {formatSeconds(secondsLeft)}
            </div>
          )}
        </div>

        {verified ? (
          <div className="space-y-5 py-2 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500/20">
              <ShieldCheck className="h-7 w-7" />
            </div>

            <div className="space-y-1.5">
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                Email verified
              </h1>

              <p
                role="status"
                className="text-[13px] text-slate-500 dark:text-slate-400"
              >
                Your email{" "}
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  {email}
                </span>{" "}
                has been confirmed.
              </p>
            </div>

            <Link
              to="/login"
              replace
              className="flex w-full items-center justify-center rounded-xl bg-[#003b7a] hover:bg-[#002d5c] dark:bg-blue-600 dark:hover:bg-blue-700 px-4 py-3 text-sm font-semibold text-white transition-colors"
            >
              Continue to Sign In
            </Link>
          </div>
        ) : (
          <>
            <div className="space-y-1.5">
              <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                Verify your email
              </h1>

              <p className="text-[13px] text-slate-500 dark:text-slate-400 leading-relaxed">
                Enter the 6-digit security code sent to your inbox. Codes
                expire after 5 minutes.
              </p>
            </div>

            <form onSubmit={handleVerify} className="space-y-5">
              {/* Email Input */}
              <div className="space-y-1.5">
                <label
                  htmlFor="verification-email"
                  className="text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  Email address
                </label>

                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />

                  <input
                    id="verification-email"
                    type="email"
                    autoComplete="email"
                    required
                    disabled={busy}
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setDigits(Array(OTP_LENGTH).fill(""));
                      setError("");
                      setErrorReason(null);
                      setInfoMessage("");
                      setAttemptsUsed(0);
                      setSecondsLeft(0);
                      setResendCooldown(0);
                    }}
                    placeholder="name@ntc.net.np"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-3.5 py-2.5 text-[13px] text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              </div>

              {/* 6-Digit OTP Boxes */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    Verification code
                  </label>

                  {attemptsUsed > 0 && !isLocked && (
                    <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                      {OTP_MAX_ATTEMPTS - attemptsUsed} of{" "}
                      {OTP_MAX_ATTEMPTS} attempts left
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-6 gap-2">
                  {digits.map((digit, index) => (
                    <input
                      key={index}
                      ref={(element) => {
                        inputRefs.current[index] = element;
                      }}
                      type="text"
                      inputMode="numeric"
                      autoComplete={index === 0 ? "one-time-code" : "off"}
                      maxLength={1}
                      disabled={busy || isLocked}
                      value={digit}
                      onChange={(event) =>
                        handleDigitChange(index, event.target.value)
                      }
                      onKeyDown={(event) =>
                        handleDigitKeyDown(index, event)
                      }
                      onPaste={handlePaste}
                      aria-label={`Digit ${index + 1}`}
                      className={`h-12 w-full rounded-xl border text-center font-mono text-lg font-semibold outline-none transition-all disabled:opacity-50 ${error
                          ? "border-rose-300 bg-rose-50/40 text-rose-700 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 dark:border-rose-500/40 dark:bg-rose-950/20 dark:text-rose-300"
                          : "border-slate-200 bg-slate-50/70 text-slate-900 focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                        }`}
                    />
                  ))}
                </div>
              </div>

              {/* Error Alert */}
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50/90 p-3 text-xs text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                  <span className="leading-relaxed">{error}</span>
                </div>
              )}

              {/* Success / Info Alert */}
              {infoMessage && (
                <div
                  role="status"
                  className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/90 p-3 text-xs text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-300"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-500" />
                  <span className="leading-relaxed">{infoMessage}</span>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={
                  busy ||
                  isLocked ||
                  secondsLeft <= 0 ||
                  code.length !== OTP_LENGTH
                }
                className="w-full rounded-xl bg-[#003b7a] hover:bg-[#002d5c] dark:bg-blue-600 dark:hover:bg-blue-700 px-4 py-3 text-sm font-semibold text-white shadow-sm disabled:opacity-50 transition-all cursor-pointer"
              >
                {pending === "verify"
                  ? "Verifying code..."
                  : "Verify email"}
              </button>

              {/* Resend Button */}
              <button
                type="button"
                disabled={busy || resendCooldown > 0}
                onClick={handleResend}
                className={`w-full inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium transition-all cursor-pointer disabled:opacity-60 ${isExpired || isLocked
                    ? "border-blue-300 bg-blue-50/70 text-blue-700 hover:bg-blue-100/80 dark:border-blue-500/40 dark:bg-blue-500/10 dark:text-blue-300"
                    : "border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800/60"
                  }`}
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${pending === "resend" ? "animate-spin" : ""
                    }`}
                />

                {pending === "resend"
                  ? "Sending new code..."
                  : resendCooldown > 0
                    ? `Resend code in ${resendCooldown}s`
                    : "Send new verification code"}
              </button>
            </form>

            <div className="border-t border-slate-100 dark:border-slate-800 pt-4 text-center">
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to sign in
              </Link>
            </div>
          </>
        )}
      </section>
    </main>
  );
}

export default VerifyOtpPage;
