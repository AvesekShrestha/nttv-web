import type { ReactNode } from "react";
import { ShieldCheck } from "lucide-react";

import ntcLogo from "@/assets/ntc_logo.png";

interface AuthLayoutProps {
  children: ReactNode;
}

export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="grid min-h-screen grid-cols-1 bg-background transition-colors lg:grid-cols-2">
      {/* Branding panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-linear-to-br from-[#003b7a] via-[#002d5c] to-[#001833] p-12 text-white lg:flex">
        <div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-blue-400/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-indigo-500/10 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-white/10 backdrop-blur-md">
            <img
              src={ntcLogo}
              alt="NTC Logo"
              className="h-full w-full object-contain"
            />
          </div>

          <span className="text-lg font-semibold tracking-wider">
            NTC PORTAL
          </span>
        </div>

        <div className="relative z-10 max-w-lg space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/20 px-3 py-1 text-xs font-medium text-blue-200">
            <ShieldCheck className="h-3.5 w-3.5" />
            Secure Enterprise Gateway
          </div>

          <h1 className="text-4xl font-extrabold leading-tight tracking-tight">
            Connecting Nepal, Empowering Communities.
          </h1>

          <p className="text-sm leading-relaxed text-slate-300">
            Access internal management tools, ticketing workflows, and
            operational dashboards securely through your verified credentials.
          </p>
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-6 text-xs text-slate-400">
          <span>
            &copy; {new Date().getFullYear()} Nepal Telecom. All rights reserved.
          </span>

          <span className="font-mono text-blue-300">v2.4.0-release</span>
        </div>
      </div>

      {/* Form card */}
      <div className="flex items-center justify-center p-6 sm:p-12 lg:p-16">
        <div className="w-full max-w-md space-y-8 rounded-2xl border border-border bg-card p-8 text-card-foreground shadow-xl transition-colors">
          {children}
        </div>
      </div>
    </div>
  );
}
