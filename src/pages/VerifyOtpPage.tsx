import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Mail, KeyRound, ArrowRight, CheckCircle2, RotateCw } from "lucide-react";
import { AuthShell } from "@/components/custom/AuthShell";
import { authService } from "@/api/auth.api";
import { getErrorMessage } from "@/lib/errors";

interface VerifyOtpLocationState {
  email?: string;
  registered?: boolean;
  unverified?: boolean;
}

const inputClass =
  "w-full rounded border border-slate-300 bg-white pl-10 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-ntc-600 focus:ring-2 focus:ring-ntc-100";

export function VerifyOtpPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as VerifyOtpLocationState | null) ?? {};

  const [email, setEmail] = useState(state.email ?? "");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState(
    state.registered
      ? "Account created. Enter the verification code we emailed you to activate your account."
      : state.unverified
        ? "Enter the code from your verification email, or request a new one below."
        : ""
  );
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [verified, setVerified] = useState(false);

  const handleVerify = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setIsVerifying(true);

    try {
      await authService.verifyOtp({ email: email.trim(), otp: otp.trim() });
      setVerified(true);
    } catch (err) {
      setError(getErrorMessage(err, "Verification failed. Please check the code and try again."));
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    setError("");
    setInfo("");

    if (!email.trim()) {
      setError("Enter your email address to receive a new code.");
      return;
    }

    setIsResending(true);
    try {
      await authService.resendOtp(email.trim());
      setInfo("A new verification code has been sent to your email.");
    } catch (err) {
      setError(getErrorMessage(err, "Could not resend the code. Please try again."));
    } finally {
      setIsResending(false);
    }
  };

  return (
    <AuthShell title="Verify your email" subtitle="Enter the one-time code sent to your email address.">
        {verified ? (
          <div className="space-y-6 text-center">
            <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-700 flex items-center gap-2 justify-center">
              <CheckCircle2 className="w-4 h-4" />
              Email verified. Your account is now active.
            </div>
            <button
              type="button"
              onClick={() => navigate("/login", { replace: true })}
              className="w-full flex items-center justify-center gap-2 rounded bg-ntc-700 hover:bg-ntc-800 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50 cursor-pointer"
            >
              Continue to sign in <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <form onSubmit={handleVerify} className="space-y-5">
            <div className="space-y-1.5">
              <label htmlFor="email" className="text-xs font-semibold text-slate-700">
                Email Address
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-4 h-4" />
                </span>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@ntc.net.np"
                  required
                  className={inputClass}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="otp" className="text-xs font-semibold text-slate-700">
                Verification Code
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <KeyRound className="w-4 h-4" />
                </span>
                <input
                  id="otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="Enter code"
                  required
                  className={`${inputClass} tracking-[0.3em] font-mono`}
                />
              </div>
            </div>

            {info && (
              <div className="p-3 rounded-lg bg-ntc-50 border border-ntc-200 text-xs text-ntc-700 font-medium">
                {info}
              </div>
            )}

            {error && (
              <div className="p-3 rounded bg-rose-50 border border-rose-200 text-xs text-rose-600 font-medium">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isVerifying}
              className="w-full flex items-center justify-center gap-2 rounded bg-ntc-700 hover:bg-ntc-800 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50 cursor-pointer"
            >
              {isVerifying ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Verifying...</span>
                </>
              ) : (
                <>
                  <span>Verify email</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleResend}
              disabled={isResending}
              className="w-full flex items-center justify-center gap-2 text-xs font-semibold text-ntc-700 underline-offset-2 hover:underline disabled:opacity-50 cursor-pointer"
            >
              <RotateCw className={`w-3.5 h-3.5 ${isResending ? "animate-spin" : ""}`} />
              {isResending ? "Sending..." : "Resend code"}
            </button>
          </form>
        )}

        <div className="text-center text-xs text-slate-500 border-t border-line pt-4">
          Back to{" "}
          <Link to="/login" className="font-semibold text-ntc-700 underline-offset-2 hover:underline ml-1">
            Sign in
          </Link>
        </div>
    </AuthShell>
  );
}

export default VerifyOtpPage;
