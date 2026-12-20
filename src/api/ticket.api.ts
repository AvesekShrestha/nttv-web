import {
  useQuery,
  useMutation,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import type { AxiosError } from "axios";

import { api } from "@/lib/axios";
import { getApiErrorMessage } from "@/lib/apiError";
import { analyticsKeys } from "@/api/analytics.api";

import type { ApiErrorResponse } from "@/types/error.response.type";
import type {
  TicketResponseDTO,
  TicketQueryDTO,
  TicketCreateDTO,
  TicketCommentCreateDTO,
  TicketCommentResponse,
} from "@/types/ticket.type";
import type {
  ReassignmentDTO,
  AssignmentResponseDTO,
} from "@/types/assignment.type";
import type { PaginatedResponse } from "@/types/pagination.type";

// ==================== TYPES ====================

export interface CreateTicketInput {
  payload: TicketCreateDTO;
  file?: File | null;
}

// ==================== API FUNCTIONS ====================

export const fetchTickets = async (
  query: TicketQueryDTO,
): Promise<PaginatedResponse<TicketResponseDTO>> => {
  const response = await api.get<PaginatedResponse<TicketResponseDTO>>(
    "/api/v1/ticket/",
    {
      params: {
        page: query.page,
        limit: query.limit,
        status:
          query.status && query.status !== "all"
            ? query.status
            : undefined,
        priority:
          query.priority && query.priority !== "all"
            ? query.priority
            : undefined,
        category_id:
          query.category_id && query.category_id !== "all"
            ? query.category_id
            : undefined,
        assignment_role: query.assignment_role,
        user_id: query.user_id,
        search: query.search?.trim() || undefined,
        created_by: query.created_by,
      },
    },
  );

  return response.data;
};

export const fetchTicketById = async (
  id: string,
): Promise<TicketResponseDTO> => {
  const response = await api.get<TicketResponseDTO>(
    `/api/v1/ticket/${id}`,
  );

  return response.data;
};

export const fetchTicketAssignments = async (
  ticketId: string,
): Promise<AssignmentResponseDTO[]> => {
  const response = await api.get<AssignmentResponseDTO[]>(
    `/api/v1/ticket/${ticketId}/assignments`,
  );

  return response.data;
};

export const createTicket = async ({
  payload,
  file,
}: CreateTicketInput): Promise<TicketResponseDTO> => {
  const formData = new FormData();

  formData.append("payload", JSON.stringify(payload));

  if (file) {
    formData.append("file", file);
  }

  const response = await api.post<TicketResponseDTO>(
    "/api/v1/ticket/",
    formData,
  );

  return response.data;
};

export const deleteTicket = async (
  id: string,
): Promise<boolean> => {
  const response = await api.delete<boolean>(
    `/api/v1/ticket/${id}`,
  );

  return response.data;
};

export const acknowledgeTicket = async (
  id: string,
): Promise<TicketResponseDTO> => {
  const response = await api.post<TicketResponseDTO>(
    `/api/v1/ticket/${id}/acknowldege`,
  );

  return response.data;
};

export const completeTicket = async (
  id: string,
): Promise<TicketResponseDTO> => {
  const response = await api.post<TicketResponseDTO>(
    `/api/v1/ticket/${id}/complete`,
  );

  return response.data;
};

export const forwardTicket = async ({
  id,
  payload,
}: {
  id: string;
  payload: ReassignmentDTO;
}): Promise<AssignmentResponseDTO> => {
  const response = await api.post<AssignmentResponseDTO>(
    `/api/v1/ticket/${id}/forward`,
    payload,
  );

  return response.data;
};

export const escalateTicket = async ({
  id,
  payload,
}: {
  id: string;
  payload: ReassignmentDTO;
}): Promise<AssignmentResponseDTO> => {
  const response = await api.post<AssignmentResponseDTO>(
    `/api/v1/ticket/${id}/escalate`,
    payload,
  );

  return response.data;
};

// ==================== COMMENT API FUNCTIONS ====================

export const createTicketComment = async (
  ticket_id: string,
  payload: TicketCommentCreateDTO,
): Promise<TicketCommentResponse> => {
  const response = await api.post<TicketCommentResponse>(
    `/api/v1/ticket/${ticket_id}/comment/`,
    payload,
  );

  return response.data;
};

export const fetchTicketComments = async (
  ticket_id: string,
): Promise<TicketCommentResponse[]> => {
  const response = await api.get<TicketCommentResponse[]>(
    `/api/v1/ticket/${ticket_id}/comment/`,
  );

  return response.data;
};

export const fetchTicketCommentById = async (
  ticket_id: string,
  comment_id: string,
): Promise<TicketCommentResponse> => {
  const response = await api.get<TicketCommentResponse>(
    `/api/v1/ticket/${ticket_id}/comment/${comment_id}`,
  );

  return response.data;
};

// ==================== HELPERS ====================

const invalidateTicketQueries = (
  queryClient: QueryClient,
  ticketId: string,
  assignmentId?: string | null,
) => {
  const invalidations = [
    queryClient.invalidateQueries({ queryKey: ["ticket-detail", ticketId] }),
    queryClient.invalidateQueries({ queryKey: ["ticket-assignments", ticketId] }),
    queryClient.invalidateQueries({ queryKey: ["assignments"] }),
    queryClient.invalidateQueries({ queryKey: ["tickets"] }),
    queryClient.invalidateQueries({ queryKey: analyticsKeys.all }),
  ];

  if (assignmentId) {
    invalidations.push(
      queryClient.invalidateQueries({ queryKey: ["assignment", assignmentId] }),
      queryClient.invalidateQueries({
        queryKey: ["claim-eligibility", assignmentId],
      }),
    );
  }

  return Promise.all(invalidations);
};

// ==================== QUERY HOOKS ====================

export const useTicketCommentQuery = (ticket_id: string) => {
  return useQuery({
    queryKey: ["ticket-comments", ticket_id],
    queryFn: () => fetchTicketComments(ticket_id),
    enabled: !!ticket_id,
  });
};

export const useTicketCommentDetailQuery = (
  ticket_id: string,
  comment_id: string,
) => {
  return useQuery({
    queryKey: ["ticket-comment", ticket_id, comment_id],
    queryFn: () => fetchTicketCommentById(ticket_id, comment_id),
    enabled: !!ticket_id && !!comment_id,
  });
};

export const useTicketsQuery = (
  query: TicketQueryDTO,
  enabled = true,
) => {
  return useQuery({
    queryKey: ["tickets", query],
    queryFn: () => fetchTickets(query),
    placeholderData: (previousData) => previousData,
    enabled,
  });
};

export const useTicketDetailQuery = (id: string) => {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: ["ticket-detail", id],
    queryFn: () => fetchTicketById(id),
    enabled: !!id,
    placeholderData: () => {
      const lists = queryClient.getQueriesData<
        PaginatedResponse<TicketResponseDTO>
      >({ queryKey: ["tickets"] });

      for (const [, data] of lists) {
        const match = Array.isArray(data?.items)
          ? data.items.find((t) => t.id === id)
          : undefined;
        if (match) return match;
      }

      return undefined;
    },
  });
};

