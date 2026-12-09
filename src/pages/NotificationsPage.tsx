import { useEffect, useMemo, useRef, useState } from "react";
import { isAxiosError } from "axios";
import { Link } from "react-router-dom";
import {
  useInfiniteQuery,
  useMutation,
  useMutationState,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { AlertCircle, Bell, CheckCheck, LoaderCircle } from "lucide-react";

import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/api/notification.api";
import { useUnreadCount } from "@/hooks/use-unread-count";
import { useAuthStore } from "@/store/auth.store";

const LIMIT = 20;

type NotificationData = InfiniteData<
  Awaited<ReturnType<typeof fetchNotifications>>
>;
type Item = NotificationData["pages"][number]["items"][number];

type Group = { label: "Today" | "Yesterday" | "Earlier"; items: Item[] };

function getErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    if (error.response?.status === 401) {
      return "Your session could not be authenticated. Please sign in again.";
    }

    const data = error.response?.data;

    if (typeof data?.message === "string") {
      return data.message;
    }

    if (typeof data?.detail === "string") {
      return data.detail;
    }

    if (!error.response) {
      return "Cannot reach the notification service.";
    }
  }

  return "The request failed. Please try again.";
}

function formatEventType(eventType: string): string {
  return eventType.replace(/[._]/g, " ");
}

// Today / Yesterday rows show the time only; older rows add the date.
function formatTimestamp(iso: string, withDate: boolean): string {
  const date = new Date(iso);
  const time = date.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });

  if (!withDate) return time;

  const day = date.toLocaleDateString([], { month: "short", day: "numeric" });
  return `${day}, ${time}`;
}

function groupByDate(items: Item[]): Group[] {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const startOfYesterday = new Date(startOfToday);
  startOfYesterday.setDate(startOfYesterday.getDate() - 1);

  const groups: Group[] = [
    { label: "Today", items: [] },
    { label: "Yesterday", items: [] },
    { label: "Earlier", items: [] },
  ];

  for (const item of items) {
    const created = new Date(item.created_at);

    if (created >= startOfToday) groups[0].items.push(item);
    else if (created >= startOfYesterday) groups[1].items.push(item);
    else groups[2].items.push(item);
  }

  return groups.filter((group) => group.items.length > 0);
}

