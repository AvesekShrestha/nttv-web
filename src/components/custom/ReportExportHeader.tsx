import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Download, FileSpreadsheet, FileText } from "lucide-react";

import { ErrorAlert } from "@/components/custom/ErrorAlert";
import {
  loadReportData,
  exportCsv,
  exportExcel,
  exportPdf,
  describeView,
  ExportError,
  type CsvDataset,
  type DateRange,
  type ExportScope,
  type NameMaps,
  type ViewState,
} from "@/lib/reportExport";

type Kind = "pdf" | "excel" | "csv";

const SCOPES: { key: ExportScope; label: string }[] = [
  { key: "view", label: "Current view" },
  { key: "full", label: "Full report" },
];

const CSV_OPTIONS: { value: CsvDataset; label: string }[] = [
  { value: "tickets", label: "Tickets CSV" },
  { value: "leaderboard", label: "Leaderboard CSV" },
  { value: "distributions", label: "Distributions CSV" },
  { value: "performance", label: "Performance CSV" },
  { value: "activity_log", label: "Activity Log CSV" },
];

export default function ReportExportHeader({
  range,
  view,
  names,
  disabled = false,
}: {
  range: DateRange;
  view: ViewState;
  names: NameMaps;
  disabled?: boolean;
}) {
  const queryClient = useQueryClient();
  const [scope, setScope] = useState<ExportScope>("view");
  const [csvDataset, setCsvDataset] = useState<CsvDataset>("tickets");
  const [busy, setBusy] = useState<Kind | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async (kind: Kind) => {
    setBusy(kind);
    setError(null);
    try {
      const data = await loadReportData(queryClient, scope, range, view, names, {
        needAllScores: kind === "csv" && csvDataset === "activity_log",
      });
      if (kind === "pdf") await exportPdf(data);
      else if (kind === "excel") await exportExcel(data);
      else exportCsv(data, csvDataset);
    } catch (e) {
      console.error(e);
      setError(
        e instanceof ExportError
          ? e.message
          : "Export failed. Please try again.",
      );
    } finally {
      setBusy(null);
    }
  };

  const isDisabled = disabled || busy !== null;

  return (
    <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-sm font-semibold text-foreground">Export</h2>
            <div className="inline-flex rounded-lg border border-border bg-muted p-0.5">
              {SCOPES.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setScope(s.key)}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                    scope === s.key
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
          <p className="mt-1 truncate text-xs text-muted-foreground">
            {scope === "full"
              ? "All dates, all tickets, leaderboard, activity log, and distributions."
              : `Exports active filters: ${describeView(view, names)}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => run("pdf")}
            disabled={isDisabled}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-medium text-primary-foreground shadow-sm transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            {busy === "pdf" ? "Preparing..." : "PDF"}
          </button>

          <button
            type="button"
            onClick={() => run("excel")}
            disabled={isDisabled}
            className="inline-flex items-center gap-1.5 rounded-lg bg-success px-3.5 py-2 text-xs font-medium text-white shadow-sm transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
            {busy === "excel" ? "Preparing..." : "Excel"}
          </button>

          <div className="flex items-center overflow-hidden rounded-lg border border-input bg-card">
            <select
              aria-label="CSV dataset"
              value={csvDataset}
              onChange={(e) => setCsvDataset(e.target.value as CsvDataset)}
              disabled={isDisabled}
              className="bg-transparent px-2.5 py-2 text-xs text-foreground outline-none disabled:opacity-50"
            >
              {CSV_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value} className="bg-popover text-popover-foreground">
                  {opt.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => run("csv")}
              disabled={isDisabled}
              className="inline-flex items-center gap-1.5 border-l border-input bg-secondary px-3 py-2 text-xs font-medium text-secondary-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              {busy === "csv" ? "..." : "CSV"}
            </button>
          </div>
        </div>
      </div>

      {error && <ErrorAlert className="mt-3">{error}</ErrorAlert>}
    </section>
  );
}
