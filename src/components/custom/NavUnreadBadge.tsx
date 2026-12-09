import { useUnreadCount } from "@/hooks/useUnreadCount";

/**
 * Place inside the sidebar's Notifications link, after the label:
 *
 *   <Link to="/dashboard/notifications" className="flex items-center gap-3 ...">
 *     <Bell className="size-4" />
 *     <span>Notifications</span>
 *     <NavUnreadBadge />
 *   </Link>
 *
 * ml-auto pushes it to the right edge of the row. Renders nothing at zero.
 */
export default function NavUnreadBadge() {
  const { data: count } = useUnreadCount();

  if (!count) return null;

  return (
    <span className="ml-auto inline-flex min-w-5 items-center justify-center rounded-full bg-indigo-600 px-1.5 py-0.5 text-[11px] font-semibold leading-none tabular-nums text-white dark:bg-indigo-500">
      <span aria-hidden="true">{count > 99 ? "99+" : count}</span>
      <span className="sr-only">{count} unread</span>
    </span>
  );
}
