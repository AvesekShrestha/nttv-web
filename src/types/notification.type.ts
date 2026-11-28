export interface NotificationResponseDTO {
  id: string;
  recipient_user_id: string;
  event_type: string;
  ticket_id: string;
  assignment_id: string | null;
  title: string;
  message: string;
  requires_action: boolean;
  created_at: string;
  read_at: string | null;
  is_read: boolean;
}

export interface NotificationListResponse {
  items: NotificationResponseDTO[];
  total: number;
  page: number;
  limit: number;
}

export interface NotificationQueryDTO {
  page?: number;
  limit?: number;
  unread_only?: boolean;
}

export interface UnreadCountResponse {
  unread_count: number;
}

export interface MarkAllReadResponse {
  updated_count: number;
}

/** Messages pushed by the notification service websocket. */
export type NotificationSocketMessage =
  | { type: "ready"; user_id: string }
  | { type: "pong" }
  | {
      type: "notifications.changed";
      user_id: string;
      reason: "created" | "read" | "read_all";
      notification_id: string | null;
    };
