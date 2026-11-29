import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/axios";
import type {
  PerformanceResponseDTO,
  PerformanceQueryDTO,
  TicketAnalyticsQueryDTO,
  TicketAnalyticsResponseDTO,
} from "@/types/analytics.type";

export const fetchPerformance = async (
  query: PerformanceQueryDTO
): Promise<PerformanceResponseDTO> => {
  const response = await api.get<PerformanceResponseDTO>(
    "/analytics/performance",
    {
      params: {
        dimension_type: query.dimension_type,
        dimension_id: query.dimension_id,
      },
    }
  );

  return response.data;
};

export const usePerformanceQuery = (
  query: PerformanceQueryDTO | undefined
) => {
  return useQuery({
    queryKey: ["performance", query],
    queryFn: () => fetchPerformance(query!),
    enabled: !!query?.dimension_type && !!query?.dimension_id,
  });
};

export const fetchTicketAnalytics = async (
  query?: TicketAnalyticsQueryDTO
): Promise<TicketAnalyticsResponseDTO> => {
  const response = await api.get<TicketAnalyticsResponseDTO>(
    "/analytics/tickets",
    {
      params: {
        ...(query?.start_date ? { start_date: query.start_date } : {}),
        ...(query?.end_date ? { end_date: query.end_date } : {}),
      },
    }
  );

  return response.data;
};

export const useTicketAnalyticsQuery = (query?: TicketAnalyticsQueryDTO) => {
  return useQuery({
    queryKey: ["ticket-analytics", query?.start_date ?? null, query?.end_date ?? null],
    queryFn: () => fetchTicketAnalytics(query),
  });
};
