import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  CheckCheck,
  Clock,
  ArrowLeft,
  AlertCircle,
  MailOpen,
  Mail,
} from "lucide-react";
import {
  useNotificationsQuery,
  useMarkNotificationAsReadMutation,
} from "@/api/notification.api";
import { useAuthStore } from "@/store/auth.store";
import { Button } from "@/components/ui/button";
import type { NotificationResponseDTO } from "@/types/notification.type";

type ReadFilter = "all" | "unread" | "read";

export function NotificationsPage() {
  const navigate = useNavigate();

  const user = useAuthStore((state) => state.user);
  const isAuthLoading = useAuthStore((state) => state.isLoading);
  const userId = user?.id;

  const [readFilter, setReadFilter] = useState<ReadFilter>("all");

  const isReadParam =
    readFilter === "all" ? undefined : readFilter === "read";

  const {
    data: notifications = [],
    isLoading,
    isError,
  } = useNotificationsQuery(
    userId
      ? {
        user_id: userId,
        is_read: isReadParam,
      }
      : undefined
  );

  const markAsReadMutation = useMarkNotificationAsReadMutation();

  const handleNotificationClick = async (
    notification: NotificationResponseDTO
  ) => {
    if (!notification.is_read && !markAsReadMutation.isPending) {
      try {
        await markAsReadMutation.mutateAsync(notification.id);
      } catch (error) {
        console.error("Failed to mark notification as read:", error);
      }
    }
  };

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 lg:p-8 flex items-center justify-center text-slate-500 dark:text-slate-400 transition-colors">
        <div className="flex items-center gap-2 text-xs font-mono">
          <div className="w-3.5 h-3.5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          Loading user session...
        </div>
      </div>
    );
  }

  if (!userId) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 lg:p-8 flex flex-col items-center justify-center space-y-4 text-center transition-colors">
        <AlertCircle className="w-8 h-8 text-amber-500 dark:text-amber-400" />
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          Authentication Required
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Unable to resolve current user ID. Please sign in to view your
          notifications.
        </p>
        <Button
          onClick={() => navigate("/login")}
          className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-medium text-xs h-8 px-3.5 rounded-md border border-slate-200 dark:border-slate-700 cursor-pointer transition-colors"
        >
          Go to Login
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 lg:p-8 space-y-6 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            className="h-8 w-8 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900 rounded-md border border-slate-200 dark:border-slate-800 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">
              Notifications
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
              User ID: {userId}
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto space-y-6">
        {/* Top Filter Bar */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm dark:shadow-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors">
          <div>
            <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Filter by Read Status
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any unread notification to mark it as read via{" "}
              <span className="font-mono">/notification/:id/read</span>.
            </p>
          </div>

          <div className="inline-flex items-center rounded-lg bg-slate-100 dark:bg-slate-950 p-1 border border-slate-200 dark:border-slate-800 w-fit">
            {(
              [
                { key: "all", label: "All" },
                { key: "unread", label: "Unread" },
                { key: "read", label: "Read" },
              ] as const
            ).map((tab) => {
              const active = readFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setReadFilter(tab.key)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors ${active
                      ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm border border-slate-200/80 dark:border-slate-700"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                    }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Notifications List Card */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm dark:shadow-2xl space-y-4 transition-colors">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Activity Feed
            </h3>
            <span className="text-xs text-slate-400 dark:text-slate-500 font-mono">
              {notifications.length} items
            </span>
          </div>

          {isLoading ? (
            <div className="p-12 flex items-center justify-center text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-2 text-xs font-mono">
                <div className="w-3.5 h-3.5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                Loading notifications...
              </div>
            </div>
          ) : isError ? (
            <div className="p-12 flex flex-col items-center justify-center space-y-3 text-center">
              <AlertCircle className="w-7 h-7 text-rose-500 dark:text-rose-400" />
              <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                Failed to load notifications.
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Please try switching filters or refreshing the page.
              </p>
            </div>
          ) : notifications.length === 0 ? (
            <div className="p-12 border border-slate-200 dark:border-slate-800 rounded-lg bg-slate-50/50 dark:bg-slate-950/40 text-center text-xs text-slate-400 dark:text-slate-500 flex flex-col items-center gap-2">
              <Bell className="w-7 h-7 text-slate-300 dark:text-slate-700" />
              <span>No notifications found for this filter.</span>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden bg-slate-50/50 dark:bg-slate-950/40">
              {notifications.map((item) => {
                const isUnread = !item.is_read;

                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleNotificationClick(item)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleNotificationClick(item);
                      }
                    }}
                    className={`p-4 flex items-start gap-3.5 transition-colors cursor-pointer ${isUnread
                        ? "bg-slate-100/90 dark:bg-slate-900/90 shadow-inner dark:shadow-[inset_0_1px_0_0_rgba(148,163,184,0.12)] hover:bg-slate-200/70 dark:hover:bg-slate-800/80"
                        : "bg-white/60 dark:bg-slate-950/30 hover:bg-slate-100/60 dark:hover:bg-slate-900/50"
                      }`}
                  >
                    <div
                      className={`mt-0.5 w-8 h-8 rounded-full flex items-center justify-center shrink-0 border ${isUnread
                          ? "bg-indigo-100 dark:bg-indigo-600/20 border-indigo-200 dark:border-indigo-500/40 text-indigo-600 dark:text-indigo-400"
                          : "bg-slate-200/70 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400"
                        }`}
                    >
                      {isUnread ? (
                        <Mail className="w-4 h-4" />
                      ) : (
                        <MailOpen className="w-4 h-4" />
                      )}
                    </div>

                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-xs ${isUnread
                              ? "font-bold text-slate-900 dark:text-white"
                              : "font-normal text-slate-700 dark:text-slate-300"
                            }`}
                        >
                          {item.title}
                        </span>
                        <span
                          className={`px-2 py-0.5 text-[10px] font-mono rounded bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-300/70 dark:border-slate-700 ${isUnread ? "font-semibold" : "font-normal"
                            }`}
                        >
                          {item.notification_type}
                        </span>
                        {item.reference_id && (
                          <span
                            className={`text-[10px] font-mono text-slate-400 dark:text-slate-500 ${isUnread ? "font-semibold" : "font-normal"
                              }`}
                          >
                            Ref: {item.reference_id}
                          </span>
                        )}
                      </div>

                      <p
                        className={`text-xs break-words ${isUnread
                            ? "font-semibold text-slate-800 dark:text-slate-200"
                            : "font-normal text-slate-600 dark:text-slate-400"
                          }`}
                      >
                        {item.message}
                      </p>

                      <div className="flex flex-wrap items-center gap-3 pt-0.5 text-[11px] text-slate-500 font-mono">
                        <span
                          className={`inline-flex items-center gap-1 ${isUnread ? "font-semibold" : "font-normal"
                            }`}
                        >
                          <Clock className="w-3 h-3 text-slate-400 dark:text-slate-600" />
                          Created:{" "}
                          {item.created_at
                            ? new Date(item.created_at).toLocaleString()
                            : "N/A"}
                        </span>
                        {item.read_at && (
                          <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                            <CheckCheck className="w-3 h-3" />
                            Read: {new Date(item.read_at).toLocaleString()}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default NotificationsPage;