export default function NotificationsPage() {
  const userId = useAuthStore((state) => state.user?.id);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const queryClient = useQueryClient();
  const sentinelRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);

  const [unreadOnly, setUnreadOnly] = useState(false);

  const enabled = isAuthenticated && !!userId;
  const baseKey = ["notifications", userId];

  const notifications = useInfiniteQuery({
    queryKey: [...baseKey, "infinite", unreadOnly],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      fetchNotifications(pageParam, LIMIT, unreadOnly),
    getNextPageParam: (lastPage) => {
      const loadedThrough = lastPage.page * lastPage.limit;

      if (lastPage.items.length === 0 || loadedThrough >= lastPage.total) {
        return undefined;
      }

      return lastPage.page + 1;
    },
    enabled,
    retry: false,
    staleTime: 15_000,
    refetchInterval: 30_000,
  });

  // Shared with the sidebar badge (same query key, one request).
  const unreadCount = useUnreadCount();

  const items = useMemo(() => {
    const unique = new Map<string, Item>();

    for (const page of notifications.data?.pages ?? []) {
      for (const item of page.items) {
        unique.set(item.id, item);
      }
    }

    // An optimistically read item leaves the unread view at once.
    return [...unique.values()].filter(
      (item) => !unreadOnly || !item.is_read,
    );
  }, [notifications.data, unreadOnly]);

  const groups = useMemo(() => groupByDate(items), [items]);

  const total = notifications.data?.pages[0]?.total ?? 0;

  const listKey = [...baseKey, "infinite"];
  const unreadListKey = [...listKey, true];
  const countKey = [...baseKey, "unread-count"];
  const mutationKey = ["notification-actions", userId];
  const readKey = [...mutationKey, "read"];

  const [actionError, setActionError] = useState<unknown>(null);

  function refreshNotifications() {
    return queryClient.invalidateQueries({ queryKey: baseKey });
  }

  // Refetch only after the last pending action, so an earlier response
  // doesn't overwrite a newer optimistic change.
  function refreshWhenIdle() {
    if (queryClient.isMutating({ mutationKey }) === 1) {
      return refreshNotifications();
    }
  }

  // Updates one notification in both cached lists and the unread count.
  function setReadInCache(id: string, isRead: boolean) {
    const change = isRead ? -1 : 1;

    for (const unread of [false, true]) {
      queryClient.setQueryData<NotificationData>(
        [...listKey, unread],
        (data) =>
          data && {
            ...data,
            pages: data.pages.map((page) => ({
              ...page,
              total: unread ? Math.max(0, page.total + change) : page.total,
              items: page.items.map((item) =>
                item.id === id ? { ...item, is_read: isRead } : item,
              ),
            })),
          },
      );
    }

    queryClient.setQueryData<number>(countKey, (count) =>
      count === undefined ? count : Math.max(0, count + change),
    );
  }

  const markRead = useMutation({
    mutationKey: readKey,
    mutationFn: (id: string) => markNotificationRead(id),
    onMutate: async (id) => {
      setActionError(null);
      await queryClient.cancelQueries({ queryKey: baseKey });
      setReadInCache(id, true);
    },
    onError: (error, id) => {
      setReadInCache(id, false);
      setActionError(error);
    },
    onSettled: refreshWhenIdle,
  });

  const markAllRead = useMutation({
    mutationKey: [...mutationKey, "read-all"],
    mutationFn: () => markAllNotificationsRead(),
    onMutate: async () => {
      setActionError(null);
      await queryClient.cancelQueries({ queryKey: baseKey });

      // Snapshot for rollback.
      const previous = queryClient.getQueriesData({ queryKey: baseKey });

      queryClient.setQueriesData<NotificationData>(
        { queryKey: listKey },
        (data) =>
          data && {
            ...data,
            pages: data.pages.map((page) => ({
              ...page,
              items: page.items.map((item) => ({ ...item, is_read: true })),
            })),
          },
      );
      queryClient.setQueriesData<NotificationData>(
        { queryKey: unreadListKey },
        (data) =>
          data && {
            ...data,
            pages: data.pages.map((page) => ({ ...page, total: 0 })),
          },
      );
      queryClient.setQueryData<number>(countKey, 0);

      return { previous };
    },
    onError: (error, _variables, context) => {
      for (const [key, data] of context?.previous ?? []) {
        queryClient.setQueryData(key, data);
      }
      setActionError(error);
    },
    onSettled: refreshWhenIdle,
  });

  // IDs of every notification currently being marked as read.
  const pendingIds = useMutationState({
    filters: { mutationKey: readKey, status: "pending" },
    select: (mutation) => mutation.state.variables as string,
  });

  function markOneRead(id: string) {
    if (markAllRead.isPending || pendingIds.includes(id)) return;
    markRead.mutate(id);
  }

  const { fetchNextPage, hasNextPage, isFetching, isFetchNextPageError } =
    notifications;

  // Use DashboardLayout's <main> as the scroll container.
  useEffect(() => {
    const sentinel = sentinelRef.current;

    if (
      !sentinel ||
      !enabled ||
      !hasNextPage ||
      isFetching ||
      isFetchNextPageError ||
      notifications.isError
    ) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          void fetchNextPage({ cancelRefetch: false });
        }
      },
      {
        root: sentinel.closest("main"),
        rootMargin: "0px 0px 240px 0px",
        threshold: 0,
      },
    );

    observer.observe(sentinel);

    return () => observer.disconnect();
  }, [
    enabled,
    hasNextPage,
    isFetching,
    isFetchNextPageError,
    notifications.isError,
    fetchNextPage,
    unreadOnly,
  ]);

  function changeFilter(nextUnreadOnly: boolean) {
    if (nextUnreadOnly === unreadOnly) return;

    // Start the selected filter with a fresh first batch.
    queryClient.removeQueries({
      queryKey: ["notifications", userId, "infinite", nextUnreadOnly],
      exact: true,
    });

    setActionError(null);
    setUnreadOnly(nextUnreadOnly);

    pageRef.current?.closest("main")?.scrollTo({
      top: 0,
      behavior: "auto",
    });
  }

  const error = actionError ?? notifications.error ?? unreadCount.error;

  return (
    <div
      ref={pageRef}
      className="min-h-full bg-slate-50 px-6 py-8 text-slate-900 dark:bg-slate-950 dark:text-slate-100 lg:px-8"
    >
      <div className="space-y-6">
        <header>
          <h1 className="text-xl font-semibold tracking-tight">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Ticket updates and actions that need your attention.
          </p>
        </header>

        <div className="flex items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800">
          <div
            role="group"
            aria-label="Filter notifications"
            className="flex gap-6"
          >
            {[
              { label: "All", unread: false },
              { label: "Unread", unread: true },
            ].map((filter) => {
              const active = unreadOnly === filter.unread;

              return (
                <button
                  key={filter.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => changeFilter(filter.unread)}
                  className={`-mb-px border-b-2 pb-3 text-sm font-medium transition-colors ${
                    active
                      ? "border-slate-900 text-slate-900 dark:border-slate-100 dark:text-slate-100"
                      : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                  }`}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={!enabled || markAllRead.isPending || !unreadCount.data}
            onClick={() => markAllRead.mutate()}
            className="mb-2.5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-300 dark:hover:text-blue-400"
          >
            {markAllRead.isPending ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <CheckCheck className="size-4" />
            )}
            Mark all read
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <p>{getErrorMessage(error)}</p>
            </div>

            <button
              type="button"
              disabled={notifications.isFetching}
              onClick={() => {
                setActionError(null);
                void refreshNotifications();
              }}
              className="text-sm font-medium underline disabled:opacity-50"
            >
              Refresh list
            </button>
          </div>
        )}

        <section
          aria-label="Notifications"
          aria-busy={notifications.isFetching}
          className="overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
        >
          {notifications.isPending ? (
            <div
              role="status"
              className="flex items-center justify-center gap-3 px-6 py-16 text-sm text-slate-500"
            >
              <LoaderCircle className="size-5 animate-spin" />
              Loading notifications…
            </div>
          ) : notifications.isError && !notifications.data ? (
            <div className="px-6 py-16 text-center">
              <AlertCircle className="mx-auto mb-3 size-8 text-slate-300 dark:text-slate-600" />
              <p className="text-sm text-slate-500">
                Notifications could not be loaded.
              </p>
            </div>
          ) : items.length === 0 ? (
            <div className="px-6 py-16 text-center">
              {unreadOnly ? (
                <CheckCheck className="mx-auto mb-3 size-8 text-slate-300 dark:text-slate-600" />
              ) : (
                <Bell className="mx-auto mb-3 size-8 text-slate-300 dark:text-slate-600" />
              )}
              <h2 className="text-sm font-medium">
                {unreadOnly
                  ? "You're all caught up"
                  : "No notifications yet"}
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {unreadOnly
                  ? "You have no unread notifications."
                  : "Updates about your tickets will appear here."}
              </p>
            </div>
          ) : (
            groups.map((group) => (
              <div key={group.label}>
                <h2 className="border-b border-slate-100 bg-slate-50/70 px-5 py-2 text-xs font-medium text-slate-500 first:border-t-0 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400">
                  {group.label}
                </h2>

                <ul className="divide-y divide-slate-100 border-b border-slate-100 last:border-b-0 dark:divide-slate-800 dark:border-slate-800">
                  {group.items.map((item) => (
                    <li
                      key={item.id}
                      className="group relative flex items-start gap-3 px-5 py-4 transition-colors hover:bg-slate-50 focus-within:bg-slate-50 dark:hover:bg-slate-800/40 dark:focus-within:bg-slate-800/40"
                    >
                      <span
                        aria-hidden="true"
                        className={`mt-1.5 size-2 shrink-0 rounded-full ${
                          item.is_read
                            ? "bg-transparent"
                            : "bg-blue-600 dark:bg-blue-400"
                        }`}
                      />

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                          <h3
                            className={`break-words text-sm ${
                              item.is_read
                                ? "font-normal text-slate-600 dark:text-slate-400"
                                : "font-semibold text-slate-900 dark:text-white"
                            }`}
                          >
                            {/* after:inset-0 stretches this link over the whole row */}
                            <Link
                              to={`/dashboard/tickets/${encodeURIComponent(item.ticket_id)}`}
                              onClick={() => {
                                if (!item.is_read) markOneRead(item.id);
                              }}
                              className="rounded-sm outline-none after:absolute after:inset-0 focus-visible:underline"
                            >
                              {!item.is_read && (
                                <span className="sr-only">Unread: </span>
                              )}
                              {item.title}
                            </Link>
                          </h3>

                          {item.requires_action && (
                            <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                              Action required
                            </span>
                          )}
                        </div>

                        <p
                          className={`mt-1 line-clamp-2 whitespace-pre-wrap break-words text-sm leading-relaxed ${
                            item.is_read
                              ? "text-slate-500"
                              : "text-slate-600 dark:text-slate-300"
                          }`}
                        >
                          {item.message}
                        </p>

                        <p className="mt-1.5 text-xs text-slate-400 dark:text-slate-500">
                          <time dateTime={item.created_at}>
                            {formatTimestamp(
                              item.created_at,
                              group.label === "Earlier",
                            )}
                          </time>
                          <span className="mx-1.5" aria-hidden="true">
                            ·
                          </span>
                          <span className="capitalize">
                            {formatEventType(item.event_type)}
                          </span>
                        </p>
                      </div>

                      {!item.is_read && (
                        <button
                          type="button"
                          disabled={markAllRead.isPending}
                          onClick={() => markOneRead(item.id)}
                          className="relative z-10 shrink-0 rounded-md px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-blue-600 focus-visible:opacity-100 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-blue-400 sm:opacity-0 sm:group-hover:opacity-100"
                        >
                          Mark read
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}

          <div ref={sentinelRef} className="h-px" aria-hidden="true" />

          {items.length > 0 && (
            <footer
              aria-live="polite"
              className="flex min-h-16 flex-col items-center justify-center gap-1 border-t border-slate-100 px-4 py-4 text-xs text-slate-400 dark:border-slate-800 dark:text-slate-500"
            >
              {notifications.isFetchingNextPage ? (
                <span className="inline-flex items-center gap-2">
                  <LoaderCircle className="size-4 animate-spin" />
                  Loading more…
                </span>
              ) : notifications.hasNextPage ? (
                <button
                  type="button"
                  onClick={() => void fetchNextPage()}
                  className="font-medium text-blue-600 hover:underline dark:text-blue-400"
                >
                  {notifications.isFetchNextPageError
                    ? "Retry loading more"
                    : "Load more"}
                </button>
              ) : (
                <span>You've reached the end</span>
              )}

              <span>
                {items.length} of {total} loaded
              </span>
            </footer>
          )}
        </section>
      </div>
    </div>
  );
}
