import { useQuery, useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { api } from "@/lib/axios";
import type { TicketResponseDTO, TicketQueryDTO, TicketCreateDTO } from "@/types/ticket.type";
import type { ReassignmentDTO, AssignmentResponseDTO } from "@/types/assignment.type";
import type { PaginatedResponse } from "@/types/pagination.type";

const isSet = (value: string | null | undefined) =>
  value !== undefined && value !== null && value !== "" && value !== "all";

export const fetchTickets = async (query: TicketQueryDTO): Promise<PaginatedResponse<TicketResponseDTO>> => {
  const response = await api.get<PaginatedResponse<TicketResponseDTO>>("/ticket/", {
    params: {
      page: query.page,
      limit: query.limit,
      status: isSet(query.status) ? query.status : undefined,
      priority: isSet(query.priority) ? query.priority : undefined,
      category_id: isSet(query.category_id) ? query.category_id : undefined,
      // assignment_role is only meaningful together with user_id
      user_id: query.user_id || undefined,
      assignment_role: query.user_id ? query.assignment_role : undefined,
      created_by: query.created_by || undefined,
      ticket_id: query.ticket_id || undefined,
      acknowledgment_sla_breached: query.acknowledgment_sla_breached,
      resolution_sla_breached: query.resolution_sla_breached,
      sort_by: query.sort_by,
      sort_order: query.sort_order,
      search: query.search?.trim() || undefined,
    },
  });

  return response.data;
};

export const fetchTicketById = async (id: string): Promise<TicketResponseDTO> => {
  const response = await api.get<TicketResponseDTO>(`/ticket/${id}`);
  return response.data;
};

export const fetchTicketAssignments = async (ticketId: string): Promise<AssignmentResponseDTO[]> => {
  const response = await api.get<AssignmentResponseDTO[]>(`/ticket/${ticketId}/assignments`);
  return response.data;
};

export const createTicket = async (payload: TicketCreateDTO): Promise<TicketResponseDTO> => {
  const response = await api.post<TicketResponseDTO>("/ticket/", payload);
  return response.data;
};

export const deleteTicket = async (id: string): Promise<boolean> => {
  const response = await api.delete<boolean>(`/ticket/${id}`);
  return response.data;
};

export const acknowledgeTicket = async (id: string): Promise<TicketResponseDTO> => {
  // NOTE: the ticket service exposes this route with the spelling "acknowldege".
  const response = await api.post<TicketResponseDTO>(`/ticket/${id}/acknowldege`);
  return response.data;
};

export const completeTicket = async (id: string): Promise<TicketResponseDTO> => {
  const response = await api.post<TicketResponseDTO>(`/ticket/${id}/complete`);
  return response.data;
};

export const forwardTicket = async ({ id, payload }: { id: string; payload: ReassignmentDTO }): Promise<AssignmentResponseDTO> => {
  const response = await api.post<AssignmentResponseDTO>(`/ticket/${id}/forward`, payload);
  return response.data;
};

export const escalateTicket = async ({ id, payload }: { id: string; payload: ReassignmentDTO }): Promise<AssignmentResponseDTO> => {
  const response = await api.post<AssignmentResponseDTO>(`/ticket/${id}/escalate`, payload);
  return response.data;
};

// --- TanStack Query Hooks ---

export const useTicketsQuery = (query: TicketQueryDTO, options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: ["tickets", query],
    queryFn: () => fetchTickets(query),
    placeholderData: (previousData) => previousData,
    enabled: options?.enabled ?? true,
  });
};

/** Lightweight count query: fetches a single row and returns the total. */
export const useTicketCount = (query: TicketQueryDTO, options?: { enabled?: boolean }) => {
  const { data, isLoading } = useTicketsQuery({ ...query, page: 1, limit: 1 }, options);
  return { total: data?.total ?? 0, isLoading };
};

export const useTicketDetailQuery = (id: string) => {
  return useQuery({
    queryKey: ["ticket", id],
    queryFn: () => fetchTicketById(id),
    enabled: !!id,
  });
};

export const useTicketAssignmentsQuery = (ticketId: string) => {
  return useQuery({
    queryKey: ["ticket-assignments", ticketId],
    queryFn: () => fetchTicketAssignments(ticketId),
    enabled: !!ticketId,
  });
};

// --- Mutations ---

/** Refresh everything that can change when a ticket's lifecycle advances. */
export const invalidateTicketData = (queryClient: QueryClient, ticketId?: string) => {
  queryClient.invalidateQueries({ queryKey: ["tickets"] });
  queryClient.invalidateQueries({ queryKey: ["assignment"] });
  queryClient.invalidateQueries({ queryKey: ["assignments"] });
  queryClient.invalidateQueries({ queryKey: ["claim-eligibility"] });

  if (ticketId) {
    queryClient.invalidateQueries({ queryKey: ["ticket", ticketId] });
    queryClient.invalidateQueries({ queryKey: ["ticket-assignments", ticketId] });
  } else {
    queryClient.invalidateQueries({ queryKey: ["ticket"] });
    queryClient.invalidateQueries({ queryKey: ["ticket-assignments"] });
  }
};

export const useCreateTicketMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: TicketCreateDTO) => createTicket(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
    },
  });
};

export const useDeleteTicketMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteTicket(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
      queryClient.removeQueries({ queryKey: ["ticket", id] });
    },
  });
};

export const useAcknowledgeTicketMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => acknowledgeTicket(id),
    onSuccess: (_, id) => invalidateTicketData(queryClient, id),
  });
};

export const useCompleteTicketMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => completeTicket(id),
    onSuccess: (_, id) => invalidateTicketData(queryClient, id),
  });
};

export const useForwardTicketMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ReassignmentDTO }) => forwardTicket({ id, payload }),
    onSuccess: (_, { id }) => invalidateTicketData(queryClient, id),
  });
};

export const useEscalateTicketMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ReassignmentDTO }) => escalateTicket({ id, payload }),
    onSuccess: (_, { id }) => invalidateTicketData(queryClient, id),
  });
};
