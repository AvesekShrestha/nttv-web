import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/axios";
import { getApiErrorMessage } from "@/lib/utils";
import type {
  UserResponseDTO,
  CreateStaffDTO,
  UserQueryDTO,
} from "@/types/user.type";
import type { PaginatedResponse } from "@/types/pagination.type";
import type { AuthUser } from "@/types/auth.type";

export const fetchUsers = async (
  query: UserQueryDTO
): Promise<PaginatedResponse<UserResponseDTO>> => {
  const response = await api.get<PaginatedResponse<UserResponseDTO>>(
    "/api/v1/user/",
    {
      params: {
        page: query.page,
        limit: query.limit,
        role: query.role || undefined,
        level: query.level || undefined,
        is_active: query.is_active,
        search: query.search?.trim() || undefined,
      },
    }
  );

  return response.data;
};

export const useUsersQuery = (query: UserQueryDTO) => {
  return useQuery({
    queryKey: ["users", "list", query],
    queryFn: () => fetchUsers(query),
    placeholderData: (previousData) => previousData,
  });
};

export const useUserStatsQuery = () => {
  const totalQuery = useUsersQuery({ page: 1, limit: 1 });
  const activeQuery = useUsersQuery({ page: 1, limit: 1, is_active: true });
  const agentsQuery = useUsersQuery({ page: 1, limit: 1, role: "AGENT" });
  const adminsQuery = useUsersQuery({ page: 1, limit: 1, role: "ADMIN" });

  return {
    totalUsers: totalQuery.data?.total ?? 0,
    activeUsers: activeQuery.data?.total ?? 0,
    agentsCount: agentsQuery.data?.total ?? 0,
    adminsCount: adminsQuery.data?.total ?? 0,
  };
};

export const fetchUserById = async (id: string): Promise<UserResponseDTO> => {
  const response = await api.get<UserResponseDTO>(`/api/v1/user/${id}`);
  return response.data;
};

export const useUserDetailQuery = (id: string) => {
  return useQuery({
    queryKey: ["users", "detail", id],
    queryFn: () => fetchUserById(id),
    enabled: !!id,
  });
};

export const fetchCurrentUser = async (): Promise<AuthUser> => {
  const response = await api.get<AuthUser>("/api/v1/user/me");
  return response.data;
};

export const useCurrentUserQuery = () => {
  return useQuery({
    queryKey: ["users", "me"],
    queryFn: fetchCurrentUser,
  });
};

export const useCreateStaffMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateStaffDTO): Promise<UserResponseDTO> => {
      const response = await api.post<UserResponseDTO>("/api/v1/user/", payload);
      return response.data;
    },
    onSuccess: () => {
      toast.success("Staff member created");
      queryClient.invalidateQueries({
        queryKey: ["users", "list"],
      });
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Failed to create staff member"));
    },
  });
};
