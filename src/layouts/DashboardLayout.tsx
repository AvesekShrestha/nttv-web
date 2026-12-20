import { Outlet } from "react-router-dom";
import {
  SidebarInset,
  SidebarProvider,
} from "../components/ui/sidebar";
import { ApplicationSidebar } from "../components/custom/ApplicationSidebar";
import { Toaster } from "@/components/ui/sonner";

export function DashboardLayout() {
  return (
    <SidebarProvider className="min-h-dvh w-full flex-col overflow-x-clip lg:h-dvh lg:flex-row lg:overflow-hidden">
      <ApplicationSidebar />

      <SidebarInset className="flex min-w-0 flex-1 flex-col overflow-x-clip lg:min-h-0 lg:overflow-hidden">
        <div className="min-w-0 flex-1 bg-muted/30 lg:min-h-0 lg:overflow-y-auto lg:overflow-x-hidden">
          <Outlet />
        </div>
      </SidebarInset>

      <Toaster position="top-right" duration={2000} />
    </SidebarProvider>
  );
}

export default DashboardLayout;
