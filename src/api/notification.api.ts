import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/axios";
import { useAuthStore } from "@/store/auth.store";
import type {
  MarkAllReadResponse,
  NotificationListResponse,
  NotificationQueryDTO,
  NotificationResponseDTO,
  UnreadCountResponse,
} from "@/types/notification.type";

export const NOTIFICATIONS_KEY = ["notifications"] as const;

export const fetchNotifications = async (
  query: NotificationQueryDTO,
): Promise<NotificationListResponse> => {
  const response = await api.get<NotificationListResponse>("/notifications", {
    params: {
      page: query.page,
      limit: query.limit,
      unread_only: query.unread_only || undefined,
    },
  });
  return response.data;
};

export const fetchNotificationById = async (id: string): Promise<NotificationResponseDTO> => {
  const response = await api.get<NotificationResponseDTO>(`/notifications/${id}`);
  return response.data;
};

export const fetchUnreadCount = async (): Promise<number> => {
  const response = await api.get<UnreadCountResponse>("/notifications/unread-count");
  return response.data.unread_count;
};

export const markNotificationRead = async (id: string): Promise<NotificationResponseDTO> => {
  const response = await api.patch<NotificationResponseDTO>(`/notifications/${id}/read`);
  return response.data;
};

export const markAllNotificationsRead = async (): Promise<number> => {
  const response = await api.patch<MarkAllReadResponse>("/notifications/read-all");
  return response.data.updated_count;
};

// --- Hooks ---

export const useNotificationsQuery = (query: NotificationQueryDTO) => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: [...NOTIFICATIONS_KEY, "list", query],
    queryFn: () => fetchNotifications(query),
    placeholderData: (previous) => previous,
    enabled: isAuthenticated,
  });
};

export const useUnreadCountQuery = () => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: [...NOTIFICATIONS_KEY, "unread-count"],
    queryFn: fetchUnreadCount,
    enabled: isAuthenticated,
    // Fallback polling in case the websocket is unavailable.
    refetchInterval: 60_000,
  });
};

export const useMarkNotificationReadMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => markNotificationRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY });
    },
  });
};

export const useMarkAllNotificationsReadMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY });
    },
  });
};
