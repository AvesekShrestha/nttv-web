import { useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
  ArrowRight,
  Radio,
} from "lucide-react";

import { useAuthStore } from "../store/auth.store";
import ntcLogo from "@/assets/ntc_logo.png";

function getLoginError(error: unknown): string {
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

  return "Unable to sign in. Please check your details and try again.";
}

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

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isLoading) return;

    setError("");

    try {
      await login({
        email: email.trim(),
        password,
      });

      navigate(from, { replace: true });
    } catch (error: unknown) {
      setError(getLoginError(error));
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-slate-50 dark:bg-slate-950 transition-colors">
      {/* Branding panel */}
      <div className="hidden lg:flex flex-col justify-between p-12 bg-linear-to-br from-[#003b7a] via-[#002d5c] to-[#001833] text-white relative overflow-hidden">
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-blue-400/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />

        <div className="flex items-center gap-3 relative z-10">
          <div className="h-10 w-10 rounded-xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
            <img
              src={ntcLogo}
              alt="NTC Logo"
              className="w-full h-full object-contain"
            />
          </div>

          <span className="font-semibold text-lg tracking-wider">
            NTC PORTAL
          </span>
        </div>

        <div className="space-y-6 relative z-10 max-w-lg">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-200 text-xs font-medium">
            <ShieldCheck className="w-3.5 h-3.5" />
            Secure Enterprise Gateway
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight leading-tight">
            Connecting Nepal, Empowering Communities.
          </h1>

          <p className="text-slate-300 text-sm leading-relaxed">
            Access internal management tools, ticketing workflows, and
            operational dashboards securely through your verified credentials.
          </p>
        </div>

        <div className="text-xs text-slate-400 relative z-10 flex items-center justify-between border-t border-white/10 pt-6">
          <span>
            &copy; {new Date().getFullYear()} Nepal Telecom. All rights reserved.
          </span>

          <span className="font-mono text-blue-300">
            v2.4.0-release
          </span>
        </div>
      </div>

      {/* Login form */}
      <div className="flex items-center justify-center p-6 sm:p-12 lg:p-16">
        <div className="w-full max-w-md space-y-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 rounded-2xl shadow-xl dark:shadow-2xl transition-colors">
          <div className="text-center lg:text-left space-y-2">
            <div className="lg:hidden inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[#003b7a]/10 dark:bg-blue-500/10 text-[#003b7a] dark:text-blue-400 mb-2">
              <Radio className="w-6 h-6" />
            </div>

            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Welcome back
            </h2>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Please enter your credentials to access your portal.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider"
              >
                Email Address
              </label>

              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 dark:text-slate-500">
                  <Mail className="w-4 h-4" />
                </span>

                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="name@ntc.net.np"
                  required
                  disabled={isLoading}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950/50 pl-10 pr-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none focus:border-[#003b7a] dark:focus:border-blue-500 focus:ring-2 focus:ring-[#003b7a]/20 transition-all disabled:opacity-50"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="password"
                className="text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider"
              >
                Password
              </label>

              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 dark:text-slate-500">
                  <Lock className="w-4 h-4" />
                </span>

                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="••••••••"
                  required
                  disabled={isLoading}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950/50 pl-10 pr-10 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none focus:border-[#003b7a] dark:focus:border-blue-500 focus:ring-2 focus:ring-[#003b7a]/20 transition-all disabled:opacity-50"
                />

                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-xs text-rose-600 dark:text-rose-400 font-medium"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#003b7a] hover:bg-[#002d5c] dark:bg-blue-600 dark:hover:bg-blue-700 px-4 py-3 font-semibold text-white shadow-lg shadow-[#003b7a]/20 dark:shadow-none disabled:opacity-50 transition-all cursor-pointer text-sm"
            >
              {isLoading ? (
                <>
                  <div
                    aria-hidden="true"
                    className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"
                  />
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

          <div className="text-center text-xs">
            <Link
              to="/verify-otp"
              state={{ email: email.trim() }}
              className="font-semibold text-[#003b7a] dark:text-blue-400 hover:underline"
            >
              Verify your email or resend a code
            </Link>
          </div>

          <div className="text-center text-xs text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-6">
            Don&apos;t have an account?{" "}
            <Link
              to="/register"
              className="font-semibold text-[#003b7a] dark:text-blue-400 hover:underline ml-1"
            >
              Register here
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
