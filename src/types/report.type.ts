
export type IsoDateString = string; // e.g., "2026-11-30"
export type IsoDateTimeString = string; // e.g., "2026-11-30T12:00:00Z"

export interface DateRangeQuery {
  start_date?: IsoDateString | null;
  end_date?: IsoDateString | null;
}

export interface PaginationQuery {
  page?: number; // default: 1, min: 1
  limit?: number; // default: 10, min: 1, max: 100
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

// =============================================================
// Agent Report DTOs
// =============================================================

export interface AgentReportSummaryDTO {
  agent_id: string;
  total_completed_tickets: number;
  total_points: number;
  total_hold_time_seconds: number;
  average_hold_time_seconds: number;
  total_sla_eligible: number;
  total_sla_breached: number;
  sla_compliance_percentage: number;
}

export interface AgentCompletedTicketDTO {
  ticket_id: string;
  title: string;
  priority: string;
  completed_at: IsoDateTimeString;
  total_points: number;
  hold_time_seconds: number;
  sla_eligible: boolean;
  sla_breached: boolean;
}

export type AgentCompletedTicketsResponse =
  PaginatedResponse<AgentCompletedTicketDTO>;

// =============================================================
// Team Report DTOs
// =============================================================

export interface TeamReportSummaryDTO {
  team_id: string;
  total_completed_tickets: number;
  total_hold_time_seconds: number;
  average_hold_time_seconds: number;
  total_sla_eligible: number;
  total_sla_breached: number;
  sla_compliance_percentage: number;
  total_received: number;
  total_forwarded: number;
  total_escalated: number;
}

export interface TeamCompletedTicketDTO {
  ticket_id: string;
  title: string;
  priority: string;
  completed_at: IsoDateTimeString;
  hold_time_seconds: number;
  sla_eligible: boolean;
  sla_breached: boolean;
}

export type TeamCompletedTicketsResponse =
  PaginatedResponse<TeamCompletedTicketDTO>;

// =============================================================
// Ticket Report DTOs
// =============================================================

export interface TicketActivityDTO {
  activity_id: string;
  actor_id: string | null;
  agent_id: string | null;
  activity_type: string;
  occurred_at: IsoDateTimeString;
  points: number;
}

export interface AgentTicketParticipationDTO {
  agent_id: string;
  total_points: number;
  hold_time_seconds: number;
  sla_eligible: boolean;
  sla_breached: boolean;
}

export interface TeamTicketParticipationDTO {
  team_id: string;
  hold_time_seconds: number;
  sla_eligible: boolean;
  sla_breached: boolean;
}

export interface TicketReportDTO {
  ticket_id: string;
  title: string;
  description: string | null;
  priority: string;
  status: string;
  category_id: string | null;
  created_by: string;
  created_at: IsoDateTimeString;
  resolved_at: IsoDateTimeString | null;
  resolution_duration_seconds: number | null;
  sla_eligible: boolean;
  sla_breached: boolean;
  total_points: number;
  agents: AgentTicketParticipationDTO[];
  teams: TeamTicketParticipationDTO[];
  activities: TicketActivityDTO[];
}

export type CompletedTicketReportsResponse =
  PaginatedResponse<TicketReportDTO>;

// =============================================================
// Endpoint Query Parameter Types
// =============================================================

export type AgentSummaryQuery = DateRangeQuery;
export type AgentCompletedTicketsQuery = DateRangeQuery & PaginationQuery;

export type TeamSummaryQuery = DateRangeQuery;
export type TeamCompletedTicketsQuery = DateRangeQuery & PaginationQuery;

export type CompletedTicketReportsQuery = DateRangeQuery & PaginationQuery;
