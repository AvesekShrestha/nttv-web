import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/axios";

import type {
  LeaderboardQueryDTO,
  LeaderboardDTO,
  AgentScoreHistoryDTO,
  AgentScoreHistoryQueryDTO,
  TicketAnalyticsQueryDTO,
  TicketAnalyticsDTO,
  TicketSummaryResponseDTO,
  TicketDistributionQueryDTO,
  TicketDistributionResponseDTO,
  TicketDurationDTO,
  PerformanceMetricQueryDTO,
  PerformanceMetricDTO,
  TicketActivityDTO,
} from "@/types/analytics.type";
import type { TicketMapResponseDTO } from "@/types/ticket.type";

const cleanParams = <T extends object>(params: T): Partial<T> =>
  Object.fromEntries(
    Object.entries(params).filter(
      ([, v]) => v !== "" && v !== undefined && v !== null,
    ),
  ) as Partial<T>;

// --------------------------------------------------
// Query keys
// --------------------------------------------------

export const analyticsKeys = {
  all: ["analytics"] as const,

  leaderboard: (query: LeaderboardQueryDTO) =>
    [...analyticsKeys.all, "leaderboard", cleanParams(query)] as const,

  allAgentScores: (query: AgentScoreHistoryQueryDTO) =>
    [...analyticsKeys.all, "agent-scores", cleanParams(query)] as const,

  agentScoreHistory: (agentId: string, query: AgentScoreHistoryQueryDTO) =>
    [
      ...analyticsKeys.all,
      "agent-score-history",
      agentId,
      cleanParams(query),
    ] as const,

  tickets: (query: TicketAnalyticsQueryDTO) =>
    [...analyticsKeys.all, "tickets", cleanParams(query)] as const,

  ticketSummary: (query: TicketAnalyticsQueryDTO) =>
    [...analyticsKeys.all, "ticket-summary", cleanParams(query)] as const,

  ticketDistribution: (query: TicketDistributionQueryDTO) =>
    [...analyticsKeys.all, "ticket-distribution", cleanParams(query)] as const,

  ticketLocations: () => [...analyticsKeys.all, "ticket-locations"] as const,

  ticketDuration: (ticketId: string) =>
    [...analyticsKeys.all, "ticket-duration", ticketId] as const,

  agentTicketDuration: (ticketId: string, agentId: string) =>
    [...analyticsKeys.all, "agent-ticket-duration", ticketId, agentId] as const,

  performance: (query: PerformanceMetricQueryDTO) =>
    [...analyticsKeys.all, "performance", cleanParams(query)] as const,

  ticketAgentActivities: (ticketId: string, agentId: string) =>
    [
      ...analyticsKeys.all,
      "ticket-agent-activities",
      ticketId,
      agentId,
    ] as const,
};

// --------------------------------------------------
// API functions
// --------------------------------------------------

export const fetchLeaderboard = async (
  query: LeaderboardQueryDTO,
): Promise<LeaderboardDTO[]> => {
  const response = await api.get<LeaderboardDTO[]>(
    "/api/v1/analytics/leaderboard",
    { params: cleanParams(query) },
  );
  return response.data;
};

export const fetchAllAgentScores = async (
  query: AgentScoreHistoryQueryDTO,
): Promise<AgentScoreHistoryDTO[]> => {
  const response = await api.get<AgentScoreHistoryDTO[]>(
    "/api/v1/analytics/agent-scores",
    { params: cleanParams(query) },
  );
  return response.data;
};

export const fetchAgentScoreHistory = async (
  agentId: string,
  query: AgentScoreHistoryQueryDTO,
): Promise<AgentScoreHistoryDTO> => {
  const response = await api.get<AgentScoreHistoryDTO>(
    `/api/v1/analytics/agents/${encodeURIComponent(agentId)}/history`,
    { params: cleanParams(query) },
  );
  return response.data;
};

export const fetchTicketAnalytics = async (
  query: TicketAnalyticsQueryDTO,
): Promise<TicketAnalyticsDTO[]> => {
  const response = await api.get<TicketAnalyticsDTO[]>(
    "/api/v1/analytics/tickets/",
    { params: cleanParams(query) },
  );
  return response.data;
};

export const fetchTicketSummary = async (
  query: TicketAnalyticsQueryDTO,
): Promise<TicketSummaryResponseDTO> => {
  const response = await api.get<TicketSummaryResponseDTO>(
    "/api/v1/analytics/tickets/summary",
    { params: cleanParams(query) },
  );
  return response.data;
};

export const fetchTicketDistribution = async (
  query: TicketDistributionQueryDTO,
): Promise<TicketDistributionResponseDTO> => {
  const response = await api.get<TicketDistributionResponseDTO>(
    "/api/v1/analytics/tickets/distribution",
    { params: cleanParams(query) },
  );
  return response.data;
};

