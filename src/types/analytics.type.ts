import type { TicketStatus, TicketPriority } from "./ticket.type";
export type PerformanceDimensionType = "AGENT" | "TEAM";
export type TicketCategory = "IPTV" | "VOICE" | "DATA" | "FTTH" | "Network";

export interface PerformanceResponseDTO {
  dimension_type: PerformanceDimensionType;
  dimension_id: string;

  total_tickets_received: number;
  total_tickets_acknowledged: number;
  total_tickets_resolved: number;
  total_tickets_forwarded: number;
  total_tickets_escalated: number;

  total_acknowledgment_sla_eligible: number;
  total_acknowledgment_sla_breached: number;

  total_resolution_sla_eligible: number;
  total_resolution_sla_breached: number;

  avg_acknowledgment_seconds: number;
  avg_resolution_seconds: number;
}

export interface PerformanceQueryDTO {
  dimension_type: PerformanceDimensionType;
  dimension_id: string;
}

export interface TicketSummaryDTO {
  total_tickets: number;
  resolved_tickets: number;
  unresolved_tickets: number;
  resolution_rate: number;
  average_resolution_seconds: number;
}

export interface TicketDistributionDTO {
  by_status: Record<TicketStatus, number>;
  by_priority: Record<TicketPriority, number>;
  by_category: Record<TicketCategory, number>;
}

export interface TicketTrendPointDTO {
  date: string;
  created: number;
  resolved: number;
}

export interface TicketComparisonDTO {
  current_period_tickets: number;
  previous_period_tickets: number;
  growth_percentage: number;
}

export interface TicketAnalyticsQueryDTO {
  start_date?: string | null;
  end_date?: string | null;
}

export interface TicketAnalyticsResponseDTO {
  start_date: string | null;
  end_date: string | null;
  summary: TicketSummaryDTO;
  distribution: TicketDistributionDTO;
  trends: TicketTrendPointDTO[];
  comparison: TicketComparisonDTO;
}
