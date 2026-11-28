import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { useAuthStore } from "@/store/auth.store";
import { useToastStore } from "@/store/toast.store";
import { refreshAccessToken } from "@/lib/axios";
import { fetchNotificationById, NOTIFICATIONS_KEY } from "@/api/notification.api";
import { invalidateTicketData } from "@/api/ticket.api";
import type { NotificationSocketMessage } from "@/types/notification.type";

const PING_INTERVAL_MS = 25_000;
const MAX_BACKOFF_MS = 30_000;
// Close code the notification service uses for auth / policy failures.
const POLICY_VIOLATION = 1008;

function getSocketUrl(): string {
  const override = import.meta.env.VITE_NOTIFICATION_WS_URL as string | undefined;
  if (override) {
    return `${override.replace(/\/+$/, "")}/notifications/ws`;
  }
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.host}/api/v1/notifications/ws`;
}

/**
 * Keeps a realtime connection to the notification service while the user is
 * logged in. When the inbox changes it refreshes notification + ticket data
 * and shows a toast for newly created notifications.
 */
export function useNotificationSocket() {
  const queryClient = useQueryClient();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const userId = useAuthStore((s) => s.user?.id);

  useEffect(() => {
    if (!isAuthenticated || !userId) return;

    let socket: WebSocket | null = null;
    let pingTimer: number | undefined;
    let reconnectTimer: number | undefined;
    let attempts = 0;
    let disposed = false;

    const clearTimers = () => {
      window.clearInterval(pingTimer);
      window.clearTimeout(reconnectTimer);
    };

    const scheduleReconnect = (delay?: number) => {
      if (disposed) return;
      const backoff = delay ?? Math.min(1000 * 2 ** attempts, MAX_BACKOFF_MS);
      attempts += 1;
      reconnectTimer = window.setTimeout(connect, backoff);
    };

    const handleCreated = async (notificationId: string | null) => {
      // A ticket event happened that concerns this user: refresh ticket views.
      invalidateTicketData(queryClient);

      if (!notificationId) return;
      try {
        const notification = await fetchNotificationById(notificationId);
        useToastStore.getState().push({
          title: notification.title,
          message: notification.message,
          href: notification.ticket_id ? `/dashboard/tickets/${notification.ticket_id}` : undefined,
          variant: "info",
        });
      } catch {
        // Toast is best effort; the inbox itself is already refreshed.
      }
    };

    function connect() {
      if (disposed) return;

      const token = useAuthStore.getState().accessToken;
      if (!token) return;

      socket = new WebSocket(getSocketUrl());

      socket.onopen = () => {
        socket?.send(JSON.stringify({ type: "authenticate", access_token: token }));
      };

      socket.onmessage = (event) => {
        let message: NotificationSocketMessage;
        try {
          message = JSON.parse(event.data as string) as NotificationSocketMessage;
        } catch {
          return;
        }

        if (message.type === "ready") {
          attempts = 0;
          window.clearInterval(pingTimer);
          pingTimer = window.setInterval(() => {
            if (socket?.readyState === WebSocket.OPEN) {
              socket.send(JSON.stringify({ type: "ping" }));
            }
          }, PING_INTERVAL_MS);
          // Catch up on anything missed while disconnected.
          queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY });
          return;
        }

        if (message.type === "notifications.changed") {
          queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY });
          if (message.reason === "created") {
            void handleCreated(message.notification_id);
          }
        }
      };

      socket.onclose = async (event) => {
        window.clearInterval(pingTimer);
        socket = null;
        if (disposed) return;

        if (event.code === POLICY_VIOLATION) {
          // Usually an expired access token: refresh it, then reconnect.
          try {
            await refreshAccessToken();
            // Backoff still applies so a persistent policy failure can't spin.
            scheduleReconnect();
          } catch {
            // Refresh failed: the session is over. REST calls will redirect to login.
          }
          return;
        }

        scheduleReconnect();
      };
    }

    connect();

    return () => {
      disposed = true;
      clearTimers();
      if (socket) {
        socket.onclose = null;
        socket.close(1000);
        socket = null;
      }
    };
  }, [isAuthenticated, userId, queryClient]);
}
