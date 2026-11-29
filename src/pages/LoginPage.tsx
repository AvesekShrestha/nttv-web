import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/auth.store";
import { Mail, Lock, Eye, EyeOff, ArrowRight } from "lucide-react";
import { AuthShell } from "@/components/custom/AuthShell";
import { getErrorCode, getErrorMessage, getErrorStatus } from "@/lib/errors";

export function LoginPage() {
  const login = useAuthStore((state) => state.login);
  const isLoading = useAuthStore((state) => state.isLoading);

  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [needsVerification, setNeedsVerification] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    try {
      await login({ email, password });
      navigate(from, { replace: true });
    } catch (err) {
      const code = getErrorCode(err);
      setNeedsVerification(code === "EMAIL_NOT_VERIFIED");

      if (code === "EMAIL_NOT_VERIFIED") {
        setError("Your account is not active yet. Verify your email with the code we sent to activate it.");
      } else if (code === "ALREADY_LOGGED_IN") {
        setError(
          "This account is already signed in on another browser or device. Please log out there first, then try again."
        );
      } else if (getErrorStatus(err) === 422) {
        setError("Please enter a valid email and a password of at least 8 characters.");
      } else {
        setError(getErrorMessage(err, "Invalid email or password. Please try again."));
      }
    }
  };

  return (
    <AuthShell title="Sign in" subtitle="Use your Nepal Telecom account credentials.">
          <form onSubmit={handleSubmit} className="space-y-5">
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
                  className="w-full rounded border border-slate-300 bg-white pl-10 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-ntc-600 focus:ring-2 focus:ring-ntc-100"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="text-xs font-semibold text-slate-700">
                  Password
                </label>
              </div>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </span>
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full rounded border border-slate-300 bg-white pl-10 pr-10 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-ntc-600 focus:ring-2 focus:ring-ntc-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded bg-rose-50 border border-rose-200 text-xs text-rose-600 font-medium space-y-2">
                <p>{error}</p>
                {needsVerification && (
                  <button
                    type="button"
                    onClick={() => navigate("/verify-otp", { state: { email: email.trim(), unverified: true } })}
                    className="inline-flex items-center h-8 px-3 rounded bg-ntc-700 hover:bg-ntc-800 text-white text-xs font-semibold cursor-pointer"
                  >
                    Verify my email
                  </button>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 rounded bg-ntc-700 hover:bg-ntc-800 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Sign in to account</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="text-center text-xs text-slate-500 border-t border-line pt-4 space-y-2">
            <div>
              Don't have an account?{" "}
              <Link
                to="/register"
                className="font-semibold text-ntc-700 underline-offset-2 hover:underline ml-1"
              >
                Register here
              </Link>
            </div>
            <div>
              Have a verification code?{" "}
              <Link
                to="/verify-otp"
                state={{ email }}
                className="font-semibold text-ntc-700 underline-offset-2 hover:underline ml-1"
              >
                Verify email
              </Link>
            </div>
          </div>
    </AuthShell>
  );
}
