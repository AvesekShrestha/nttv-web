export function formatDateTime(
  date?: string | null,
  fallback = "N/A",
  options?: Intl.DateTimeFormatOptions,
): string {
  if (!date) return fallback;

  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return fallback;

  return parsedDate.toLocaleString(undefined, options);
}

export function formatDate(date?: string | null, fallback = "N/A"): string {
  if (!date) return fallback;

  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return fallback;

  return parsedDate.toLocaleDateString();
}

export function toLocalDateInput(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatRelativeTime(
  date?: string | null,
  now = Date.now(),
  fallback = "N/A",
): string {
  if (!date) return fallback;

  const timestamp = new Date(date).getTime();
  if (Number.isNaN(timestamp)) return fallback;

  const seconds = Math.floor((now - timestamp) / 1000);

  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;

  const sameYear =
    new Date(timestamp).getFullYear() === new Date(now).getFullYear();

  return new Date(timestamp).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });
}

export function formatRelativeDeadline(deadlineIso?: string | null): {
  label: string;
  isOverdue: boolean;
} | null {
  if (!deadlineIso) return null;

  const deadline = new Date(deadlineIso).getTime();
  if (Number.isNaN(deadline)) return null;

  const diffMs = deadline - Date.now();
  const absMins = Math.round(Math.abs(diffMs) / 60000);

  const hours = Math.floor(absMins / 60);
  const mins = absMins % 60;
  const span = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;

  return diffMs < 0
    ? { label: `Overdue by ${span}`, isOverdue: true }
    : { label: `${span} remaining`, isOverdue: false };
}

export function formatDurationSeconds(
  seconds?: number | null,
  fallback = "N/A",
): string {
  if (seconds == null || !Number.isFinite(seconds) || seconds < 0) {
    return fallback;
  }

  const total = Math.round(seconds);
  const d = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;

  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export function formatDurationBetween(
  start?: string | null,
  end?: string | null,
  fallback = "N/A",
): string {
  if (!start) return fallback;

  const startTime = new Date(start).getTime();
  const endTime = end ? new Date(end).getTime() : Date.now();

  if (
    Number.isNaN(startTime) ||
    Number.isNaN(endTime) ||
    endTime < startTime
  ) {
    return fallback;
  }

  return formatDurationSeconds((endTime - startTime) / 1000, fallback);
}

export function formatCountdown(
  deadline?: string | null,
  now = Date.now(),
): {
  label: string;
  isOverdue: boolean;
} | null {
  if (!deadline) return null;

  const deadlineTime = new Date(deadline).getTime();
  if (Number.isNaN(deadlineTime)) return null;

  const difference = deadlineTime - now;
  const isOverdue = difference < 0;

  const totalSeconds = Math.floor(Math.abs(difference) / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const duration = [
    days > 0 ? `${days}d` : null,
    hours > 0 ? `${hours}h` : null,
    minutes > 0 ? `${minutes}m` : null,
    `${seconds}s`,
  ]
    .filter(Boolean)
    .join(" ");

  return {
    label: isOverdue ? `Overdue by ${duration}` : `${duration} remaining`,
    isOverdue,
  };
}
