import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import type { AxiosError } from "axios";

import { api } from "@/lib/axios";

import type { ApiErrorResponse } from "@/types/error.response.type";
import type {
  TeamResponseDTO,
  TeamDetailResponseDTO,
  TeamCreateDTO,
  TeamUpdateDTO,
  TeamQueryDTO,
  BulkTeamRequestDTO,
  TeamSummary,
} from "@/types/team.type";

import type { PaginatedResponse } from "@/types/pagination.type";

// ==================== API FUNCTIONS ====================

export const fetchTeams = async (
  query: TeamQueryDTO,
): Promise<PaginatedResponse<TeamDetailResponseDTO>> => {
  const response = await api.get<
    PaginatedResponse<TeamDetailResponseDTO>
  >("/api/v1/team/", {
    params: {
      page: query.page,
      limit: query.limit,
      category_id: query.category_id || undefined,
      level: query.level || undefined,
      is_active: query.is_active,
      search: query.search?.trim() || undefined,
      sort_by: query.sort_by,
      sort_order: query.sort_order,
    },
  });

  return response.data;
};

export const fetchTeamById = async (
  id: string,
): Promise<TeamDetailResponseDTO> => {
  const response = await api.get<TeamDetailResponseDTO>(
    `/api/v1/team/${id}`,
  );

  return response.data;
};

export const fetchTeamsBulk = async (
  payload: BulkTeamRequestDTO,
): Promise<TeamDetailResponseDTO[]> => {
  const response = await api.post<TeamDetailResponseDTO[]>(
    "/api/v1/team/bulk",
    payload,
  );

  return response.data;
};

// ==================== QUERY HOOKS ====================

export const useTeamsQuery = (query: TeamQueryDTO) => {
  return useQuery({
    queryKey: ["teams", "list", query],
    queryFn: () => fetchTeams(query),
    placeholderData: (previousData) => previousData,
  });
};

export const useTeamDetailQuery = (id: string) => {
  return useQuery({
    queryKey: ["teams", "detail", id],
    queryFn: () => fetchTeamById(id),
    enabled: !!id,
  });
};

export const useTeamsBulkQuery = (teamIds: string[]) => {
  return useQuery({
    queryKey: ["teams", "bulk", teamIds],
    queryFn: () => fetchTeamsBulk({ team_ids: teamIds }),
    enabled: teamIds.length > 0,
  });
};

// ==================== MUTATION HOOKS ====================

export const useCreateTeamMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (
      payload: TeamCreateDTO,
    ): Promise<TeamResponseDTO> => {
      const response = await api.post<TeamResponseDTO>(
        "/api/v1/team/",
        payload,
      );

      return response.data;
    },

    onSuccess: () => {
      toast.success("Team created");

      queryClient.invalidateQueries({
        queryKey: ["teams", "list"],
      });

      queryClient.invalidateQueries({
        queryKey: ["teams", "summary"],
      });
    },

    onError: (err: AxiosError<ApiErrorResponse>) => {
      toast.error(
        err.response?.data?.message ?? "Failed to create team",
      );
    },
  });
};

export const useUpdateTeamMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: TeamUpdateDTO;
    }): Promise<TeamDetailResponseDTO> => {
      const response = await api.patch<TeamDetailResponseDTO>(
        `/api/v1/team/${id}`,
        payload,
      );

      return response.data;
    },

    onSuccess: (_, variables) => {
      toast.success("Team updated");

      queryClient.invalidateQueries({
        queryKey: ["teams", "list"],
      });

      queryClient.invalidateQueries({
        queryKey: ["teams", "detail", variables.id],
      });
    },

    onError: (err: AxiosError<ApiErrorResponse>) => {
      toast.error(
        err.response?.data?.message ?? "Failed to update team",
      );
    },
  });
};

export const useDeleteTeamMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string): Promise<boolean> => {
      const response = await api.delete<boolean>(
        `/api/v1/team/${id}`,
      );

      return response.data;
    },

    onSuccess: (_, id) => {
      toast.success("Team deleted");

      queryClient.invalidateQueries({
        queryKey: ["teams", "list"],
      });

      queryClient.invalidateQueries({
        queryKey: ["teams", "summary"],
      });

      queryClient.removeQueries({
        queryKey: ["teams", "detail", id],
      });
    },

    onError: (err: AxiosError<ApiErrorResponse>) => {
      toast.error(
        err.response?.data?.message ?? "Failed to delete team",
      );
    },
  });
};

export const useAddTeamMemberMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      teamId,
      memberId,
    }: {
      teamId: string;
      memberId: string;
    }): Promise<TeamDetailResponseDTO> => {
      const response = await api.post<TeamDetailResponseDTO>(
        `/api/v1/team/${teamId}/member/${memberId}`,
      );

      return response.data;
    },

    onSuccess: (_, variables) => {
      toast.success("Member added to team");

      queryClient.invalidateQueries({
        queryKey: ["teams", "list"],
      });

      queryClient.invalidateQueries({
        queryKey: ["teams", "detail", variables.teamId],
      });
    },

    onError: (err: AxiosError<ApiErrorResponse>) => {
      toast.error(
        err.response?.data?.message ?? "Failed to add member",
      );
    },
  });
};

export const useRemoveTeamMemberMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      teamId,
      memberId,
    }: {
      teamId: string;
      memberId: string;
    }): Promise<TeamDetailResponseDTO> => {
      const response = await api.delete<TeamDetailResponseDTO>(
        `/api/v1/team/${teamId}/member/${memberId}`,
      );

      return response.data;
    },

    onSuccess: (_, variables) => {
      toast.success("Member removed from team");

      queryClient.invalidateQueries({
        queryKey: ["teams", "list"],
      });

      queryClient.invalidateQueries({
        queryKey: ["teams", "detail", variables.teamId],
      });
    },

    onError: (err: AxiosError<ApiErrorResponse>) => {
      toast.error(
        err.response?.data?.message ?? "Failed to remove member",
      );
    },
  });
};

export const fetchTeamSummary = async (): Promise<TeamSummary> => {
  const response = await api.get<TeamSummary>(`/api/v1/team/summary`);
  return response.data;
};

export const useTeamSummary = () => {
  return useQuery({
    queryKey: ["teams", "summary"],
    queryFn: () => fetchTeamSummary(),
  });
};

