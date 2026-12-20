import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, LayoutDashboard, LogOut, ShieldAlert } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import { useAuthStore } from "@/store/auth.store";

export function UnauthorizedPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);

  const handleGoBack = () => {
    const historyIdx =
      (window.history.state as { idx?: number } | null)?.idx ?? 0;

    if (historyIdx > 0) {
      navigate(-1);
    } else {
      navigate("/dashboard", { replace: true });
    }
  };

  const handleSwitchAccount = () => {
    useAuthStore.getState().logout();
    queryClient.clear();
    navigate("/login", { replace: true });
  };

  const displayRole = user?.role ? user.role.toLowerCase() : null;

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-12">
      <section className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive ring-1 ring-destructive/20">
          <ShieldAlert className="h-7 w-7" aria-hidden="true" />
        </div>

        <p className="text-xs font-semibold uppercase tracking-widest text-destructive">
          Error 403
        </p>

        <h1 className="mt-2 text-2xl font-bold tracking-tight text-foreground">
          Access denied
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          You don&apos;t have permission to view this page. Contact an
          administrator if you believe this is a mistake.
        </p>

        {user && (
          <div className="mt-5 rounded-xl border border-border bg-muted/50 px-4 py-3 text-xs text-muted-foreground">
            Signed in as{" "}
            <span className="font-semibold text-foreground">
              {user.username}
            </span>
            {displayRole && (
              <>
                {" "}
                (
                <span className="font-medium capitalize text-foreground">
                  {displayRole}
                </span>
                )
              </>
            )}
          </div>
        )}

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={handleGoBack}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-input bg-background px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Go back
          </button>

          <Link
            to="/dashboard"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
            Dashboard
          </Link>
        </div>

        {user && (
          <button
            type="button"
            onClick={handleSwitchAccount}
            className="mt-4 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Sign in with a different account
          </button>
        )}
      </section>
    </main>
  );
}
