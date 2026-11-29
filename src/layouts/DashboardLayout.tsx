import { useState } from "react";
import { Outlet } from "react-router-dom";
import { ApplicationSidebar } from "../components/custom/ApplicationSidebar";
import { AppHeader } from "../components/custom/AppHeader";
import { Toaster } from "../components/custom/Toaster";
import { useNotificationSocket } from "../hooks/useNotificationSocket";

export function DashboardLayout() {
  // Realtime notification updates for the logged-in user.
  useNotificationSocket();

  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-page">
      <AppHeader onToggleSidebar={() => setCollapsed((c) => !c)} />

      <div className="flex flex-1 min-h-0">
        <ApplicationSidebar collapsed={collapsed} />

        <main className="flex-1 min-w-0 overflow-y-auto flex flex-col">
          <div className="flex-1">
            <Outlet />
          </div>
          <footer className="border-t border-line bg-white px-6 py-3 text-[11px] text-slate-500 flex flex-wrap justify-between gap-2">
            <span>&copy; {new Date().getFullYear()} Nepal Telecom. All rights reserved.</span>
            <span>Smart NTTV Service Desk · Internal use only</span>
          </footer>
        </main>
      </div>

      <Toaster />
    </div>
  );
}

export default DashboardLayout;
