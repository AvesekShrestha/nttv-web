import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowUpRight,
  Bell,
  CheckCheck,
  CheckCircle2,
  Clock,
  FolderTree,
  MessageSquare,
  ShieldAlert,
  Ticket,
  UserCheck,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react";

import {
  useMarkNotificationAsReadMutation,
  useNotificationsQuery,
} from "@/api/notification.api";
import type { BreadcrumbItem } from "@/components/custom/Breadcrumbs";
import { PageHeader } from "@/components/custom/PageHeader";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/date.formater";
import { useAuthStore } from "@/store/auth.store";
import type { NotificationResponseDTO } from "@/types/notification.type";

type ReadFilter = "all" | "unread" | "read";
type DateGroup = "Today" | "Yesterday" | "Earlier";

const FILTERS: ReadonlyArray<[ReadFilter, string]> = [
  ["all", "All"],
  ["unread", "Unread"],
  ["read", "Read"],
];

const BREADCRUMBS: BreadcrumbItem[] = [
  { label: "Dashboard", to: "/dashboard" },
  { label: "Notifications" },
];

const TYPE_RULES: ReadonlyArray<[string[], LucideIcon, string, string]> = [
  [["comment", "message", "reply"], MessageSquare, "/dashboard/tickets", "View ticket"],
  [["escalat", "urgent", "sla", "alert"], ShieldAlert, "/dashboard/tickets", "View ticket"],
  [["resolv", "complet", "clos"], CheckCircle2, "/dashboard/tickets", "View ticket"],
  [["claim"], UserCheck, "/dashboard/tickets", "View ticket"],
  [["ticket"], Ticket, "/dashboard/tickets", "View ticket"],
  [["team", "member"], Users, "/dashboard/teams", "View team"],
  [["categor"], FolderTree, "/dashboard/categories", "View category"],
  [["user", "account", "role"], UserPlus, "/dashboard/users", "View user"],
];

const getMeta = (type: string): [LucideIcon, string | null, string | null] => {
  const k = type.toLowerCase();
  if (k.includes("assign") && (!k.includes("team") || k.includes("ticket")))
    return [UserCheck, "/dashboard/tickets", "View ticket"];
  const hit = TYPE_RULES.find(([words]) => words.some((w) => k.includes(w)));
  return hit ? [hit[1], hit[2], hit[3]] : [Bell, null, null];
};

const formatTs = (iso?: string | null) =>
  iso && !Number.isNaN(Date.parse(iso)) ? formatDateTime(iso) : "N/A";

const relativeTime = (iso: string, now: number) => {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return "N/A";
  const s = Math.floor((now - t) / 1000);
  if (s < 60) return "Just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 604800) return `${Math.floor(s / 86400)}d ago`;
  return new Date(t).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    ...(new Date(t).getFullYear() === new Date(now).getFullYear() ? {} : { year: "numeric" }),
  });
};

