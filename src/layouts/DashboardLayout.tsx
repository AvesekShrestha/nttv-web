import { Outlet } from "react-router-dom";
import {
  SidebarInset,
  SidebarProvider,
} from "../components/ui/sidebar";
import { ApplicationSidebar } from "../components/custom/ApplicationSidebar";
import { Toaster } from "@/components/ui/sonner";

export function DashboardLayout() {
  return (
    <SidebarProvider className="min-h-dvh w-full flex-col overflow-x-hidden md:h-dvh md:flex-row md:overflow-hidden">
      <ApplicationSidebar />

      <SidebarInset className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <main className="min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden bg-muted/30">
          <Toaster position="top-right" />
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}

export default DashboardLayout;
