import React from "react";
import type { ReportData } from "@/lib/reportExport";

interface ReportExportHeaderProps {
  range: DateRange;
  view: ViewState;
  reportData: ReportData;
  onExportExcel: () => void;
  onExportPdf: () => void;
}

const ReportExportHeader: React.FC<ReportExportHeaderProps> = ({
  range,
  view,
  reportData,
  onExportExcel,
  onExportPdf,
}) => {
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600 dark:text-slate-400">
      <span className="font-medium">Report Scope: View</span>
      <button
        type="button"
        onClick={onExportExcel}
        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
      >
        Export Excel
      </button>
      <button
        type="button"
        onClick={onExportPdf}
        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
      >
        Export PDF
      </button>
    </div>
  );
};

export default ReportExportHeader;