export function NotificationsPage() {
  const navigate = useNavigate();
  const userId = useAuthStore((s) => s.user?.id);
  const isAuthLoading = useAuthStore((s) => s.isLoading);

  const [filter, setFilter] = useState<ReadFilter>("all");
  const [now, setNow] = useState(() => Date.now());
  const [readOverrides, setReadOverrides] = useState<Record<string, string>>({});
  const pendingRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const { data: notifications = [], isLoading, isError } = useNotificationsQuery(
    userId ? { user_id: userId, is_read: filter === "all" ? undefined : filter === "read" } : undefined,
  );
  const { data: unreadList = [] } = useNotificationsQuery(
    userId && filter !== "unread" ? { user_id: userId, is_read: false } : undefined,
  );
  const markMutation = useMarkNotificationAsReadMutation();

  const unreadCount = (filter === "unread" ? notifications : unreadList).filter(
    (n) => !n.is_read && !readOverrides[n.id],
  ).length;

  const dayKey = new Date(now).toDateString();
  const groups = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayMs = today.getTime();
    const yesterdayMs = todayMs - 86_400_000;
    const buckets: Record<DateGroup, NotificationResponseDTO[]> = {
      Today: [],
      Yesterday: [],
      Earlier: [],
    };
    const sorted = [...notifications].sort(
      (a, b) => (Date.parse(b.created_at) || 0) - (Date.parse(a.created_at) || 0),
    );
    for (const item of sorted) {
      const t = Date.parse(item.created_at);
      buckets[t >= todayMs ? "Today" : t >= yesterdayMs ? "Yesterday" : "Earlier"].push(item);
    }
    return (["Today", "Yesterday", "Earlier"] as const)
      .map((label) => ({ label, items: buckets[label] }))
      .filter((g) => g.items.length > 0);
  }, [notifications, dayKey]);

  const markAsRead = async (item: NotificationResponseDTO) => {
    if (item.is_read || readOverrides[item.id] || pendingRef.current.has(item.id)) return;
    pendingRef.current.add(item.id);
    setReadOverrides((prev) => ({ ...prev, [item.id]: new Date().toISOString() }));
    try {
      await markMutation.mutateAsync(item.id);
    } catch {
      setReadOverrides(({ [item.id]: _, ...rest }) => rest);
    } finally {
      pendingRef.current.delete(item.id);
    }
  };

  if (isAuthLoading || !userId) {
    return (
      <div className="flex min-h-full min-w-0 flex-col bg-background text-foreground transition-colors">
        <PageHeader title="Notifications" breadcrumbs={BREADCRUMBS} showBack backTo="/dashboard" isLoading={isAuthLoading} />
        {isAuthLoading ? (
          <div role="status" className="flex flex-1 items-center justify-center p-6 font-mono text-xs text-muted-foreground">
            <span aria-hidden="true" className="mr-2 h-3.5 w-3.5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            Loading session...
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
            <AlertCircle className="h-8 w-8 text-destructive" />
            <h2 className="text-lg font-semibold">Authentication Required</h2>
            <p className="text-xs text-muted-foreground">Please sign in to view your notifications.</p>
            <Button type="button" variant="secondary" onClick={() => navigate("/login")} className="h-8 rounded-lg border border-border px-3.5 text-xs font-medium">
              Go to Login
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex min-h-full min-w-0 flex-col bg-background text-foreground transition-colors">
      <PageHeader
        title="Notifications"
        breadcrumbs={BREADCRUMBS}
        showBack
        backTo="/dashboard"
        badge={
          unreadCount > 0 ? (
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary ring-1 ring-primary/20">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-primary" />
              {unreadCount} unread
            </span>
          ) : undefined
        }
      />

      <div className="w-full min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <section className="mx-auto max-w-4xl rounded-xl border border-border bg-card text-card-foreground shadow-xs transition-colors">
          <div className="flex flex-col justify-between gap-3 rounded-t-xl border-b border-border px-4 py-3.5 sm:flex-row sm:items-center sm:px-6">
            <div className="flex items-center gap-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Activity Feed
              </h2>
              <span className="font-mono text-xs text-muted-foreground">({notifications.length})</span>
            </div>

            <div role="group" aria-label="Filter notifications by read status" className="inline-flex w-fit shrink-0 items-center rounded-lg border border-border bg-muted p-1">
              {FILTERS.map(([key, label]) => {
                const active = filter === key;
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFilter(key)}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-all ${
                      active ? "bg-card text-foreground shadow-xs ring-1 ring-border" : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {label}
                    {key === "unread" && unreadCount > 0 && (
                      <span className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] leading-none ${active ? "bg-primary/15 text-primary" : "bg-background/80 text-muted-foreground"}`}>
                        {unreadCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {isLoading ? (
            <div role="status" className="flex items-center justify-center p-12 font-mono text-xs text-muted-foreground">
              <span aria-hidden="true" className="mr-2 h-3.5 w-3.5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              Loading notifications...
            </div>
          ) : isError ? (
            <div className="flex flex-col items-center justify-center gap-2 p-12 text-center">
              <AlertCircle className="h-7 w-7 text-destructive" />
              <p className="text-xs font-medium">Failed to load notifications.</p>
              <p className="text-[11px] text-muted-foreground">Try switching filters or refreshing the page.</p>
            </div>
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 p-12 text-center text-xs text-muted-foreground">
              <Bell className="h-7 w-7 text-muted-foreground/40" />
              <span>No notifications found for this filter.</span>
            </div>
          ) : (
            groups.map((group, gi) => (
              <div key={group.label}>
                <div className="sticky top-[7.5rem] z-10 border-b border-border bg-muted/95 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground backdrop-blur-xs sm:px-6 lg:top-[4.5rem]">
                  {group.label}
                </div>

                <div className="divide-y divide-border">
                  {group.items.map((item, ii) => {
                    const isLast = gi === groups.length - 1 && ii === group.items.length - 1;
                    const isUnread = !item.is_read && !readOverrides[item.id];
                    const readAt = item.read_at ?? readOverrides[item.id];
                    const [Icon, route, linkLabel] = getMeta(item.notification_type);
                    const href = route && item.reference_id ? `${route}/${encodeURIComponent(item.reference_id)}` : null;

                    const body = (
                      <>
                        <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${isUnread ? "border-primary/20 bg-primary/10 text-primary" : "border-border bg-muted text-muted-foreground"}`}>
                          <Icon aria-hidden="true" className="h-4 w-4" />
                        </span>

                        <span className="min-w-0 flex-1 space-y-1">
                          <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                            <span className={`text-xs ${isUnread ? "font-semibold text-foreground" : "font-medium text-foreground/80"}`}>
                              {item.title}
                            </span>
                            {item.notification_type && (
                              <span className="rounded-md border border-border bg-muted/60 px-1.5 py-0.5 text-[10px] font-medium capitalize text-muted-foreground">
                                {item.notification_type.toLowerCase().replace(/_/g, " ")}
                              </span>
                            )}
                          </span>

                          <span className={`block wrap-break-word text-xs leading-relaxed ${isUnread ? "text-foreground/90" : "text-muted-foreground"}`}>
                            {item.message}
                          </span>

                          <span className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 font-mono text-[11px] text-muted-foreground">
                            <span title={formatTs(item.created_at)} className="inline-flex items-center gap-1">
                              <Clock aria-hidden="true" className="h-3 w-3 shrink-0 opacity-70" />
                              {relativeTime(item.created_at, now)}
                            </span>
                            {readAt && (
                              <span title={`Read: ${formatTs(readAt)}`} className="inline-flex items-center gap-1 text-success">
                                <CheckCheck aria-hidden="true" className="h-3 w-3 shrink-0" />
                                Read {relativeTime(readAt, now)}
                              </span>
                            )}
                            {href && linkLabel && (
                              <span className="inline-flex items-center gap-0.5 font-sans font-medium text-primary">
                                {linkLabel}
                                <ArrowUpRight aria-hidden="true" className="h-3 w-3" />
                              </span>
                            )}
                          </span>
                        </span>

                        {isUnread && !href && (
                          <span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
                        )}
                      </>
                    );

                    const cellClass = `flex min-w-0 flex-1 items-start gap-3.5 py-4 pl-4 text-left sm:pl-6 ${
                      isUnread && href ? "pr-2" : "pr-4 sm:pr-6"
                    } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring`;

                    return (
                      <div key={item.id} className={`flex items-start transition-colors ${isUnread ? "bg-muted/40 hover:bg-muted/70" : "bg-card"} ${isLast ? "rounded-b-xl" : ""}`}>
                        {href ? (
                          <Link to={href} onClick={() => { if (isUnread) void markAsRead(item); }} className={cellClass}>
                            {body}
                          </Link>
                        ) : isUnread ? (
                          <button type="button" onClick={() => void markAsRead(item)} className={cellClass}>
                            {body}
                          </button>
                        ) : (
                          <div className={cellClass}>{body}</div>
                        )}

                        {isUnread && href && (
                          <button
                            type="button"
                            onClick={() => void markAsRead(item)}
                            title="Mark as read"
                            aria-label="Mark as read"
                            className="mr-3 mt-3.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:mr-5"
                          >
                            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-primary" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </section>
      </div>
    </div>
  );
}

export default NotificationsPage;