export const fetchTicketDuration = async (
  ticketId: string,
): Promise<TicketDurationDTO> => {
  const response = await api.get<TicketDurationDTO>(
    `/api/v1/analytics/tickets/${encodeURIComponent(ticketId)}/duration`,
  );
  return response.data;
};

export const fetchAgentTicketDuration = async (
  ticketId: string,
  agentId: string,
): Promise<TicketDurationDTO> => {
  const response = await api.get<TicketDurationDTO>(
    `/api/v1/analytics/tickets/${encodeURIComponent(ticketId)}/agents/${encodeURIComponent(agentId)}/duration`,
  );
  return response.data;
};

export const fetchPerformanceMetrics = async (
  query: PerformanceMetricQueryDTO,
): Promise<PerformanceMetricDTO> => {
  const response = await api.get<PerformanceMetricDTO>(
    "/api/v1/analytics/performance/",
    { params: cleanParams(query) },
  );
  return response.data;
};

export const fetchTicketActivities = async (
  ticketId: string,
  agentId: string,
): Promise<TicketActivityDTO[]> => {
  const response = await api.get<TicketActivityDTO[]>(
    `/api/v1/analytics/tickets/${encodeURIComponent(ticketId)}/agent/${encodeURIComponent(agentId)}/activities`,
  );
  return response.data;
};

export const fetchTicketsLocation = async (): Promise<TicketMapResponseDTO> => {
  const response = await api.get<TicketMapResponseDTO>(
    "/api/v1/analytics/tickets/locations",
  );
  return response.data;
};

// --------------------------------------------------
// React Query hooks
// --------------------------------------------------

export const useLeaderboardQuery = (
  query: LeaderboardQueryDTO,
  enabled = true,
) =>
  useQuery({
    queryKey: analyticsKeys.leaderboard(query),
    queryFn: () => fetchLeaderboard(query),
    enabled,
  });

export const useAllAgentScoresQuery = (
  query: AgentScoreHistoryQueryDTO,
  enabled = true,
) =>
  useQuery({
    queryKey: analyticsKeys.allAgentScores(query),
    queryFn: () => fetchAllAgentScores(query),
    enabled,
  });

export const useAgentScoreHistoryQuery = (
  agentId: string,
  query: AgentScoreHistoryQueryDTO,
  enabled = true,
) =>
  useQuery({
    queryKey: analyticsKeys.agentScoreHistory(agentId, query),
    queryFn: () => fetchAgentScoreHistory(agentId, query),
    enabled: enabled && Boolean(agentId),
  });

export const useTicketAnalyticsQuery = (
  query: TicketAnalyticsQueryDTO,
  enabled = true,
) =>
  useQuery({
    queryKey: analyticsKeys.tickets(query),
    queryFn: () => fetchTicketAnalytics(query),
    enabled,
  });

export const useTicketSummaryQuery = (
  query: TicketAnalyticsQueryDTO,
  enabled = true,
) =>
  useQuery({
    queryKey: analyticsKeys.ticketSummary(query),
    queryFn: () => fetchTicketSummary(query),
    enabled,
  });

export const useTicketDistributionQuery = (
  query: TicketDistributionQueryDTO,
  enabled = true,
) =>
  useQuery({
    queryKey: analyticsKeys.ticketDistribution(query),
    queryFn: () => fetchTicketDistribution(query),
    enabled,
  });

export const useTicketDurationQuery = (ticketId: string, enabled = true) =>
  useQuery({
    queryKey: analyticsKeys.ticketDuration(ticketId),
    queryFn: () => fetchTicketDuration(ticketId),
    enabled: enabled && Boolean(ticketId),
  });

export const useAgentTicketDurationQuery = (
  ticketId: string,
  agentId: string,
  enabled = true,
) =>
  useQuery({
    queryKey: analyticsKeys.agentTicketDuration(ticketId, agentId),
    queryFn: () => fetchAgentTicketDuration(ticketId, agentId),
    enabled: enabled && Boolean(ticketId) && Boolean(agentId),
  });

export const usePerformanceMetricsQuery = (
  query: PerformanceMetricQueryDTO,
  enabled = true,
) =>
  useQuery({
    queryKey: analyticsKeys.performance(query),
    queryFn: () => fetchPerformanceMetrics(query),
    enabled: enabled && Boolean(query.dimension_id),
  });

export const useTicketActivitiesQuery = (
  ticketId: string,
  agentId: string,
  enabled = true,
) =>
  useQuery({
    queryKey: analyticsKeys.ticketAgentActivities(ticketId, agentId),
    queryFn: () => fetchTicketActivities(ticketId, agentId),
    enabled: enabled && Boolean(ticketId) && Boolean(agentId),
  });

export const useTicketsLocation = (enabled = true) =>
  useQuery({
    queryKey: analyticsKeys.ticketLocations(),
    queryFn: fetchTicketsLocation,
    enabled,
  });
