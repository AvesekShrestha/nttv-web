/* ================================
   Ticket Activity
================================ */

export interface TicketActivityDTO {
  id: string;
  source_event_id: string;
  ticket_id: string;
  assignment_id: string | null;
  actor_id: string | null;
  agent_id: string | null;
  team_id: string | null;
  activity_type: string;
  occurred_at: string;
}

export interface AgentActivitySummaryQueryDTO {
  user_id: string;
  start_time?: string;
  end_time?: string;
}

/* ================================
   Ticket Analytics
================================ */

export type TicketDistributionGroupBy =
  | 'status'
  | 'priority'
  | 'category';

export interface TicketAnalyticsDTO {
  ticket_id: string;
  category_id: string;
  created_by: string;
  priority: string;
  current_status: string;
  created_at: string;
  resolved_at: string | null;
  resolved_by: string | null;
}

export interface TicketSummaryResponseDTO {
  total_tickets: number;
  resolved_tickets: number;
  unresolved_tickets: number;
}

export interface TicketDistributionDTO {
  name: string;
  total: number;
}

export interface TicketDistributionResponseDTO {
  group_by: string;
  items: TicketDistributionDTO[];
}

export interface TicketAnalyticsQueryDTO {
  start_date?: string;
  end_date?: string;
  user_id?: string;
}

export interface TicketDistributionQueryDTO
  extends TicketAnalyticsQueryDTO {
  group_by: TicketDistributionGroupBy;
}

/* ================================
   Leaderboard & Agent Scores
================================ */

export interface LeaderboardQueryDTO {
  start_date?: string;
  end_date?: string;
}

export interface LeaderboardDTO {
  rank: number;
  agent_id: string;
  total_points: number;
}

export interface AgentScoreHistoryQueryDTO {
  start_date?: string;
  end_date?: string;
}

export interface ActivityScoreBreakdownDTO {
  ticket_id: string;
  activity_type: string;
  total_points: number;
  occurred_at: string;
}

export interface AgentScoreHistoryDTO {
  agent_id: string;
  total_points: number;
  activity_breakdown: ActivityScoreBreakdownDTO[];
}

/* ================================
   Performance Metrics
================================ */

export type PerformanceDimensionType = 'AGENT' | 'TEAM';

export interface PerformanceMetricQueryDTO {
  dimension_type: PerformanceDimensionType;
  dimension_id: string;
  start_date?: string;
  end_date?: string;
}

export interface PerformanceMetricDTO {
  id: string;
  dimension_type: PerformanceDimensionType;
  dimension_id: string;

  tickets_received: number;
  tickets_acknowledged: number;
  tickets_resolved: number;
  tickets_forwarded: number;
  tickets_escalated: number;

  acknowledgment_sla_eligible: number;
  acknowledgment_sla_breached: number;

  resolution_sla_eligible: number;
  resolution_sla_breached: number;
}

/* ================================
   Ticket Duration
================================ */

export interface TicketDurationDTO {
  ticket_id: string;
  total_acknowledgment_time_seconds: number;
  total_hold_time_seconds: number;
}
