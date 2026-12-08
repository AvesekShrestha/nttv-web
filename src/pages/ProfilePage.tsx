import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { AlertCircle, LogOut, Moon, Sun } from "lucide-react";

import { Button } from "@/components/ui/button";
import { getProfile } from "@/api/profile.api";
import { useAuthStore } from "@/store/auth.store";
import { useThemeStore } from "@/store/theme.store";
import EmailVerification from "@/components/custom/EmailVerification";

// Shared theme classes (same palette as CreateTicketPage: slate surfaces, indigo accent).
const pageClass =
  "min-h-screen space-y-6 bg-slate-50 p-4 text-slate-900 dark:bg-slate-950 dark:text-slate-100 sm:p-6 lg:p-8";
const cardClass =
  "rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900";
const labelClass =
  "block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400";

export default function ProfilePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const authEmail = useAuthStore((s) => s.user?.email);
  const logout = useAuthStore((s) => s.logout);
  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);

  const { data: user, isPending, isError } = useQuery({
    queryKey: ["profile"],
    queryFn: getProfile,
  });

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      // the store clears local auth state in `finally`, so we still leave
    } finally {
      queryClient.clear(); // so the next user doesn't see cached profile data
      navigate("/login", { replace: true });
    }
  };

  if (isPending) {
    return (
      <div className={pageClass}>
        <p role="status" className="text-sm text-slate-500">
          Loading your profile…
        </p>
      </div>
    );
  }

  if (isError || !user) {
    return (
      <div className={pageClass}>
        <div
          role="alert"
          className="mx-auto flex max-w-3xl items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>Couldn't load your profile. Please try again.</span>
        </div>
      </div>
    );
  }

  // /user/me may not return email under this key, so fall back to the logged-in user.
  const email = user.email || authEmail || "";
  const displayName = user.full_name || user.username || email || "User";

  const initials =
    displayName
      .trim()
      .split(/\s+/)
      .map((w: string) => w[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "U";

  const memberSince = user.created_at
    ? new Date(user.created_at).toLocaleDateString()
    : null;

  const details = (
    [
      ["Username", user.username],
      ["Role", user.role],
      ["Team", user.team_name],
      ["Member since", memberSince],
    ] as [string, string | null | undefined][]
  ).filter(([, value]) => value);

  return (
    <div className={pageClass}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-semibold">My Profile</h1>
          <p className="mt-1 text-xs text-slate-500">
            Manage your account details and email verification.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
          >
            {theme === "dark" ? (
              <Sun className="size-4" />
            ) : (
              <Moon className="size-4" />
            )}
          </Button>
          <Button type="button" variant="outline" onClick={handleLogout}>
            <LogOut className="mr-2 size-4" />
            Log out
          </Button>
        </div>
      </header>

      <div className="mx-auto max-w-3xl space-y-6">
        <section className={`${cardClass} flex items-center gap-4 p-5`}>
          <div className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-lg font-semibold text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300">
            {initials}
          </div>

          <div className="min-w-0 space-y-1">
            <h2 className="truncate text-lg font-semibold">{displayName}</h2>
            <span className="inline-flex rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium capitalize text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
              {user.role}
            </span>
          </div>
        </section>

        <EmailVerification email={email} verified={!!user.is_email_verified} />

        {details.length > 0 && (
          <section className={`${cardClass} p-5`}>
            <h2 className={labelClass}>Account details</h2>

            <dl className="mt-3 divide-y divide-slate-200 text-sm dark:divide-slate-800">
              {details.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 py-3">
                  <dt className="text-slate-500">{label}</dt>
                  <dd className="break-words text-right font-medium">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </div>
    </div>
  );
}
