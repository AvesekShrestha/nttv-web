export function formatDateTime(
  date?: string | null,
  fallback = "N/A"
): string {
  if (!date) return fallback;

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return fallback;
  }

  return parsedDate.toLocaleString();
}

export function formatDate(
  date?: string | null,
  fallback = "N/A"
): string {
  if (!date) return fallback;

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return fallback;
  }

  return parsedDate.toLocaleDateString();
}

export function formatRelativeDeadline(
  deadlineIso?: string | null
): {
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

export function formatDurationBetween(
  start?: string | null,
  end?: string | null,
  fallback = "N/A"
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

  const diff = endTime - startTime;

  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);

  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m`;

  return `${minutes}m`;
}

export function formatCountdown(
  deadline?: string | null,
  now = Date.now()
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
    label: isOverdue
      ? `Overdue by ${duration}`
      : `${duration} remaining`,
    isOverdue,
  };
}
