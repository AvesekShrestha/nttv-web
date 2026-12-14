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

// Fetch all notifications
export const fetchNotifications = async (
  query: NotificationQueryDTO
): Promise<NotificationResponseDTO[]> => {
  const response = await api.get<NotificationResponseDTO[]>("/api/v1/notification/", {
    params: {
      user_id: query.user_id,
      is_read: query.is_read,
      limit: query.limit ?? 20,
      offset: query.offset ?? 0,
    },
  });

  return response.data;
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

// Fetch all notifications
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

