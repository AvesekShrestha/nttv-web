import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, ChevronDown, LogOut, Settings, Menu } from "lucide-react";
import ntcLogo from "@/assets/ntc_logo.png";
import { useAuthStore } from "@/store/auth.store";
import { useUnreadCountQuery } from "@/api/notification.api";
import { normalizeRole } from "@/lib/roles";
import { NOTIFICATIONS_URL } from "@/lib/navigation";

interface AppHeaderProps {
  onToggleSidebar: () => void;
}

const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Administrator",
  SUPERVISOR: "Supervisor",
  AGENT: "Support Agent",
  STAFF: "Staff",
  CUSTOMER: "Customer",
};

/** Corporate top bar in the style of ntc.net.np: brand blue, gold emblem, red rule. */
export function AppHeader({ onToggleSidebar }: AppHeaderProps) {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const { data: unreadCount = 0 } = useUnreadCountQuery();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const role = normalizeRole(user?.role);
  const initials = (user?.username ?? "U").slice(0, 2).toUpperCase();

  return (
    <header className="shrink-0 bg-ntc-700 text-white border-b-[3px] border-ntc-red">
      <div className="h-14 px-4 flex items-center gap-3">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label="Toggle navigation"
          className="h-9 w-9 flex items-center justify-center rounded hover:bg-white/10 cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>

        <button type="button" onClick={() => navigate("/dashboard")} className="flex items-center gap-3 cursor-pointer">
          <img src={ntcLogo} alt="Nepal Telecom" className="h-9 w-auto" />
          <span className="text-left leading-tight">
            <span className="block text-[15px] font-bold tracking-wide">Nepal Telecom</span>
            <span className="block text-[11px] text-ntc-100">Smart NTTV · Service Desk</span>
          </span>
        </button>

        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={() => navigate(NOTIFICATIONS_URL)}
            aria-label="Notifications"
            className="relative h-9 w-9 flex items-center justify-center rounded hover:bg-white/10 cursor-pointer"
          >
            <Bell className="w-[18px] h-[18px]" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 min-w-4 h-4 px-1 rounded-full bg-ntc-red text-[10px] font-bold leading-4 text-center">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className="flex items-center gap-2 h-10 pl-1.5 pr-2 rounded hover:bg-white/10 cursor-pointer"
            >
              <span className="h-8 w-8 rounded-full bg-white text-ntc-700 text-xs font-bold flex items-center justify-center">
                {initials}
              </span>
              <span className="hidden sm:block text-left leading-tight">
                <span className="block text-sm font-semibold">{user?.username}</span>
                <span className="block text-[11px] text-ntc-100">{ROLE_LABELS[role]}</span>
              </span>
              <ChevronDown className="w-4 h-4 text-ntc-100" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-1 w-56 bg-white text-slate-700 border border-line rounded shadow-md z-50 py-1">
                <div className="px-3 py-2 border-b border-line">
                  <p className="text-sm font-semibold text-slate-900">{user?.username}</p>
                  <p className="text-xs text-slate-500 truncate">{user?.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    navigate("/dashboard/settings");
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-ntc-50 cursor-pointer"
                >
                  <Settings className="w-4 h-4 text-slate-500" /> Account settings
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    setMenuOpen(false);
                    await useAuthStore.getState().logout();
                    navigate("/login", { replace: true });
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-ntc-red hover:bg-red-50 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" /> Log out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

export default AppHeader;
