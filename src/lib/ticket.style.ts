export function getPriorityStyle(priority?: string): string {
  switch (priority?.toLowerCase()) {
    case "critical":
    case "urgent":
      return "bg-destructive/10 text-destructive ring-destructive/20";

    case "high":
      return "bg-warning/10 text-warning ring-warning/20";

    case "medium":
      return "bg-primary/10 text-primary ring-primary/20";

    default:
      return "bg-muted text-muted-foreground ring-border";
  }
}

export function getStatusStyle(status?: string): string {
  switch (status?.toLowerCase()) {
    case "completed":
    case "resolved":
    case "closed":
      return "bg-success/10 text-success ring-success/20";

    case "inprocess":
    case "in_progress":
    case "acknowledged":
    case "assigned":
      return "bg-primary/10 text-primary ring-primary/20";

    case "forwarded":
    case "escalated":
      return "bg-warning/10 text-warning ring-warning/20";

    case "new":
    default:
      return "bg-muted text-muted-foreground ring-border";
  }
}
