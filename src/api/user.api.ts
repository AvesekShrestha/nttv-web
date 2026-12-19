import { useMemo } from "react";
import {
  useQuery,
  useQueries,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import type { AxiosError } from "axios";

import { api } from "@/lib/axios";
import { useAuthStore } from "@/store/auth.store";

import type { ApiErrorResponse } from "@/types/error.response.type";
import type {
  UserResponseDTO,
  CreateStaffDTO,
  UpdateUserDTO,
  UserQueryDTO,
  ChangeAvailabilityDTO,
} from "@/types/user.type";
import type { PaginatedResponse } from "@/types/pagination.type";
import type { AuthUser } from "@/types/auth.type";

export const fetchUsers = async (
  query: UserQueryDTO,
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
    },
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
  const activeQuery = useUsersQuery({
    page: 1,
    limit: 1,
    is_active: true,
  });
  const agentsQuery = useUsersQuery({
    page: 1,
    limit: 1,
    role: "AGENT",
  });
  const adminsQuery = useUsersQuery({
    page: 1,
    limit: 1,
    role: "ADMIN",
  });

  return {
    totalUsers: totalQuery.data?.total ?? 0,
    activeUsers: activeQuery.data?.total ?? 0,
    agentsCount: agentsQuery.data?.total ?? 0,
    adminsCount: adminsQuery.data?.total ?? 0,
  };
};

export const fetchUserById = async (
  id: string,
): Promise<UserResponseDTO> => {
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

export const useUsersByIdsQuery = (userIds: string[]) => {
  const uniqueIds = useMemo(
    () => Array.from(new Set(userIds.filter(Boolean))),
    [userIds],
  );

  const queries = useQueries({
    queries: uniqueIds.map((id) => ({
      queryKey: ["users", "detail", id],
      queryFn: () => fetchUserById(id),
      enabled: !!id,
      staleTime: 5 * 60 * 1000,
    })),
  });

  const isLoading = queries.some((query) => query.isLoading);

  const userNameMap = useMemo(() => {
    const map = new Map<string, string>();

    queries.forEach((query, index) => {
      const id = uniqueIds[index];

      if (query.data?.username) {
        map.set(id, query.data.username);
      }
    });

    return map;
  }, [queries, uniqueIds]);

  return {
    userNameMap,
    isLoading,
  };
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
    mutationFn: async (
      payload: CreateStaffDTO,
    ): Promise<UserResponseDTO> => {
      const response = await api.post<UserResponseDTO>(
        "/api/v1/user/",
        payload,
      );

      return response.data;
    },

    onSuccess: () => {
      toast.success("Staff member created");

      queryClient.invalidateQueries({
        queryKey: ["users", "list"],
      });
    },

    onError: (err: AxiosError<ApiErrorResponse>) => {
      toast.error(
        err.response?.data?.message ?? "Failed to create staff member",
      );
    },
  });
};

export const updateUser = async (
  userId: string,
  payload: UpdateUserDTO,
): Promise<Partial<UserResponseDTO>> => {
  const response = await api.patch<Partial<UserResponseDTO>>(
    `/api/v1/user/${encodeURIComponent(userId)}`,
    payload,
  );

  return response.data;
};

export const useUpdateUserMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      userId,
      payload,
    }: {
      userId: string;
      payload: UpdateUserDTO;
    }) => updateUser(userId, payload),

    onSuccess: async (updatedUser, variables) => {
      const currentUser = useAuthStore.getState().user;
      const isSelf = currentUser?.id === variables.userId;

      if (isSelf) {
        const nextUser: Partial<Pick<AuthUser, "username" | "email">> = {};
        const nextUsername =
          updatedUser?.username ?? variables.payload.username;
        const nextEmail = updatedUser?.email ?? variables.payload.email;

        if (nextUsername !== undefined) {
          nextUser.username = nextUsername;
        }
        if (nextEmail !== undefined) {
          nextUser.email = nextEmail;
        }

        if (Object.keys(nextUser).length > 0) {
          useAuthStore.getState().updateUser(nextUser);
        }
      }

      const invalidations = [
        queryClient.invalidateQueries({
          queryKey: ["users", "detail", variables.userId],
        }),
        queryClient.invalidateQueries({
          queryKey: ["users", "list"],
        }),
      ];

      if (isSelf) {
        invalidations.push(
          queryClient.invalidateQueries({
            queryKey: ["users", "me"],
          }),
        );
      }

      await Promise.all(invalidations);

      toast.success("Profile updated");
    },

    onError: (err: AxiosError<ApiErrorResponse>) => {
      toast.error(
        err.response?.data?.message ?? "Failed to update profile",
      );
    },
  });
};

export const changeAvailability = async (
  userId: string,
  payload: ChangeAvailabilityDTO,
): Promise<UserResponseDTO> => {
  const response = await api.patch<UserResponseDTO>(
    `/api/v1/user/${userId}/change-availability`,
    payload,
  );

  return response.data;
};

export const useChangeAvailabilityMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      userId,
      payload,
    }: {
      userId: string;
      payload: ChangeAvailabilityDTO;
    }) => changeAvailability(userId, payload),

    onSuccess: (_, variables) => {
      toast.success("Availability updated successfully");

      queryClient.invalidateQueries({
        queryKey: ["users", "me"],
      });

      queryClient.invalidateQueries({
        queryKey: ["users", "detail", variables.userId],
      });

      queryClient.invalidateQueries({
        queryKey: ["users", "list"],
      });
    },

    onError: (err: AxiosError<ApiErrorResponse>) => {
      toast.error(
        err.response?.data?.message ?? "Failed to update availability",
      );
    },
  });
};
