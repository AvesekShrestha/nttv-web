import type { ReactNode } from "react";
import ntcLogo from "@/assets/ntc_logo.png";

interface AuthShellProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

/** Corporate sign-in frame: NTC header bar, grey page, centred white panel. */
export function AuthShell({ title, subtitle, children }: AuthShellProps) {
  return (
    <div className="min-h-screen flex flex-col bg-page text-slate-800">
      <header className="bg-ntc-700 text-white border-b-[3px] border-ntc-red">
        <div className="max-w-6xl mx-auto h-16 px-4 flex items-center gap-3">
          <img src={ntcLogo} alt="Nepal Telecom" className="h-10 w-auto" />
          <div className="leading-tight">
            <p className="text-base font-bold tracking-wide">Nepal Telecom</p>
            <p className="text-[11px] text-ntc-100">नेपाल टेलिकम · Smart NTTV Service Desk</p>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-start sm:items-center justify-center px-4 py-10">
        <div className="w-full max-w-md bg-white border border-line rounded">
          <div className="border-b border-line px-6 py-4">
            <h1 className="text-lg font-bold text-ntc-800">{title}</h1>
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          <div className="px-6 py-6 space-y-5">{children}</div>
        </div>
      </main>

      <footer className="bg-ntc-900 text-ntc-100 text-[11px]">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap justify-between gap-2">
          <span>&copy; {new Date().getFullYear()} Nepal Telecom. All rights reserved.</span>
          <span>Authorised users only. Activity may be monitored.</span>
        </div>
      </footer>
    </div>
  );
}

export default AuthShell;
