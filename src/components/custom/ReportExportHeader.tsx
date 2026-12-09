import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import {
  loadReportData,
  exportExcel,
  exportPdf,
  describeView,
  ExportError,
  type DateRange,
  type ExportScope,
  type ViewState,
} from "@/lib/reportExport";

type Kind = "pdf" | "excel";

const DownloadIcon = () => (
  <svg
    viewBox="0 0 24 24"
    className="h-4 w-4"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 3v12" />
    <path d="m7 10 5 5 5-5" />
    <path d="M5 21h14" />
  </svg>
);

const SCOPES: { key: ExportScope; label: string }[] = [
  { key: "view", label: "Current view" },
  { key: "full", label: "Full report" },
];

export default function ReportExportHeader({
  range,
  view,
}: {
  range: DateRange;
  view: ViewState;
}) {
  const queryClient = useQueryClient();
  const [scope, setScope] = useState<ExportScope>("view");
  const [busy, setBusy] = useState<Kind | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async (kind: Kind) => {
    setBusy(kind);
    setError(null);
    try {
      const data = await loadReportData(queryClient, scope, range, view);
      if (kind === "pdf") await exportPdf(data);
      else await exportExcel(data);
    } catch (e) {
      console.error(e);
      setError(
        e instanceof ExportError ? e.message : "Export failed. Please try again.",
      );
    } finally {
      setBusy(null);
    }
  };

  const btn =
    "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors disabled:cursor-not-allowed disabled:opacity-60";

  return (
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-4 shadow-sm dark:shadow-xl">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Download report
          </h2>

          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/50 p-0.5">
            {SCOPES.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => setScope(s.key)}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${scope === s.key
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                  }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
          {scope === "full"
            ? "Everything: all agents, all tickets and distributions (no filters)."
            : `Exports what you're looking at: ${describeView(view)}`}
        </p>
        {error && (
          <p className="mt-1 text-xs text-red-600 dark:text-red-400">{error}</p>
        )}
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => run("pdf")}
          disabled={busy !== null}
          className={`${btn} bg-blue-600 hover:bg-blue-700`}
        >
          <DownloadIcon />
          {busy === "pdf" ? "Preparing PDF…" : "Download PDF"}
        </button>
        <button
          type="button"
          onClick={() => run("excel")}
          disabled={busy !== null}
          className={`${btn} bg-emerald-600 hover:bg-emerald-700`}
        >
          <DownloadIcon />
          {busy === "excel" ? "Preparing Excel…" : "Download Excel"}
        </button>
      </div>
    </section>
  );
}
