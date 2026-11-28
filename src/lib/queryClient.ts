import { QueryClient } from "@tanstack/react-query";
import { getErrorStatus } from "./errors";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      refetchOnWindowFocus: true,
      retry: (failureCount, error) => {
        const status = getErrorStatus(error);
        // Don't retry client errors (validation, auth, not found...)
        if (status && status >= 400 && status < 500) return false;
        return failureCount < 2;
      },
    },
  },
});
