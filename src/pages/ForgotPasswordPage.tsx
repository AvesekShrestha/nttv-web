import { useRef, useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";

import {
  useForgotPasswordMutation,
  useResetPasswordMutation,
} from "@/api/auth.api";
import { AuthLayout } from "@/components/custom/AuthLayout";
import { ErrorAlert } from "@/components/custom/ErrorAlert";
import {
  DEFAULT_OTP_EXPIRES_IN_SECONDS,
  DEFAULT_OTP_LENGTH,
  DEFAULT_RESEND_AFTER_SECONDS,
  formatClock,
  OtpInput,
  useOtpTimer,
} from "@/components/custom/OtpInput";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/apiError";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

type Step = "request" | "verify" | "reset" | "success";

export function ForgotPasswordPage() {
  const location = useLocation();
  const initialEmail =
    (location.state as { email?: string } | null)?.email?.trim() ?? "";

  const forgotPasswordMutation = useForgotPasswordMutation();
  const resetPasswordMutation = useResetPasswordMutation();

  const [step, setStep] = useState<Step>("request");
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [localError, setLocalError] = useState("");
  const [sentAt, setSentAt] = useState(0);

  const otpInputRef = useRef<HTMLInputElement>(null);

  const { expiresLeft, resendWait, expired } = useOtpTimer(
    step === "verify" ? sentAt : 0,
    DEFAULT_OTP_EXPIRES_IN_SECONDS,
    DEFAULT_RESEND_AFTER_SECONDS,
  );

  const isSending = forgotPasswordMutation.isPending;
  const isResetting = resetPasswordMutation.isPending;

  const serverError =
    step === "reset"
      ? resetPasswordMutation.isError
        ? getApiErrorMessage(
            resetPasswordMutation.error,
            "Failed to reset password. Check your code or request a new one.",
          )
        : ""
      : forgotPasswordMutation.isError
        ? getApiErrorMessage(
            forgotPasswordMutation.error,
            step === "verify"
              ? "Failed to resend reset code."
              : "Failed to request password reset.",
          )
        : "";

  const activeError = localError || serverError;

  const sendResetCode = (targetEmail: string, isResend = false) => {
    if (isSending || isResetting) return;

    const trimmed = targetEmail.trim();
    if (!trimmed || !EMAIL_PATTERN.test(trimmed)) {
      setLocalError("Please enter a valid email address.");
      return;
    }

    setLocalError("");
    resetPasswordMutation.reset();

    forgotPasswordMutation.mutate(
      { email: trimmed },
      {
        onSuccess: () => {
          setEmail(trimmed);
          setCode("");
          setSentAt(Date.now());
          setStep("verify");

          if (isResend) {
            window.setTimeout(() => otpInputRef.current?.focus(), 0);
          }
        },
      },
    );
  };

  const handleOtpContinue = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSending || expired) return;

    if (code.length !== DEFAULT_OTP_LENGTH) {
      setLocalError(`Enter the full ${DEFAULT_OTP_LENGTH}-digit code.`);
      otpInputRef.current?.focus();
      return;
    }

    setLocalError("");
    forgotPasswordMutation.reset();
    resetPasswordMutation.reset();
    setStep("reset");
  };

  const handleResetSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isResetting) return;

    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setLocalError(
        `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`,
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setLocalError("Passwords do not match.");
      return;
    }

    setLocalError("");

    resetPasswordMutation.mutate(
      {
        email: email.trim(),
        otp: code,
        new_password: newPassword,
        confirm_password: confirmPassword,
      },
      {
        onSuccess: () => {
          setCode("");
          setNewPassword("");
          setConfirmPassword("");
          setShowNewPassword(false);
          setShowConfirmPassword(false);
          setLocalError("");
          setStep("success");
        },
      },
    );
  };

  const handleBackToOtp = () => {
    resetPasswordMutation.reset();
    setLocalError("");
    setStep("verify");
  };

  const handleStartOver = () => {
    forgotPasswordMutation.reset();
    resetPasswordMutation.reset();
    setCode("");
    setNewPassword("");
    setConfirmPassword("");
    setShowNewPassword(false);
    setShowConfirmPassword(false);
    setLocalError("");
    setStep("request");
  };

  return (
    <AuthLayout>
      {step === "request" && (
        <>
          <div className="space-y-2 text-center lg:text-left">
            <div className="mb-2 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <KeyRound className="h-6 w-6" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Forgot password?
            </h1>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Enter your email address and we&apos;ll send you a{" "}
              {DEFAULT_OTP_LENGTH}-digit verification code.
            </p>
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              sendResetCode(email, false);
            }}
            noValidate
            className="space-y-5"
          >
            <div className="space-y-1.5">
              <label
                htmlFor="reset-email"
                className="text-xs font-semibold uppercase tracking-wider text-foreground"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="reset-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  spellCheck={false}
                  autoFocus
                  required
                  disabled={isSending}
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    if (localError) setLocalError("");
                    if (forgotPasswordMutation.isError) {
                      forgotPasswordMutation.reset();
                    }
                  }}
                  placeholder="name@ntc.net.np"
                  aria-invalid={Boolean(activeError)}
                  className="w-full rounded-xl border border-input bg-background py-2.5 pl-10 pr-3 text-sm text-foreground placeholder:text-muted-foreground outline-none transition-all focus:border-ring focus:ring-2 focus:ring-ring/30 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:focus:ring-destructive/20"
                />
              </div>
            </div>

            {activeError && <ErrorAlert>{activeError}</ErrorAlert>}

            <Button
              type="submit"
              disabled={isSending}
              className="h-11 w-full gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90"
            >
              {isSending ? (
                <>
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                  <span>Sending code...</span>
                </>
              ) : (
                <>
                  <span>Send verification code</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </form>
        </>
      )}

      {step === "verify" && (
        <>
          <div className="space-y-2 text-center">
            <div className="mx-auto mb-2 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Enter verification code
            </h1>
            <p className="text-xs leading-relaxed text-muted-foreground">
              If an account exists for{" "}
              <span className="break-all font-semibold text-foreground">
                {email}
              </span>
              , we sent a {DEFAULT_OTP_LENGTH}-digit code. Check your inbox and
              spam folder.
            </p>
          </div>

          <form onSubmit={handleOtpContinue} noValidate className="space-y-5">
            <OtpInput
              ref={otpInputRef}
              id="forgot-password-otp"
              value={code}
              disabled={isSending}
              hasError={Boolean(localError)}
              expiresInSeconds={DEFAULT_OTP_EXPIRES_IN_SECONDS}
              expiresLeft={expiresLeft}
              onChange={(next) => {
                setCode(next);
                if (localError) setLocalError("");
                if (forgotPasswordMutation.isError) {
                  forgotPasswordMutation.reset();
                }
              }}
            />

            {activeError && <ErrorAlert>{activeError}</ErrorAlert>}

            <div className="space-y-3">
              {!expired && (
                <Button
                  type="submit"
                  disabled={code.length < DEFAULT_OTP_LENGTH || isSending}
                  className="h-11 w-full gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90"
                >
                  <span>Continue</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              )}

              <Button
                type="button"
                variant="outline"
                disabled={isSending || (!expired && resendWait > 0)}
                onClick={() => sendResetCode(email, true)}
                className="h-10 w-full gap-2 text-xs font-semibold"
              >
                {isSending ? (
                  <>
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                    <span>Resending...</span>
                  </>
                ) : !expired && resendWait > 0 ? (
                  <span>Resend code in {formatClock(resendWait)}</span>
                ) : (
                  <>
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Resend code</span>
                  </>
                )}
              </Button>

              <Button
                type="button"
                variant="ghost"
                disabled={isSending}
                onClick={handleStartOver}
                className="h-9 w-full text-xs text-muted-foreground hover:text-foreground"
              >
                Use a different email address
              </Button>
            </div>
          </form>
        </>
      )}

      {step === "reset" && (
        <>
          <div className="space-y-2 text-center lg:text-left">
            <div className="mb-2 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <KeyRound className="h-6 w-6" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Create new password
            </h1>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Choose a new password for{" "}
              <span className="break-all font-semibold text-foreground">
                {email}
              </span>{" "}
              (at least {MIN_PASSWORD_LENGTH} characters).
            </p>
          </div>

          <form onSubmit={handleResetSubmit} noValidate className="space-y-5">
            <div className="space-y-1.5">
              <label
                htmlFor="new-password"
                className="text-xs font-semibold uppercase tracking-wider text-foreground"
              >
                New Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="new-password"
                  name="newPassword"
                  type={showNewPassword ? "text" : "password"}
                  autoComplete="new-password"
                  autoFocus
                  required
                  minLength={MIN_PASSWORD_LENGTH}
                  disabled={isResetting}
                  value={newPassword}
                  onChange={(event) => {
                    setNewPassword(event.target.value);
                    if (localError) setLocalError("");
                    if (resetPasswordMutation.isError) {
                      resetPasswordMutation.reset();
                    }
                  }}
                  placeholder="••••••••"
                  aria-invalid={Boolean(activeError)}
                  className="w-full rounded-xl border border-input bg-background py-2.5 pl-10 pr-10 text-sm text-foreground placeholder:text-muted-foreground outline-none transition-all focus:border-ring focus:ring-2 focus:ring-ring/30 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:focus:ring-destructive/20"
                />
                <button
                  type="button"
                  aria-label={
                    showNewPassword ? "Hide new password" : "Show new password"
                  }
                  aria-pressed={showNewPassword}
                  disabled={isResetting}
                  onClick={() => setShowNewPassword((value) => !value)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
                >
                  {showNewPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="confirm-password"
                className="text-xs font-semibold uppercase tracking-wider text-foreground"
              >
                Confirm New Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="confirm-password"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={MIN_PASSWORD_LENGTH}
                  disabled={isResetting}
                  value={confirmPassword}
                  onChange={(event) => {
                    setConfirmPassword(event.target.value);
                    if (localError) setLocalError("");
                    if (resetPasswordMutation.isError) {
                      resetPasswordMutation.reset();
                    }
                  }}
                  placeholder="••••••••"
                  aria-invalid={Boolean(activeError)}
                  className="w-full rounded-xl border border-input bg-background py-2.5 pl-10 pr-10 text-sm text-foreground placeholder:text-muted-foreground outline-none transition-all focus:border-ring focus:ring-2 focus:ring-ring/30 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:focus:ring-destructive/20"
                />
                <button
                  type="button"
                  aria-label={
                    showConfirmPassword
                      ? "Hide confirm password"
                      : "Show confirm password"
                  }
                  aria-pressed={showConfirmPassword}
                  disabled={isResetting}
                  onClick={() => setShowConfirmPassword((value) => !value)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {activeError && <ErrorAlert>{activeError}</ErrorAlert>}

            <div className="space-y-2">
              <Button
                type="submit"
                disabled={isResetting}
                className="h-11 w-full gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90"
              >
                {isResetting ? (
                  <>
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                    <span>Updating password...</span>
                  </>
                ) : (
                  <>
                    <span>Update password</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>

              <div className="flex items-center justify-center gap-4 pt-1">
                <Button
                  type="button"
                  variant="ghost"
                  disabled={isResetting}
                  onClick={handleBackToOtp}
                  className="h-9 text-xs text-muted-foreground hover:text-foreground"
                >
                  Change code
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={isResetting}
                  onClick={handleStartOver}
                  className="h-9 text-xs text-muted-foreground hover:text-foreground"
                >
                  Request new code
                </Button>
              </div>
            </div>
          </form>
        </>
      )}

      {step === "success" && (
        <div className="space-y-5 text-center">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-xl border border-success/20 bg-success/10 text-success">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Password updated
            </h1>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Your password for{" "}
              <span className="break-all font-semibold text-foreground">
                {email}
              </span>{" "}
              has been changed. Sign in with your new password.
            </p>
          </div>
          <Button
            asChild
            className="h-11 w-full gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90"
          >
            <Link to="/login">
              <span>Back to sign in</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      )}

      {step !== "success" && (
        <div className="border-t border-border pt-6 text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to sign in
          </Link>
        </div>
      )}
    </AuthLayout>
  );
}

export default ForgotPasswordPage;
