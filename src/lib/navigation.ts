import {
  LayoutDashboard,
  Ticket,
  Users,
  Settings,
  Tags,
  UsersRound,
  PlusCircle,
  Forward,
  AlertTriangle,
  Bell,
  Tickets,
  Store,
} from "lucide-react";

import type { UserRole } from "../types/auth.type";
import type { NavigationGroup } from "../types/navigation.type";

/** Route used for the notifications inbox (gets the unread badge). */
export const NOTIFICATIONS_URL = "/dashboard/notifications";

const preferences: NavigationGroup = {
  label: "Preferences",
  items: [{ title: "Settings", url: "/dashboard/settings", icon: Settings }],
};

export const navigationConfig: Record<UserRole, NavigationGroup[]> = {
  ADMIN: [
    {
      label: "Workspace",
      items: [
        { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
        { title: "Tickets", url: "/dashboard/tickets", icon: Ticket },
        { title: "New Ticket", url: "/dashboard/tickets/new", icon: PlusCircle },
        { title: "Notifications", url: NOTIFICATIONS_URL, icon: Bell },
      ],
    },
    {
      label: "Management",
      items: [
        { title: "Users", url: "/dashboard/users", icon: Users },
        { title: "Teams", url: "/dashboard/teams", icon: UsersRound },
        { title: "Categories", url: "/dashboard/categories", icon: Tags },
      ],
    },
    preferences,
  ],

  SUPERVISOR: [
    {
      label: "Workspace",
      items: [
        { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
        { title: "Tickets", url: "/dashboard/tickets", icon: Ticket },
        { title: "Forwarded", url: "/dashboard/tickets?status=FORWARDED", icon: Forward },
        { title: "Escalated", url: "/dashboard/tickets?status=ESCALATED", icon: AlertTriangle },
        { title: "Notifications", url: NOTIFICATIONS_URL, icon: Bell },
      ],
    },
    {
      label: "Management",
      items: [{ title: "Teams", url: "/dashboard/teams", icon: UsersRound }],
    },
    preferences,
  ],

  AGENT: [
    {
      label: "Workspace",
      items: [
        { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
        { title: "My Tickets", url: "/dashboard/tickets", icon: Tickets },
        { title: "Ticket Center", url: "/dashboard/tickets/center", icon: Store },
        { title: "New Ticket", url: "/dashboard/tickets/new", icon: Ticket },
        { title: "Notifications", url: NOTIFICATIONS_URL, icon: Bell },
      ],
    },
    preferences,
  ],

  STAFF: [
    {
      label: "Workspace",
      items: [
        { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
        { title: "Create Ticket", url: "/dashboard/tickets/new", icon: PlusCircle },
        { title: "My Tickets", url: "/dashboard/tickets", icon: Ticket },
        { title: "Notifications", url: NOTIFICATIONS_URL, icon: Bell },
      ],
    },
    preferences,
  ],

  CUSTOMER: [
    {
      label: "Workspace",
      items: [
        { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
        { title: "Create Ticket", url: "/dashboard/tickets/new", icon: PlusCircle },
        { title: "My Tickets", url: "/dashboard/tickets", icon: Ticket },
        { title: "Notifications", url: NOTIFICATIONS_URL, icon: Bell },
      ],
    },
    preferences,
  ],
};
