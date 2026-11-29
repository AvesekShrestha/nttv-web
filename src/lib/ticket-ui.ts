import type { FilterOption } from "@/components/custom/Searchbar";

export const STATUS_LABELS: Record<string, string> = {
  NEW: "New",
  ASSIGNED: "Assigned",
  INPROCESS: "In Process",
  FORWARDED: "Forwarded",
  ESCALATED: "Escalated",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
  COMPLETED: "Completed",
};

export const PRIORITY_LABELS: Record<string, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  CRITICAL: "Critical",
};

export const ACTIVITY_LABELS: Record<string, string> = {
  CREATED: "Ticket created",
  DISPATCHED: "Dispatched to team",
  ACKNOWLEDGE: "Acknowledged",
  FORWARDED: "Forwarded",
  ESCALATED: "Escalated",
  COMPLETED: "Completed",
  TERMINATED: "Terminated",
};

export const STATUS_DOT: Record<string, { dot: string; text: string }> = {
  NEW: { dot: "bg-ntc-400", text: "text-ntc-500 font-medium" },
  ASSIGNED: { dot: "bg-ntc-700", text: "text-ntc-700 font-medium" },
  INPROCESS: { dot: "bg-amber-500", text: "text-amber-600 font-medium" },
  FORWARDED: { dot: "bg-orange-500", text: "text-orange-600 font-medium" },
  ESCALATED: { dot: "bg-rose-500", text: "text-rose-600 font-medium" },
  RESOLVED: { dot: "bg-emerald-500", text: "text-emerald-600 font-medium" },
  COMPLETED: { dot: "bg-emerald-500", text: "text-emerald-600 font-medium" },
  CLOSED: { dot: "bg-slate-400", text: "text-slate-500" },
};

export const PRIORITY_DOT: Record<string, { dot: string; text: string }> = {
  CRITICAL: { dot: "bg-red-500", text: "text-red-600 font-medium" },
  HIGH: { dot: "bg-amber-500", text: "text-amber-600 font-medium" },
  MEDIUM: { dot: "bg-ntc-500", text: "text-ntc-600 font-medium" },
  LOW: { dot: "bg-slate-400", text: "text-slate-600" },
};

export const TERMINAL_STATUSES = ["COMPLETED", "RESOLVED", "CLOSED"];

export const isTerminalStatus = (status: string | null | undefined) =>
  !!status && TERMINAL_STATUSES.includes(status.toUpperCase());

export const STATUS_FILTER_OPTIONS: FilterOption[] = [
  { label: "All Status", value: "all" },
  ...Object.entries(STATUS_LABELS)
    .filter(([value]) => value !== "RESOLVED" && value !== "CLOSED")
    .map(([value, label]) => ({ label, value })),
];

export const PRIORITY_FILTER_OPTIONS: FilterOption[] = [
  { label: "All Priorities", value: "all" },
  ...Object.entries(PRIORITY_LABELS).map(([value, label]) => ({ label, value })),
];

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function isPast(iso: string | null | undefined): boolean {
  if (!iso) return false;
  const time = new Date(iso).getTime();
  return !Number.isNaN(time) && time < Date.now();
}

export function formatRelative(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  const diffMs = Date.now() - date.getTime();
  if (Number.isNaN(diffMs)) return "";

  const minutes = Math.round(diffMs / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString();
}
