import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, CheckCheck, Inbox, ChevronLeft, ChevronRight, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ErrorAlert } from "@/components/custom/ErrorAlert";
import {
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useNotificationsQuery,
  useUnreadCountQuery,
} from "@/api/notification.api";
import { formatDateTime, formatRelative } from "@/lib/ticket-ui";
import type { NotificationResponseDTO } from "@/types/notification.type";

const LIMIT = 15;

export function NotificationsPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [unreadOnly, setUnreadOnly] = useState(false);

  const { data, isLoading, error } = useNotificationsQuery({ page, limit: LIMIT, unread_only: unreadOnly });
  const { data: unreadCount = 0 } = useUnreadCountQuery();
  const markRead = useMarkNotificationReadMutation();
  const markAllRead = useMarkAllNotificationsReadMutation();

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / LIMIT));

  const openNotification = (n: NotificationResponseDTO) => {
    if (!n.is_read) markRead.mutate(n.id);
    if (n.ticket_id) navigate(`/dashboard/tickets/${n.ticket_id}`);
  };

  return (
    <div className="p-6 lg:p-8 space-y-6 text-slate-900 transition-colors">
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b-2 border-ntc-700">
        <div>
          <h1 className="text-xl font-bold text-ntc-800 flex items-center gap-2">
            <Bell className="w-5 h-5 text-ntc-500" /> Notifications
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {unreadCount > 0 ? `You have ${unreadCount} unread notification${unreadCount === 1 ? "" : "s"}.` : "You're all caught up."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-white">
            {[
              { label: "All", value: false },
              { label: "Unread", value: true },
            ].map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => {
                  setUnreadOnly(opt.value);
                  setPage(1);
                }}
                className={`px-3 h-8 text-xs rounded-md cursor-pointer transition-colors ${
                  unreadOnly === opt.value
                    ? "bg-ntc-600 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <Button
            variant="outline"
            onClick={() => markAllRead.mutate()}
            disabled={markAllRead.isPending || unreadCount === 0}
            className="h-9 px-3 text-xs border-slate-200 cursor-pointer"
          >
            <CheckCheck className="w-3.5 h-3.5 mr-1.5" />
            Mark all read
          </Button>
        </div>
      </header>

      <ErrorAlert error={error || markAllRead.error || markRead.error} fallback="Failed to load notifications." />

      <section className="rounded-lg border border-slate-200 bg-white shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="divide-y divide-slate-100">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="px-6 py-4 animate-pulse">
                <div className="h-3.5 w-1/2 rounded bg-slate-200 mb-2" />
                <div className="h-3 w-3/4 rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <Inbox className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-xs text-slate-500">
              {unreadOnly ? "No unread notifications." : "No notifications yet."}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {items.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => openNotification(n)}
                  className={`w-full text-left px-6 py-4 flex items-start gap-3 transition-colors cursor-pointer hover:bg-slate-50 ${
                    n.is_read ? "" : "bg-ntc-50/40"
                  }`}
                >
                  <span
                    className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${n.is_read ? "bg-transparent" : "bg-ntc-500"}`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-3">
                      <p className={`text-sm truncate ${n.is_read ? "text-slate-700" : "font-semibold text-slate-900"}`}>
                        {n.title}
                      </p>
                      <span className="text-[11px] text-slate-400 shrink-0" title={formatDateTime(n.created_at)}>
                        {formatRelative(n.created_at)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{n.message}</p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className="text-[10px] font-mono text-slate-400">#{n.ticket_id}</span>
                      {n.requires_action && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded border bg-amber-50 text-amber-700 border-amber-200">
                          <AlertTriangle className="w-3 h-3" /> Action required
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {total > LIMIT && (
        <div className="flex items-center justify-end gap-2 text-sm text-slate-500">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" /> Previous
          </button>
          <span className="px-2">Page {page} of {totalPages}</span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40 cursor-pointer"
          >
            Next <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}

export default NotificationsPage;
