export interface InboxNotification {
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
  items: InboxNotification[];
  total: number;
  page: number;
  limit: number;
}
