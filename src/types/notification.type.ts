export interface NotificationResponseDTO {
  id: string;
  user_id: string;
  title: string;
  message: string;
  notification_type: string;
  reference_id: string | null;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

export interface NotificationQueryDTO {
  user_id: string;
  is_read?: boolean;
  limit?: number;
  offset?: number;
}
