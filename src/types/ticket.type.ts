export type TicketPriority = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export type TicketStatus =
  | "NEW"
  | "ASSIGNED"
  | "INPROCESS"
  | "FORWARDED"
  | "ESCALATED"
  | "RESOLVED"
  | "CLOSED"
  | "COMPLETED";

export type TicketActivityType =
  | "CREATED"
  | "DISPATCHED"
  | "ACKNOWLEDGE"
  | "FORWARDED"
  | "ESCALATED"
  | "COMPLETED"
  | "TERMINATED";

export interface TicketActivityResponseDTO {
  id: string;
  ticket_id: string;
  activity_type: TicketActivityType | string;
  actor_id: string | null;
  created_at: string | null;
}

export interface TicketResponseDTO {
  id: string;
  title: string;
  description: string;
  priority: TicketPriority | string;
  status: TicketStatus | string;
  category_id: string;
  created_by: string;
  current_assignment_id: string | null;
  activities: TicketActivityResponseDTO[];
  created_at: string | null;
  updated_at: string | null;
  resolved_at: string | null;
}

export interface TicketQueryDTO {
  page?: number;
  limit?: number;
  status?: string;
  priority?: string;
  category_id?: string | null;
  user_id?: string;
  assignment_role?: "responsible" | "backup" | "all";
  search?: string;
  created_by?: string;
  ticket_id?: string;
  acknowledgment_sla_breached?: boolean;
  resolution_sla_breached?: boolean;
  sort_by?: "created_at" | "updated_at" | "priority" | "status";
  sort_order?: "asc" | "desc";
}

export interface TicketCreateDTO {
  title: string;
  description: string;
  priority?: TicketPriority;
  category_id: string;
}
