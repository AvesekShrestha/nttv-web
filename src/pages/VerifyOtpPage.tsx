import { useRef, useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import { Link, useLocation } from "react-router-dom";
import { ShieldCheck } from "lucide-react";

import { authService } from "@/api/auth.api";
import ntcLogo from "@/assets/ntc_logo.png";

function errorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    const data = error.response?.data;

    if (typeof data?.message === "string") {
      return data.message;
    }

    if (typeof data?.detail === "string") {
      return data.detail;
    }

    if (!error.response) {
      return "Cannot reach the server. Please try again.";
    }
  }

  return "The request failed. Please try again.";
}

export function VerifyOtpPage() {
  const location = useLocation();
  const initialEmail: unknown = location.state?.email;

  const emailInput = useRef<HTMLInputElement>(null);

  const [email, setEmail] = useState(
    typeof initialEmail === "string" ? initialEmail : "",
  );
  const [otp, setOtp] = useState("");
  const [pending, setPending] = useState<
    "verify" | "resend" | null
  >(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [verified, setVerified] = useState(false);

  const busy = pending !== null;

  async function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (busy) return;

    setError("");
    setMessage("");

    if (!otp.trim()) {
      setError("Enter the code from your email.");
      return;
    }

    setPending("verify");

    try {
      const result = await authService.verifyOtp(
        email.trim(),
        otp.trim(),
      );

      if (!result) {
        setError("Verification was not completed. Please try again.");
        return;
      }

      setOtp("");
      setVerified(true);
    } catch (error: unknown) {
      setError(errorMessage(error));
    } finally {
      setPending(null);
    }
  }

  async function handleResend() {
    if (busy || !emailInput.current?.reportValidity()) {
      return;
    }

    setError("");
    setMessage("");
    setPending("resend");

    try {
      const result = await authService.resendOtp(email.trim());

      if (!result) {
        setError("The resend request was not completed.");
        return;
      }

      setOtp("");
      setMessage(
        "A new code has been requested. Check your inbox and spam folder, then use the newest code.",
      );
    } catch (error: unknown) {
      setError(errorMessage(error));
    } finally {
      setPending(null);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100";

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-slate-950">
      <section className="w-full max-w-md space-y-6 rounded-2xl border border-slate-200 bg-white p-8 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <img
            src={ntcLogo}
            alt="Nepal Telecom"
            className="size-12 object-contain"
          />
          <span className="font-semibold tracking-wide dark:text-white">
            NTC PORTAL
          </span>
        </div>

        {verified ? (
          <div className="space-y-4">
            <ShieldCheck
              aria-hidden="true"
              className="size-10 text-green-600"
            />

            <h1 className="text-2xl font-bold dark:text-white">
              Email verified
            </h1>

            <p role="status" className="text-sm text-slate-500">
              Your code was accepted. Continue to sign in.
            </p>

            <Link
              to="/login"
              replace
              className="block rounded-xl bg-[#003b7a] px-4 py-3 text-center text-sm font-semibold text-white"
            >
              Continue to login
            </Link>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              <h1 className="text-2xl font-bold dark:text-white">
                Verify your email
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Enter the verification code sent to your email.
              </p>
            </div>

            <form onSubmit={handleVerify} className="space-y-4">
              <div className="space-y-2">
                <label
                  htmlFor="verification-email"
                  className="text-sm font-medium dark:text-slate-200"
                >
                  Email address
                </label>
                <input
                  ref={emailInput}
                  id="verification-email"
                  type="email"
                  autoComplete="email"
                  required
                  disabled={busy}
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setOtp("");
                    setError("");
                    setMessage("");
                  }}
                  className={inputClass}
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="verification-code"
                  className="text-sm font-medium dark:text-slate-200"
                >
                  Verification code
                </label>
                <input
                  id="verification-code"
                  type="text"
                  autoComplete="one-time-code"
                  required
                  disabled={busy}
                  value={otp}
                  onChange={(event) => setOtp(event.target.value)}
                  placeholder="Enter your code"
                  className={`${inputClass} tracking-widest`}
                />
              </div>

              {error && (
                <p role="alert" className="text-sm text-rose-600">
                  {error}
                </p>
              )}

              {message && (
                <p role="status" className="text-sm text-green-600">
                  {message}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-[#003b7a] px-4 py-3 text-sm font-semibold text-white hover:bg-[#002d5c] disabled:opacity-50"
              >
                {pending === "verify" ? "Verifying…" : "Verify email"}
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={handleResend}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium disabled:opacity-50 dark:border-slate-700 dark:text-slate-200"
              >
                {pending === "resend"
                  ? "Requesting code…"
                  : "Resend code"}
              </button>
            </form>

            <Link
              to="/login"
              className="block text-center text-sm text-blue-600 dark:text-blue-400"
            >
              Back to login
            </Link>
          </>
        )}
      </section>
    </main>
  );
}
