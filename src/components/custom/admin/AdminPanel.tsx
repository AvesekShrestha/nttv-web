import type { ReactNode } from "react";
import { CheckCircle2 } from "lucide-react";

/** Shared building blocks for the admin management panels (users, teams, categories). */

interface PanelProps {
  title: string;
  description?: string;
  tone?: "default" | "danger";
  children: ReactNode;
}

export function Panel({ title, description, tone = "default", children }: PanelProps) {
  return (
    <section
      className={`bg-white border rounded ${tone === "danger" ? "border-red-200" : "border-line"}`}
    >
      <header
        className={`px-5 py-3 border-b ${tone === "danger" ? "border-red-200 bg-red-50/60" : "border-line bg-slate-50"}`}
      >
        <h2 className={`text-sm font-bold ${tone === "danger" ? "text-ntc-red" : "text-ntc-800"}`}>{title}</h2>
        {description && <p className="text-xs text-slate-500 mt-0.5">{description}</p>}
      </header>
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-semibold text-slate-700">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-slate-500">{hint}</span>}
    </label>
  );
}

export function SuccessNote({ children }: { children: ReactNode }) {
  return (
    <div role="status" className="flex items-start gap-2 p-3 rounded bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 font-medium">
      <CheckCircle2 className="w-4 h-4 shrink-0 mt-px" />
      <span>{children}</span>
    </div>
  );
}

export function StatusPill({ active }: { active: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
        active ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-slate-100 text-slate-600 border-slate-300"
      }`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${active ? "bg-emerald-500" : "bg-slate-400"}`} />
      {active ? "Active" : "Inactive"}
    </span>
  );
}
