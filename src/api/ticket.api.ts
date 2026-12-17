import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/axios";
import type { TicketResponseDTO, TicketQueryDTO, TicketCreateDTO, TicketCommentResponse } from "@/types/ticket.type";
import type { ReassignmentDTO, AssignmentResponseDTO } from "@/types/assignment.type";
import { getApiErrorMessage } from "@/lib/utils";
import { analyticsKeys } from "@/api/analytics.api";
import type { PaginatedResponse } from "@/types/pagination.type";

export interface CreateTicketInput {
  payload: TicketCreateDTO;
  file?: File | null;
}

export const fetchTickets = async (
  query: TicketQueryDTO
): Promise<PaginatedResponse<TicketResponseDTO>> => {
  const response = await api.get<PaginatedResponse<TicketResponseDTO>>(
    "/api/v1/ticket/",
    {
      params: {
        page: query.page,
        limit: query.limit,
        status: query.status && query.status !== "all" ? query.status : undefined,
        priority:
          query.priority && query.priority !== "all" ? query.priority : undefined,
        category_id:
          query.category_id && query.category_id !== "all"
            ? query.category_id
            : undefined,
        assignment_role: query.assignment_role,
        user_id: query.user_id,
        search: query.search?.trim() || undefined,
        created_by: query.created_by,
      },
    }
  );

  return response.data;
};

export const fetchTicketById = async (
  id: string
): Promise<TicketResponseDTO> => {
  const response = await api.get<TicketResponseDTO>(`/api/v1/ticket/${id}`);
  return response.data;
};

export const fetchTicketAssignments = async (
  ticketId: string
): Promise<AssignmentResponseDTO[]> => {
  const response = await api.get<AssignmentResponseDTO[]>(
    `/api/v1/ticket/${ticketId}/assignments`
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
    formData
  );
  return response.data;
};

export const deleteTicket = async (id: string): Promise<boolean> => {
  const response = await api.delete<boolean>(`/api/v1/ticket/${id}`);
  return response.data;
};

export const acknowledgeTicket = async (
  id: string
): Promise<TicketResponseDTO> => {
  const response = await api.post<TicketResponseDTO>(
    `/api/v1/ticket/${id}/acknowldege`
  );
  return response.data;
};

export const completeTicket = async (
  id: string
): Promise<TicketResponseDTO> => {
  const response = await api.post<TicketResponseDTO>(
    `/api/v1/ticket/${id}/complete`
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
    payload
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
    payload
  );
  return response.data;
};

export const fetchTicketComments = async (ticket_id: string): Promise<TicketCommentResponse[]> => {
  const response = await api.get<TicketCommentResponse[]>(`/api/v1/ticket/${ticket_id}/comment/`);
  return response.data;
};

// export const createTicketComment = async (ticket_id: string, payload: TicketCommentCreateDTO): Promise<TicketCommentResponse> => {
//   const response = await api.post<TicketCommentResponse>(`/api/v1/ticket/${ticket_id}/comment/`);
//   return response.data;
// };


export const useTicketCommentQuery = (ticket_id: string) => {
  return useQuery({
    queryKey: ['ticket-comment'],
    queryFn: () => fetchTicketComments(ticket_id)
  })
}

export const useTicketsQuery = (query: TicketQueryDTO, enabled = true) => {
  return useQuery({
    queryKey: ["tickets", query],
    queryFn: () => fetchTickets(query),
    placeholderData: (previousData) => previousData,
    enabled,
  });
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
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Failed to create ticket"));
    },
  });
};

export const useDeleteTicketMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteTicket(id),
    onSuccess: async () => {
      toast.success("Ticket deleted");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["tickets"], refetchType: "all" }),
        queryClient.invalidateQueries({ queryKey: analyticsKeys.all, refetchType: "all" }),
      ]);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Failed to delete ticket"));
    },
  });
};

export const useAcknowledgeTicketMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => acknowledgeTicket(id),
    onSuccess: async (_, id) => {
      toast.success("Ticket acknowledged");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["ticket", id] }),
        queryClient.invalidateQueries({ queryKey: ["tickets"], refetchType: "all" }),
        queryClient.invalidateQueries({ queryKey: analyticsKeys.all, refetchType: "all" }),
      ]);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Failed to acknowledge ticket"));
    },
  });
};

export const useCompleteTicketMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => completeTicket(id),
    onSuccess: async (_, id) => {
      toast.success("Ticket completed");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["ticket", id] }),
        queryClient.invalidateQueries({ queryKey: ["tickets"], refetchType: "all" }),
        queryClient.invalidateQueries({ queryKey: analyticsKeys.all, refetchType: "all" }),
      ]);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Failed to complete ticket"));
    },
  });
};

export const useForwardTicketMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ReassignmentDTO }) =>
      forwardTicket({ id, payload }),
    onSuccess: async (_, { id }) => {
      toast.success("Ticket forwarded");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["ticket", id] }),
        queryClient.invalidateQueries({ queryKey: ["ticket-assignments", id] }),
        queryClient.invalidateQueries({ queryKey: ["tickets"], refetchType: "all" }),
        queryClient.invalidateQueries({ queryKey: analyticsKeys.all, refetchType: "all" }),
      ]);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Failed to forward ticket"));
    },
  });
};

export const useEscalateTicketMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ReassignmentDTO }) =>
      escalateTicket({ id, payload }),
    onSuccess: async (_, { id }) => {
      toast.success("Ticket escalated");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["ticket", id] }),
        queryClient.invalidateQueries({ queryKey: ["ticket-assignments", id] }),
        queryClient.invalidateQueries({ queryKey: ["tickets"], refetchType: "all" }),
        queryClient.invalidateQueries({ queryKey: analyticsKeys.all, refetchType: "all" }),
      ]);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Failed to escalate ticket"));
    },
  });
};