export const useTicketAssignmentsQuery = (ticketId: string) => {
  return useQuery({
    queryKey: ["ticket-assignments", ticketId],
    queryFn: () => fetchTicketAssignments(ticketId),
    enabled: !!ticketId,
  });
};

// ==================== MUTATION HOOKS ====================

export const useCreateTicketMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateTicketInput) => createTicket(input),

    onSuccess: async () => {
      toast.success("Ticket created");

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["tickets"],
          refetchType: "all",
        }),
        queryClient.invalidateQueries({
          queryKey: analyticsKeys.all,
          refetchType: "all",
        }),
      ]);

      setTimeout(() => {
        queryClient.invalidateQueries({
          queryKey: analyticsKeys.all,
          refetchType: "all",
        });
      }, 1500);
    },

    onError: (err: AxiosError<ApiErrorResponse>) => {
      toast.error(getApiErrorMessage(err, "Failed to create ticket"));
    },
  });
};

export const useDeleteTicketMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteTicket(id),

    onSuccess: async (_, id) => {
      toast.success("Ticket deleted");

      queryClient.removeQueries({ queryKey: ["ticket-detail", id] });
      queryClient.removeQueries({ queryKey: ["ticket-comments", id] });
      queryClient.removeQueries({ queryKey: ["ticket-assignments", id] });

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["tickets"],
          refetchType: "all",
        }),
        queryClient.invalidateQueries({
          queryKey: analyticsKeys.all,
          refetchType: "all",
        }),
      ]);
    },

    onError: (err: AxiosError<ApiErrorResponse>) => {
      toast.error(getApiErrorMessage(err, "Failed to delete ticket"));
    },
  });
};

