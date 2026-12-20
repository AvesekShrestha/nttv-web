import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import { api } from "@/lib/axios";
import type {
  NotificationResponseDTO,
  NotificationQueryDTO,
} from "@/types/notification.type";

const DEFAULT_PAGE_SIZE = 20;

// Fetch a single page of notifications
export const fetchNotifications = async (
  query: NotificationQueryDTO
): Promise<NotificationResponseDTO[]> => {
  const response = await api.get<NotificationResponseDTO[]>("/api/v1/notification/", {
    params: {
      user_id: query.user_id,
      is_read: query.is_read,
      limit: query.limit ?? DEFAULT_PAGE_SIZE,
      offset: query.offset ?? 0,
    },
  });

  return response.data;
};

// Fetch all notifications across pages
export const fetchAllNotifications = async (
  query: Omit<NotificationQueryDTO, "limit" | "offset">
): Promise<NotificationResponseDTO[]> => {
  const all: NotificationResponseDTO[] = [];
  const seen = new Set<string>();
  let offset = 0;

  while (true) {
    const batch = await fetchNotifications({
      ...query,
      limit: DEFAULT_PAGE_SIZE,
      offset,
    });

    let added = 0;
    for (const item of batch) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        all.push(item);
        added += 1;
      }
    }

    if (batch.length < DEFAULT_PAGE_SIZE || added === 0) {
      break;
    }

    offset += batch.length;
  }

  return all;
};

// Fetch notification by ID
export const fetchNotificationById = async (
  notificationId: string
): Promise<NotificationResponseDTO> => {
  const response = await api.get<NotificationResponseDTO>(
    `/api/v1/notification/${notificationId}`
  );

  return response.data;
};

// Mark notification as read
export const markNotificationAsRead = async (
  notificationId: string
): Promise<void> => {
  await api.patch(`/api/v1/notification/${notificationId}/read`);
};

// Mark all notifications as read
export const markAllNotificationsAsRead = async (): Promise<void> => {
  await api.patch("/api/v1/notification/read-all");
};

// Fetch a single page of notifications
export const useNotificationsQuery = (
  query: NotificationQueryDTO | undefined
) => {
  return useQuery({
    queryKey: ["notifications", query],
    queryFn: () => fetchNotifications(query!),
    enabled: !!query?.user_id,
    placeholderData: (previousData) => previousData,
  });
};

// Fetch all notifications across pages
export const useAllNotificationsQuery = (
  query: Omit<NotificationQueryDTO, "limit" | "offset"> | undefined
) => {
  return useQuery({
    queryKey: ["notifications", "all", query],
    queryFn: () => fetchAllNotifications(query!),
    enabled: !!query?.user_id,
  });
};

// Fetch notification by ID
export const useNotificationDetailQuery = (
  notificationId: string | undefined
) => {
  return useQuery({
    queryKey: ["notification", notificationId],
    queryFn: () => fetchNotificationById(notificationId!),
    enabled: !!notificationId,
  });
};

// Mark notification as read
export const useMarkNotificationAsReadMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: markNotificationAsRead,

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["notifications"],
      });

      queryClient.invalidateQueries({
        queryKey: ["notification"],
      });
    },
  });
};

// Mark all notifications as read
export const useMarkAllNotificationsAsReadMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: markAllNotificationsAsRead,

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["notifications"],
      });

      queryClient.invalidateQueries({
        queryKey: ["notification"],
      });
    },
  });
};
