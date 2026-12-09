import { useQuery } from "@tanstack/react-query";

import { fetchUnreadCount } from "@/api/notification.api";
import { useAuthStore } from "@/store/auth.store";

/**
 * Single source of truth for the unread count.
 * The sidebar badge and the Notifications page both call this, so they share
 * one cache entry (and one request), and stay in sync with the page's
 * optimistic updates. The key sits under ["notifications", userId], so the
 * page's invalidateQueries({ queryKey: baseKey }) refreshes it too.
 */
export function useUnreadCount() {
  const userId = useAuthStore((state) => state.user?.id);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ["notifications", userId, "unread-count"],
    queryFn: fetchUnreadCount,
    enabled: isAuthenticated && !!userId,
    retry: false,
    staleTime: 15_000,
    refetchInterval: 30_000,
  });
}
