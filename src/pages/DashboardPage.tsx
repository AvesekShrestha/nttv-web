import { useAuthStore } from "@/store/auth.store";
import AdminDashboard from "@/pages/AdminDashboard";
import { AgentDashboard } from "./AgentDashboard";
import type { ComponentType } from "react";
import CustomerDashboard from "./CustomerDashboard";

const dashboardRegistry: Record<string, ComponentType> = {
  admin: AdminDashboard,
  agent: AgentDashboard,
  customer: CustomerDashboard
};

export function DashboardRouter() {
  const user = useAuthStore((state) => state.user);

  const userRole = (user?.role?.toLowerCase() || "customer") as string;

  const SelectedDashboard = dashboardRegistry[userRole] || CustomerDashboard;

  return <SelectedDashboard />;
}
