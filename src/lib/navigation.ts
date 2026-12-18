import {
  LayoutDashboard,
  Tickets,
  PlusCircle,
  Activity,
  ChartColumn,
  Inbox,
  Bell,
  Forward,
  AlertTriangle,
  Users,
  Building2,
  Tags,
} from "lucide-react";

import type { UserRole } from "../types/auth.type";
import type { NavigationGroup, NavigationItem } from "../types/navigation.type";

const userNavigation: NavigationGroup[] = [
  {
    label: "Workspace",
    items: [
      { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
      { title: "Create Ticket", url: "/dashboard/tickets/new", icon: PlusCircle },
      { title: "My Tickets", url: "/dashboard/tickets", icon: Tickets },
      { title: "Notifications", url: "/dashboard/notifications", icon: Bell },
    ],
  },
];

export const navigationConfig: Record<UserRole, NavigationGroup[]> = {
  admin: [
    {
      label: "Workspace",
      items: [
        { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
        { title: "Tickets", url: "/dashboard/tickets", icon: Tickets },
        { title: "Activities", url: "/dashboard/activities", icon: Activity },
        { title: "Report", url: "/dashboard/report", icon: ChartColumn },
        { title: "Notifications", url: "/dashboard/notifications", icon: Bell },
      ],
    },
    {
      label: "Management",
      items: [
        { title: "Users", url: "/dashboard/users", icon: Users },
        { title: "Teams", url: "/dashboard/teams", icon: Building2 },
        { title: "Categories", url: "/dashboard/categories", icon: Tags },
      ],
    },
  ],

  supervisor: [
    {
      label: "Workspace",
      items: [
        { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
        { title: "Tickets", url: "/dashboard/tickets", icon: Tickets },
        { title: "Forwarded", url: "/dashboard/forwarded", icon: Forward },
        { title: "Escalated", url: "/dashboard/escalated", icon: AlertTriangle },
        { title: "Notifications", url: "/dashboard/notifications", icon: Bell },
      ],
    },
    {
      label: "Management",
      items: [
        { title: "Teams", url: "/dashboard/teams", icon: Building2 },
      ],
    },
  ],

  agent: [
    {
      label: "Workspace",
      items: [
        { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
        { title: "My Tickets", url: "/dashboard/tickets", icon: Tickets },
        { title: "Create Ticket", url: "/dashboard/tickets/new", icon: PlusCircle },
        { title: "Tickets Center", url: "/dashboard/tickets/center", icon: Inbox },
        { title: "Notifications", url: "/dashboard/notifications", icon: Bell },
      ],
    },
  ],

  staff: userNavigation,
  customer: userNavigation,
};

export const isNotificationNavItem = (item: NavigationItem): boolean => {
  const normalizedUrl = item.url.toLowerCase();
  const normalizedTitle = item.title.toLowerCase();

  return (
    normalizedUrl.includes("notification") ||
    normalizedTitle.includes("notification")
  );
};

const normalizePath = (path: string): string =>
  path.length > 1 ? path.replace(/\/+$/, "") || "/" : path;

// Highlight only the most specific matching nav URL so child routes
// (e.g. /dashboard/tickets/new) don't also highlight their parent
// (/dashboard/tickets), while unmapped detail routes (/dashboard/tickets/:id)
// keep their parent active.
export const getActiveNavUrl = (
  currentPath: string,
  groups: NavigationGroup[],
): string | null => {
  const normalizedCurrent = normalizePath(currentPath);
  let bestMatch: string | null = null;
  let bestMatchLength = -1;

  for (const group of groups) {
    for (const item of group.items) {
      const normalizedItem = normalizePath(item.url);

      const isExact = normalizedCurrent === normalizedItem;
      const isNested =
        normalizedItem !== "/" &&
        normalizedItem !== "/dashboard" &&
        normalizedCurrent.startsWith(`${normalizedItem}/`);

      if ((isExact || isNested) && normalizedItem.length > bestMatchLength) {
        bestMatch = item.url;
        bestMatchLength = normalizedItem.length;
      }
    }
  }

  return bestMatch;
};
