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
  CategoryResponseDTO,
  CategoryCreateDTO,
  CategoryUpdateDTO,
  CategoryQueryDTO,
  CategorySummary,
} from "@/types/category.type";
import type { PaginatedResponse } from "@/types/pagination.type";

// ==================== API FUNCTIONS ====================

export const fetchCategories = async (
  query: CategoryQueryDTO,
): Promise<PaginatedResponse<CategoryResponseDTO>> => {
  const response = await api.get<PaginatedResponse<CategoryResponseDTO>>(
    "/api/v1/category/",
    {
      params: {
        page: query.page,
        limit: query.limit,
        search: query.search?.trim() || undefined,
      },
    },
  );

  return response.data;
};

export const fetchCategoryById = async (
  id: string,
): Promise<CategoryResponseDTO> => {
  const response = await api.get<CategoryResponseDTO>(
    `/api/v1/category/${id}`,
  );

  return response.data;
};

// ==================== QUERY HOOKS ====================

export const useCategoriesQuery = (query: CategoryQueryDTO) => {
  return useQuery({
    queryKey: ["categories", query],
    queryFn: () => fetchCategories(query),
    placeholderData: (previousData) => previousData,
  });
};

export const useCategoryDetailQuery = (id: string) => {
  return useQuery({
    queryKey: ["category", id],
    queryFn: () => fetchCategoryById(id),
    enabled: !!id,
  });
};

// ==================== MUTATION HOOKS ====================

export const useCreateCategoryMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (
      payload: CategoryCreateDTO,
    ): Promise<CategoryResponseDTO> => {
      const response = await api.post<CategoryResponseDTO>(
        "/api/v1/category/",
        payload,
      );

      return response.data;
    },

    onSuccess: () => {
      toast.success("Category created");

      queryClient.invalidateQueries({
        queryKey: ["categories"],
      });

      queryClient.invalidateQueries({
        queryKey: ["category", "summary"],
      });

    },

    onError: (err: AxiosError<ApiErrorResponse>) => {
      toast.error(
        err.response?.data?.message ?? "Failed to create category",
      );
    },
  });
};

export const useUpdateCategoryMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: CategoryUpdateDTO;
    }): Promise<CategoryResponseDTO> => {
      const response = await api.patch<CategoryResponseDTO>(
        `/api/v1/category/${id}`,
        payload,
      );

      return response.data;
    },

    onSuccess: (updatedCategory, variables) => {
      toast.success("Category updated");

      queryClient.setQueryData(["category", variables.id], updatedCategory);
      queryClient.invalidateQueries({
        queryKey: ["categories"],
      });
    },

    onError: (err: AxiosError<ApiErrorResponse>) => {
      toast.error(
        err.response?.data?.message ?? "Failed to update category",
      );
    },
  });
};

export const useDeleteCategoryMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string): Promise<boolean> => {
      const response = await api.delete<boolean>(
        `/api/v1/category/${id}`,
      );

      return response.data;
    },

    onSuccess: (_, id) => {
      toast.success("Category deleted");

      queryClient.removeQueries({
        queryKey: ["category", id],
      });
      queryClient.invalidateQueries({
        queryKey: ["categories"],
      });

      queryClient.invalidateQueries({
        queryKey: ["category", "summary"],
      });

    },

    onError: (err: AxiosError<ApiErrorResponse>) => {
      toast.error(
        err.response?.data?.message ?? "Failed to delete category",
      );
    },
  });
};

export const fetchCategorySummary = async (): Promise<CategorySummary> => {
  const response = await api.get<CategorySummary>(`/api/v1/category/summary`);
  return response.data;
};

export const useCategorySummary = () => {
  return useQuery({
    queryKey: ["category", "summary"],
    queryFn: () => fetchCategorySummary(),
  });
};

