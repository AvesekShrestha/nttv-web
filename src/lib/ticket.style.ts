export function getPriorityStyle(priority?: string): string {
  switch (priority?.toLowerCase()) {
    case "critical":
    case "urgent":
      return "bg-rose-500/10 text-rose-600 dark:text-rose-400 ring-rose-500/20";

    case "high":
      return "bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-amber-500/20";

    case "medium":
      return "bg-blue-500/10 text-blue-600 dark:text-blue-400 ring-blue-500/20";

    default:
      return "bg-slate-500/10 text-slate-600 dark:text-slate-400 ring-slate-500/20";
  }
}

export function getStatusStyle(status?: string): string {
  switch (status?.toLowerCase()) {
    case "completed":
    case "resolved":
    case "closed":
      return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20";

    case "in_progress":
    case "acknowledged":
    case "assigned":
      return "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 ring-indigo-500/20";

    default:
      return "bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-amber-500/20";
  }
}
