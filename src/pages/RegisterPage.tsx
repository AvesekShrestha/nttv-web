import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";

import ntcLogo from "../assets/ntc_logo.png";
import { useAuthStore } from "../store/auth.store";
import { AuthLayout } from "@/components/custom/AuthLayout";
import { ErrorAlert } from "@/components/custom/ErrorAlert";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/apiError";

export function RegisterPage() {
  const register = useAuthStore((state) => state.register);
  const isLoading = useAuthStore((state) => state.isLoading);

  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isLoading) return;

    setError("");

    if (password.trim().length < 8) {
      setError(
        "Password must be at least 8 characters (leading and trailing spaces don't count).",
      );
      return;
    }

    try {
      const trimmedEmail = email.trim();

      await register({
        username: username.trim(),
        email: trimmedEmail,
        password,
      });

      setPassword("");
      setShowPassword(false);
      setRegisteredEmail(trimmedEmail);
    } catch (err: unknown) {
      setError(
        getApiErrorMessage(
          err,
          "Registration failed. Please check your details and try again.",
        ),
      );
    }
  };

  return (
    <AuthLayout>
      {registeredEmail ? (
        <div className="space-y-6 text-center">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-xl border border-success/20 bg-success/10 text-success">
            <CheckCircle2 className="h-6 w-6" />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              Account created
            </h2>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Your account for{" "}
              <span className="break-all font-semibold text-foreground">
                {registeredEmail}
              </span>{" "}
              is ready. Would you like to verify your email with the OTP now or
              do it later?
            </p>
          </div>

          <div className="space-y-3">
            <Button
              type="button"
              onClick={() =>
                navigate("/verify-otp", {
                  replace: true,
                  state: { email: registeredEmail },
                })
              }
              className="h-11 w-full gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Verify email now</span>
              <ArrowRight className="h-4 w-4" />
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() =>
                navigate("/login", {
                  replace: true,
                  state: { email: registeredEmail },
                })
              }
              className="h-10 w-full rounded-xl text-xs font-semibold"
            >
              Verify later &amp; go to sign in
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="space-y-2 text-center lg:text-left">
            <div className="mb-2 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 lg:hidden">
              <img
                src={ntcLogo}
                alt="NTC logo"
                className="h-8 w-8 object-contain"
              />
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              Create an account
            </h2>
            <p className="text-xs text-muted-foreground">
              Enter your information to set up your portal access.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="username"
                className="text-xs font-semibold uppercase tracking-wider text-foreground"
              >
                Username
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username"
                  required
                  disabled={isLoading}
                  className="w-full rounded-xl border border-input bg-background py-2.5 pl-10 pr-3 text-sm text-foreground placeholder:text-muted-foreground outline-none transition-all focus:border-ring focus:ring-2 focus:ring-ring/30 disabled:opacity-50"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="text-xs font-semibold uppercase tracking-wider text-foreground"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  spellCheck={false}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@ntc.net.np"
                  required
                  disabled={isLoading}
                  className="w-full rounded-xl border border-input bg-background py-2.5 pl-10 pr-3 text-sm text-foreground placeholder:text-muted-foreground outline-none transition-all focus:border-ring focus:ring-2 focus:ring-ring/30 disabled:opacity-50"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="password"
                className="text-xs font-semibold uppercase tracking-wider text-foreground"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  required
                  minLength={8}
                  disabled={isLoading}
                  className="w-full rounded-xl border border-input bg-background py-2.5 pl-10 pr-10 text-sm text-foreground placeholder:text-muted-foreground outline-none transition-all focus:border-ring focus:ring-2 focus:ring-ring/30 disabled:opacity-50"
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  disabled={isLoading}
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Must be at least 8 characters long.
              </p>
            </div>

            {error && <ErrorAlert>{error}</ErrorAlert>}

            <button
              type="submit"
              disabled={isLoading}
              className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:bg-primary/90 disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <div
                    aria-hidden="true"
                    className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent"
                  />
                  <span>Creating account...</span>
                </>
              ) : (
                <>
                  <span>Create account</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <div className="border-t border-border pt-6 text-center text-xs text-muted-foreground">
            Already have an account?{" "}
            <Link
              to="/login"
              className="ml-1 font-semibold text-primary hover:underline"
            >
              Sign in
            </Link>
          </div>
        </>
      )}
    </AuthLayout>
  );
}
