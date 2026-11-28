import { Power, Settings2 } from "lucide-react";

interface RowActionsProps {
  active: boolean;
  onManage: () => void;
  onToggle: () => void;
  toggling?: boolean;
  /** Hide the status toggle (e.g. an admin's own account). */
  hideToggle?: boolean;
}

/** Compact per-row admin actions for the management tables. Clicks don't trigger the row link. */
export function RowActions({ active, onManage, onToggle, toggling = false, hideToggle = false }: RowActionsProps) {
  return (
    <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        onClick={onManage}
        className="inline-flex items-center gap-1 h-7 px-2.5 rounded border border-slate-300 bg-white text-xs font-semibold text-ntc-700 hover:bg-ntc-50 hover:border-ntc-300 cursor-pointer"
      >
        <Settings2 className="w-3.5 h-3.5" /> Manage
      </button>
      {!hideToggle && (
        <button
          type="button"
          onClick={onToggle}
          disabled={toggling}
          title={active ? "Deactivate" : "Activate"}
          className={`inline-flex items-center gap-1 h-7 px-2.5 rounded border text-xs font-semibold cursor-pointer disabled:opacity-50 ${
            active
              ? "border-red-200 bg-white text-ntc-red hover:bg-red-50"
              : "border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50"
          }`}
        >
          <Power className="w-3.5 h-3.5" />
          {toggling ? "..." : active ? "Deactivate" : "Activate"}
        </button>
      )}
    </div>
  );
}

export default RowActions;
