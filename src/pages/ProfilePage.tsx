import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  User,
  Mail,
  Shield,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  Send,
  KeyRound,
  Clock,
} from "lucide-react";
import { useAuthStore } from "@/store/auth.store";
import { authService } from "@/api/auth.api";
import { Button } from "@/components/ui/button";

export function ProfilePage() {
  const navigate = useNavigate();

  const user = useAuthStore((state) => state.user);
  const isAuthLoading = useAuthStore((state) => state.isLoading);

  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 lg:p-8 flex items-center justify-center text-slate-500 dark:text-slate-400 transition-colors">
        <div className="flex items-center gap-2 text-xs font-mono">
          <div className="w-3.5 h-3.5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          Loading user profile...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 lg:p-8 flex flex-col items-center justify-center space-y-4 text-center transition-colors">
        <AlertCircle className="w-8 h-8 text-amber-500 dark:text-amber-400" />
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          Authentication Required
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Please sign in to view your profile.
        </p>
        <Button
          onClick={() => navigate("/login")}
          className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-medium text-xs h-8 px-3.5 rounded-md border border-slate-200 dark:border-slate-700 cursor-pointer transition-colors"
        >
          Go to Login
        </Button>
      </div>
    );
  }

  const isVerified = user.is_active;

  const handleSendOtp = async () => {
    if (!user.email || isSendingOtp) return;

    setFeedback(null);
    setIsSendingOtp(true);
    try {
      const sent = await authService.resendOtp({ email: user.email });
      if (sent) {
        setOtpSent(true);
        setFeedback({
          type: "success",
          message: `Verification code sent to ${user.email}.`,
        });
      } else {
        setFeedback({
          type: "error",
          message: "Unable to send verification code. Please try again.",
        });
      }
    } catch (error) {
      console.error("Failed to send OTP:", error);
      setFeedback({
        type: "error",
        message: "Failed to send verification code. Please try again.",
      });
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user.email || !otp.trim() || isVerifyingOtp) return;

    setFeedback(null);
    setIsVerifyingOtp(true);
    try {
      const verified = await authService.verifyOtp({
        email: user.email,
        otp: otp.trim(),
      });

      if (verified) {
        setOtp("");
        setOtpSent(false);
        useAuthStore.setState((state) => ({
          user: state.user
            ? {
              ...state.user,
              is_active: true,
              updated_at: new Date().toISOString(),
            }
            : null,
        }));
        setFeedback({
          type: "success",
          message: "Email verified successfully.",
        });
      } else {
        setFeedback({
          type: "error",
          message: "Invalid or expired verification code.",
        });
      }
    } catch (error) {
      console.error("Failed to verify OTP:", error);
      setFeedback({
        type: "error",
        message: "Verification failed. Check the code and try again.",
      });
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 lg:p-8 space-y-6 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            className="h-8 w-8 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900 rounded-md border border-slate-200 dark:border-slate-800 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">
              User Profile
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
              ID: {user.id}
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto space-y-6">
        {/* Profile Summary Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm dark:shadow-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-indigo-50 dark:bg-indigo-600/20 border border-indigo-100 dark:border-indigo-500/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold text-xl shrink-0">
              {user.username ? (
                user.username.charAt(0).toUpperCase()
              ) : (
                <User className="w-7 h-7" />
              )}
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                {user.username}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                {user.email}
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-full w-fit ${isVerified
                ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50"
                : "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800/50"
              }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${isVerified
                  ? "bg-emerald-500 dark:bg-emerald-400"
                  : "bg-amber-500 dark:bg-amber-400"
                }`}
            />
            {isVerified ? "Email Verified" : "Email Unverified"}
          </span>
        </div>

        {/* Account Details Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm dark:shadow-2xl space-y-6 transition-colors">
          <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Account Information
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5 bg-slate-50 dark:bg-slate-950/50 border border-slate-200/80 dark:border-slate-800/80 p-4 rounded-lg">
              <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs">
                <User className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>Username</span>
              </div>
              <p className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                {user.username}
              </p>
            </div>

            <div className="space-y-1.5 bg-slate-50 dark:bg-slate-950/50 border border-slate-200/80 dark:border-slate-800/80 p-4 rounded-lg">
              <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs">
                <Mail className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>Email Address</span>
              </div>
              <p className="text-xs font-medium text-slate-800 dark:text-slate-200 font-mono truncate">
                {user.email}
              </p>
            </div>

            <div className="space-y-1.5 bg-slate-50 dark:bg-slate-950/50 border border-slate-200/80 dark:border-slate-800/80 p-4 rounded-lg">
              <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs">
                <Shield className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>Role{user.level ? " & Level" : ""}</span>
              </div>
              <p className="text-xs font-medium text-slate-800 dark:text-slate-200 capitalize">
                {user.role}
                {user.level ? ` • Level ${user.level}` : ""}
              </p>
            </div>
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-500 font-mono">
            <div className="flex items-center gap-1.5">
              <Clock className="w-3 h-3 text-slate-400 dark:text-slate-600" />
              <span>
                Created:{" "}
                {user.created_at
                  ? new Date(user.created_at).toLocaleString()
                  : "N/A"}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock className="w-3 h-3 text-slate-400 dark:text-slate-600" />
              <span>
                Updated:{" "}
                {user.updated_at
                  ? new Date(user.updated_at).toLocaleString()
                  : "N/A"}
              </span>
            </div>
          </div>
        </div>

        {/* Email Verification Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm dark:shadow-2xl space-y-4 transition-colors">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Email Verification
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isVerified
                  ? "Your email address has been verified."
                  : "Request a one-time verification code to confirm ownership of your email address."}
              </p>
            </div>

            {!isVerified && (
              <Button
                type="button"
                disabled={isSendingOtp || !user.email}
                onClick={handleSendOtp}
                className="gap-1.5 h-8 px-3.5 text-xs bg-indigo-600 hover:bg-indigo-700 text-white rounded-md cursor-pointer transition-colors shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                {isSendingOtp
                  ? "Sending..."
                  : otpSent
                    ? "Resend Code"
                    : "Send Verification Code"}
              </Button>
            )}
          </div>

          {feedback && (
            <div
              className={`p-3 rounded-lg border text-xs flex items-center gap-2 ${feedback.type === "success"
                  ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300"
                  : "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300"
                }`}
            >
              {feedback.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          {isVerified ? (
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950/50 border border-slate-200/80 dark:border-slate-800/80 flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400 shrink-0" />
              <span>
                <span className="font-mono font-medium">{user.email}</span> is
                active and verified.
              </span>
            </div>
          ) : (
            <form
              onSubmit={handleVerifyOtp}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
            >
              <div className="relative flex-1">
                <KeyRound className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-slate-500" />
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="Enter OTP code from your email..."
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500 transition-all font-mono"
                />
              </div>

              <Button
                type="submit"
                disabled={!otp.trim() || isVerifyingOtp}
                className="h-8 px-4 text-xs bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white border border-slate-800 dark:border-slate-700 rounded-md cursor-pointer transition-colors"
              >
                {isVerifyingOtp ? "Verifying..." : "Verify Email"}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default ProfilePage;
