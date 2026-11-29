import { useAuthStore } from "@/store/auth.store";
import { AdminDashboard } from "@/pages/AdminDashboard";
import { AgentDashboard } from "./AgentDashboard";
import { StaffDashboard } from "./StaffDashboard";
import type { ComponentType } from "react";
import { normalizeRole } from "@/lib/roles";
import type { UserRole } from "@/types/auth.type";

const dashboardRegistry: Record<UserRole, ComponentType> = {
  ADMIN: AdminDashboard,
  SUPERVISOR: AdminDashboard,
  AGENT: AgentDashboard,
  STAFF: StaffDashboard,
  CUSTOMER: StaffDashboard,
};

export function DashboardRouter() {
  const user = useAuthStore((state) => state.user);
  const SelectedDashboard = dashboardRegistry[normalizeRole(user?.role)];
  return <SelectedDashboard />;
}