export const useAcknowledgeTicketMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => acknowledgeTicket(id),

    onSuccess: (updatedTicket, id) => {
      toast.success("Ticket acknowledged");

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["ticket", id],
        }),
        queryClient.invalidateQueries({
          queryKey: ["tickets"],
          refetchType: "all",
        }),
        queryClient.invalidateQueries({
          queryKey: analyticsKeys.all,
          refetchType: "all",
        }),
        queryClient.invalidateQueries({
          queryKey: ["analytics", "performance"],
        })
      ]);
    },

    onError: (err: AxiosError<ApiErrorResponse>) => {
      toast.error(getApiErrorMessage(err, "Failed to acknowledge ticket"));
    },
  });
};

export const useCompleteTicketMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => completeTicket(id),

    onSuccess: (updatedTicket, id) => {
      toast.success("Ticket completed");

      return invalidateTicketQueries(
        queryClient,
        id,
        updatedTicket.current_assignment_id,
      );
    },

    onError: (err: AxiosError<ApiErrorResponse>) => {
      toast.error(getApiErrorMessage(err, "Failed to complete ticket"));
    },
  });
};

export const useForwardTicketMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: ReassignmentDTO;
    }) => forwardTicket({ id, payload }),

    onSuccess: (_, { id }) => {
      toast.success("Ticket forwarded");

      const previousAssignmentId = queryClient.getQueryData<TicketResponseDTO>([
        "ticket-detail",
        id,
      ])?.current_assignment_id;

      return invalidateTicketQueries(queryClient, id, previousAssignmentId);
    },

    onError: (err: AxiosError<ApiErrorResponse>) => {
      toast.error(getApiErrorMessage(err, "Failed to forward ticket"));
    },
  });
};

export const useEscalateTicketMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: ReassignmentDTO;
    }) => escalateTicket({ id, payload }),

    onSuccess: (_, { id }) => {
      toast.success("Ticket escalated");

      const previousAssignmentId = queryClient.getQueryData<TicketResponseDTO>([
        "ticket-detail",
        id,
      ])?.current_assignment_id;

      return invalidateTicketQueries(queryClient, id, previousAssignmentId);
    },

    onError: (err: AxiosError<ApiErrorResponse>) => {
      toast.error(getApiErrorMessage(err, "Failed to escalate ticket"));
    },
  });
};

// ==================== COMMENT MUTATION HOOKS ====================

export const useCreateTicketCommentMutation = (ticket_id: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: TicketCommentCreateDTO) =>
      createTicketComment(ticket_id, payload),

    onSuccess: async () => {
      toast.success("Comment added");

      await queryClient.invalidateQueries({
        queryKey: ["ticket-comments", ticket_id],
      });
    },

    onError: (err: AxiosError<ApiErrorResponse>) => {
      toast.error(getApiErrorMessage(err, "Failed to add comment"));
    },
  });
};
