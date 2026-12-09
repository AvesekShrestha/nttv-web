import { api } from "@/lib/axios";
import type {
  InboxNotification,
  NotificationListResponse,
} from "@/types/notification.type";

const config = {
  withCredentials: false,
};

export async function fetchNotifications(
  page: number,
  limit: number,
  unreadOnly: boolean,
): Promise<NotificationListResponse> {
  const { data } = await api.get<NotificationListResponse>(
    "/notifications",
    {
      ...config,
      params: {
        page,
        limit,
        unread_only: unreadOnly,
      },
    },
  );

  return data;
}

export async function fetchUnreadCount(): Promise<number> {
  const { data } = await api.get<{ unread_count: number }>(
    "/notifications/unread-count",
    config,
  );

  return data.unread_count;
}

export async function markNotificationRead(
  id: string,
): Promise<InboxNotification> {
  const { data } = await api.patch<InboxNotification>(
    `/notifications/${encodeURIComponent(id)}/read`,
    undefined,
    config,
  );

  return data;
}

export async function markAllNotificationsRead(): Promise<number> {
  const { data } = await api.patch<{ updated_count: number }>(
    "/notifications/read-all",
    undefined,
    config,
  );

  return data.updated_count;
}
