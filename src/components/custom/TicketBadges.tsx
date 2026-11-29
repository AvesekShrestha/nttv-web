import { PRIORITY_DOT, PRIORITY_LABELS, STATUS_DOT, STATUS_LABELS } from "@/lib/ticket-ui";

export function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_DOT[status] ?? { dot: "bg-slate-400", text: "text-slate-500" };
  return (
    <span className={`inline-flex items-center gap-2 text-xs ${cfg.text}`}>
      <span className={`w-2 h-2 rounded-full ${cfg.dot}`} />
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  const cfg = PRIORITY_DOT[priority] ?? { dot: "bg-slate-400", text: "text-slate-600" };
  return (
    <span className={`inline-flex items-center gap-2 text-xs ${cfg.text}`}>
      <span className={`w-2 h-2 rounded-full ${cfg.dot}`} />
      {PRIORITY_LABELS[priority] ?? priority}
    </span>
  );
}
