import { useEffect, useRef, useState, type FormEvent, type ClipboardEvent, type KeyboardEvent } from "react";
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

import { authService } from "@/api/auth.api";
import {
  OTP_MAX_ATTEMPTS,
  clearOtpSession,
  formatSeconds,
  getFriendlyOtpError,
  getOtpSession,
  startOtpSession,
} from "@/lib/otp-state";
import ntcLogo from "@/assets/ntc_logo.png";

const OTP_LENGTH = 6;

export function VerifyOtpPage() {
  const location = useLocation();
  const initialEmail: unknown = location.state?.email;

  const [email, setEmail] = useState(
    typeof initialEmail === "string" ? initialEmail : ""
  );
  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(""));
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const [pending, setPending] = useState<"verify" | "resend" | null>(null);
  const [error, setError] = useState("");
  const [errorReason, setErrorReason] = useState<
    "wrong" | "expired" | "locked" | "other" | null
  >(null);
  const [infoMessage, setInfoMessage] = useState("");
  const [verified, setVerified] = useState(false);

  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [resendCooldown, setResendCooldown] = useState<number>(0);
  const [attemptsUsed, setAttemptsUsed] = useState<number>(0);

  const busy = pending !== null;
  const code = digits.join("");

  // Sync countdown timers every second
  useEffect(() => {
    const syncTimers = () => {
      const session = getOtpSession(email);
      if (!session) {
        setSecondsLeft(0);
        setResendCooldown(0);
        setAttemptsUsed(0);
        return;
      }
      const now = Date.now();
      setSecondsLeft(Math.max(0, Math.ceil((session.expiresAt - now) / 1000)));
      setResendCooldown(
        Math.max(0, Math.ceil((session.resendAvailableAt - now) / 1000))
      );
      setAttemptsUsed(session.attempts);
    };

    syncTimers();
    const interval = setInterval(syncTimers, 1000);
    return () => clearInterval(interval);
  }, [email]);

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

  const handleDigitKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, OTP_LENGTH);
    if (!pasted) return;

    const next = Array(OTP_LENGTH).fill("");
    pasted.split("").forEach((ch, idx) => {
      next[idx] = ch;
    });
    setDigits(next);
    setError("");
    setErrorReason(null);

    const focusIndex = Math.min(pasted.length, OTP_LENGTH - 1);
    inputRefs.current[focusIndex]?.focus();
  };

  async function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    setError("");
    setErrorReason(null);
    setInfoMessage("");

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    if (code.length < OTP_LENGTH) {
      setError("Enter all 6 digits from your verification email.");
      return;
    }

    setPending("verify");

    try {
      const result = await authService.verifyOtp(email.trim(), code);

      if (!result) {
        setError("Verification was not completed. Please try again.");
        return;
      }

      clearOtpSession(email);
      setDigits(Array(OTP_LENGTH).fill(""));
      setVerified(true);
    } catch (err: unknown) {
      const parsed = getFriendlyOtpError(err, email);
      setError(parsed.message);
      setErrorReason(parsed.reason);
      const session = getOtpSession(email);
      setAttemptsUsed(session?.attempts ?? 0);
    } finally {
      setPending(null);
    }
  }

  async function handleResend() {
    if (busy || resendCooldown > 0) return;

    if (!email.trim()) {
      setError("Enter your email address first.");
      return;
    }

    setError("");
    setErrorReason(null);
    setInfoMessage("");
    setPending("resend");

    try {
      const result = await authService.resendOtp(email.trim());

      if (!result) {
        setError("Could not send verification code. Please try again.");
        return;
      }

      const fresh = startOtpSession(email);
      setSecondsLeft(Math.ceil((fresh.expiresAt - Date.now()) / 1000));
      setResendCooldown(Math.ceil((fresh.resendAvailableAt - Date.now()) / 1000));
      setAttemptsUsed(0);
      setDigits(Array(OTP_LENGTH).fill(""));
      setInfoMessage("A fresh 6-digit code was sent to your inbox.");
      inputRefs.current[0]?.focus();
    } catch (err: unknown) {
      const parsed = getFriendlyOtpError(err, email);
      setError(parsed.message);
      setErrorReason(parsed.reason);
    } finally {
      setPending(null);
    }
  }

  const isLocked = attemptsUsed >= OTP_MAX_ATTEMPTS || errorReason === "locked";
  const isExpired = errorReason === "expired";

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
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-mono font-medium ${
                secondsLeft <= 60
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
              <p role="status" className="text-[13px] text-slate-500 dark:text-slate-400">
                Your email <span className="font-medium text-slate-700 dark:text-slate-200">{email}</span> has been confirmed.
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
                Enter the 6-digit security code sent to your inbox. Codes expire after 5 minutes.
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
                      {OTP_MAX_ATTEMPTS - attemptsUsed} of {OTP_MAX_ATTEMPTS} attempts left
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-6 gap-2">
                  {digits.map((digit, index) => (
                    <input
                      key={index}
                      ref={(el) => {
                        inputRefs.current[index] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      autoComplete={index === 0 ? "one-time-code" : "off"}
                      maxLength={1}
                      disabled={busy || isLocked}
                      value={digit}
                      onChange={(e) => handleDigitChange(index, e.target.value)}
                      onKeyDown={(e) => handleDigitKeyDown(index, e)}
                      onPaste={handlePaste}
                      aria-label={`Digit ${index + 1}`}
                      className={`h-12 w-full rounded-xl border text-center font-mono text-lg font-semibold outline-none transition-all disabled:opacity-50 ${
                        error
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
                disabled={busy || isLocked || code.length < OTP_LENGTH}
                className="w-full rounded-xl bg-[#003b7a] hover:bg-[#002d5c] dark:bg-blue-600 dark:hover:bg-blue-700 px-4 py-3 text-sm font-semibold text-white shadow-sm disabled:opacity-50 transition-all cursor-pointer"
              >
                {pending === "verify" ? "Verifying code..." : "Verify email"}
              </button>

              {/* Resend Button with Cooldown */}
              <button
                type="button"
                disabled={busy || resendCooldown > 0}
                onClick={handleResend}
                className={`w-full inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium transition-all cursor-pointer disabled:opacity-60 ${
                  isExpired || isLocked
                    ? "border-blue-300 bg-blue-50/70 text-blue-700 hover:bg-blue-100/80 dark:border-blue-500/40 dark:bg-blue-500/10 dark:text-blue-300"
                    : "border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800/60"
                }`}
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${pending === "resend" ? "animate-spin" : ""}`}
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
