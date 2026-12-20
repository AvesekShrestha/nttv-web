import React, { useState, useRef, useEffect } from "react";
import {
  ChevronLeft,
  ChevronRight,
  LogOut,
  User,
  Sun,
  Moon,
  Menu,
  X,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useLocation } from "react-router-dom";

import {
  navigationConfig,
  getActiveNavUrl,
  isNotificationNavItem,
} from "@/lib/navigation";
import { useAuthStore } from "@/store/auth.store";
import { useThemeStore } from "@/store/theme.store";
import { useNotificationsQuery } from "@/api/notification.api";
import type { AuthUser, UserRole } from "@/types/auth.type";
import type { NavigationGroup, NavigationItem } from "@/types/navigation.type";
import { Sheet, SheetContent, SheetClose } from "@/components/ui/sheet";
import ntcLogo from "@/assets/ntc_logo.png";

const PROFILE_ROUTE = "/dashboard/profile";
const DESKTOP_MEDIA_QUERY = "(min-width: 1024px)";

const useIsCompactViewport = (): boolean => {
  const [isCompact, setIsCompact] = useState<boolean>(() =>
    typeof window !== "undefined"
      ? !window.matchMedia(DESKTOP_MEDIA_QUERY).matches
      : false,
  );

  useEffect(() => {
    const mql = window.matchMedia(DESKTOP_MEDIA_QUERY);
    const onChange = (event: MediaQueryListEvent) => {
      setIsCompact(!event.matches);
    };

    setIsCompact(!mql.matches);
    mql.addEventListener("change", onChange);

    return () => mql.removeEventListener("change", onChange);
  }, []);

  return isCompact;
};

const getInitials = (name: string): string => {
  const parts = name
    .trim()
    .split(/[\s._-]+/)
    .filter(Boolean);

  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
};

interface BrandMarkProps {
  compact?: boolean;
  showText?: boolean;
  showSubtitle?: boolean;
}

const BrandMark: React.FC<BrandMarkProps> = ({
  compact = false,
  showText = true,
  showSubtitle = false,
}) => (
  <div className="flex min-w-0 items-center gap-2">
    <div
      className={`flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sidebar-accent to-muted p-1.5 ring-1 ring-primary/20 shadow-xs ${
        compact ? "h-8 w-8" : "h-10 w-10"
      }`}
    >
      <img
        src={ntcLogo}
        alt="NTC Logo"
        className="h-full w-full object-contain"
      />
    </div>

    {showText && (
      <div className="flex min-w-0 flex-col leading-none">
        <span
          className={`whitespace-nowrap font-bold tracking-tight text-foreground ${
            compact ? "text-[15px]" : "text-base"
          }`}
        >
          Nepal
          <span className="text-sidebar-accent-foreground">Telecom</span>
        </span>
        {showSubtitle && (
          <span className="mt-1 text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
            Portal
          </span>
        )}
      </div>
    )}
  </div>
);

interface SidebarProfileMenuProps {
  username: string;
  userEmail: string;
  userRole: UserRole;
  userInitials: string;
  isCollapsed: boolean;
  currentPath: string;
  onNavigate: (url: string) => void;
  onLogout: () => void;
}

const SidebarProfileMenu: React.FC<SidebarProfileMenuProps> = ({
  username,
  userEmail,
  userRole,
  userInitials,
  isCollapsed,
  currentPath,
  onNavigate,
  onLogout,
}) => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { theme, toggleTheme } = useThemeStore();

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  useEffect(() => {
    setIsOpen(false);
  }, [currentPath]);

  return (
    <div
      className="relative shrink-0 border-t border-sidebar-border p-3"
      ref={menuRef}
    >
      {isOpen && (
        <div
          role="menu"
          className={`absolute z-50 rounded-xl border border-border bg-card p-1.5 text-card-foreground shadow-lg animate-in fade-in duration-150 ${
            isCollapsed
              ? "bottom-3 left-full ml-2 w-52 slide-in-from-left-2"
              : "bottom-full left-3 right-3 mb-3 slide-in-from-bottom-2"
          }`}
        >
          <div className="mb-1 border-b border-border px-3 py-2">
            <p className="truncate text-xs font-semibold text-foreground">
              {username}
            </p>
            <p className="truncate text-[11px] text-muted-foreground">
              {userEmail}
            </p>
          </div>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setIsOpen(false);
              onNavigate(PROFILE_ROUTE);
            }}
            className="flex w-full items-center rounded-md px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            <User className="mr-2.5 h-4 w-4 text-muted-foreground" />
            View Profile
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={toggleTheme}
            className="flex w-full items-center justify-between rounded-md px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            <span className="flex items-center">
              {theme === "dark" ? (
                <Sun className="mr-2.5 h-4 w-4 text-warning" />
              ) : (
                <Moon className="mr-2.5 h-4 w-4 text-primary" />
              )}
              {theme === "dark" ? "Light Mode" : "Dark Mode"}
            </span>

            <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] uppercase text-muted-foreground">
              {theme}
            </span>
          </button>

          <div className="my-1 border-t border-border" />

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setIsOpen(false);
              onLogout();
            }}
            className="flex w-full items-center rounded-md px-3 py-2 text-xs font-medium text-destructive transition-colors hover:bg-destructive/10"
          >
            <LogOut className="mr-2.5 h-4 w-4 text-destructive" />
            Log Out
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        title={isCollapsed ? username : undefined}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className={`group flex w-full items-center rounded-xl p-2 transition-colors duration-200 hover:bg-accent ${
          isOpen ? "bg-accent" : ""
        } ${isCollapsed ? "justify-center" : "justify-start"}`}
      >
        <div className="relative shrink-0">
          <div
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-xs font-semibold text-primary-foreground ring-2 ring-border transition-all group-hover:ring-primary/50"
          >
            {userInitials}
          </div>

          <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-success ring-2 ring-sidebar" />
        </div>

        {!isCollapsed && (
          <div className="ml-3 overflow-hidden text-left">
            <h4 className="truncate text-sm font-medium text-foreground transition-colors group-hover:text-sidebar-accent-foreground">
              {username}
            </h4>
            <p className="truncate text-xs capitalize text-muted-foreground">
              {userRole}
            </p>
          </div>
        )}
      </button>
    </div>
  );
};

export const ApplicationSidebar: React.FC = () => {
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);

  const isCompact = useIsCompactViewport();
  const isSidebarCollapsed = !isCompact && isCollapsed;
  const queryClient = useQueryClient();

  const user: AuthUser | null = useAuthStore((state) => state.user);

  const { data: unreadNotifications = [] } = useNotificationsQuery(
    user?.id
      ? {
          user_id: user.id,
          is_read: false,
          limit: 100,
          offset: 0,
        }
      : undefined,
  );

  const unreadCount = unreadNotifications.length;
  const userRole: UserRole =
    (user?.role?.toLowerCase() as UserRole) || "customer";
  const navigationGroups: NavigationGroup[] =
    navigationConfig[userRole] || navigationConfig.customer;

  const username = user?.username || "Guest User";
  const userEmail = user?.email || "guest@example.com";
  const userInitials = getInitials(username);

  const navigate = useNavigate();
  const { pathname: currentPath } = useLocation();
  const activeNavUrl = getActiveNavUrl(currentPath, navigationGroups);

  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [currentPath]);

  useEffect(() => {
    if (!isCompact) {
      setIsMobileMenuOpen(false);
    }
  }, [isCompact]);

  const handleNavigate = (url: string) => {
    setIsMobileMenuOpen(false);
    navigate(url);
  };

  const handleLogout = () => {
    setIsMobileMenuOpen(false);
    useAuthStore.getState().logout();
    queryClient.clear();
  };

  const sidebarContent = (
    <aside
      className={`relative z-40 flex shrink-0 select-none flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-all duration-300 ease-in-out lg:sticky lg:top-0 ${
        isCompact
          ? "h-full w-full"
          : isSidebarCollapsed
            ? "h-dvh w-20"
            : "h-dvh w-64"
      }`}
    >
      {/* Sidebar Header */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-sidebar-border px-4">
        <BrandMark showText={!isSidebarCollapsed} showSubtitle />

        {!isCompact && (
          <button
            type="button"
            onClick={() => setIsCollapsed((prev) => !prev)}
            className={`flex h-7 w-7 items-center justify-center rounded-lg border border-input bg-sidebar text-muted-foreground transition-colors duration-200 hover:bg-accent hover:text-foreground ${
              isSidebarCollapsed
                ? "absolute -right-3.5 top-4.5 z-50 shadow-md"
                : ""
            }`}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {isCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
        {navigationGroups.map((group: NavigationGroup, groupIdx: number) => (
          <div key={group.label ?? groupIdx} className="space-y-1">
            {!isSidebarCollapsed && group.label && (
              <h3 className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {group.label}
              </h3>
            )}

            {group.items.map((item: NavigationItem) => {
              const Icon = item.icon;
              const isActive = item.url === activeNavUrl;
              const isNotificationItem = isNotificationNavItem(item);

              const badgeValue = isNotificationItem
                ? unreadCount > 0
                  ? unreadCount
                  : undefined
                : item.badge;

              return (
                <button
                  key={item.url}
                  type="button"
                  onClick={() => handleNavigate(item.url)}
                  title={isSidebarCollapsed ? item.title : undefined}
                  aria-label={isSidebarCollapsed ? item.title : undefined}
                  aria-current={isActive ? "page" : undefined}
                  className={`group relative flex h-11 w-full items-center rounded-lg text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground before:absolute before:bottom-2.5 before:left-0 before:top-2.5 before:w-1 before:rounded-r-full before:bg-primary"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground"
                  } ${
                    isSidebarCollapsed
                      ? "justify-center px-0"
                      : "justify-start px-3.5"
                  }`}
                >
                  <Icon
                    className={`h-5 w-5 shrink-0 transition-colors duration-200 ${
                      isActive
                        ? "text-sidebar-accent-foreground"
                        : "text-muted-foreground group-hover:text-foreground"
                    }`}
                  />

                  {!isSidebarCollapsed && (
                    <span className="ml-3 truncate">{item.title}</span>
                  )}

                  {badgeValue !== undefined && (
                    <span
                      className={`flex items-center justify-center rounded-full font-semibold transition-colors ${
                        isNotificationItem
                          ? "bg-sidebar-accent text-sidebar-accent-foreground ring-1 ring-primary/25"
                          : "bg-primary text-primary-foreground"
                      } ${
                        isSidebarCollapsed
                          ? "absolute right-1.5 top-1.5 h-4 min-w-4 px-1 text-[10px]"
                          : "ml-auto px-2 py-0.5 text-xs tabular-nums"
                      }`}
                    >
                      {isNotificationItem &&
                      typeof badgeValue === "number" &&
                      badgeValue > 99
                        ? "99+"
                        : badgeValue}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <SidebarProfileMenu
        username={username}
        userEmail={userEmail}
        userRole={userRole}
        userInitials={userInitials}
        isCollapsed={isSidebarCollapsed}
        currentPath={currentPath}
        onNavigate={handleNavigate}
        onLogout={handleLogout}
      />
    </aside>
  );

  return (
    <>
      {isCompact && (
        <header className="sticky top-0 z-40 grid h-14 w-full shrink-0 grid-cols-[2.5rem_1fr_2.5rem] items-center gap-2 border-b border-sidebar-border bg-sidebar/90 px-3 backdrop-blur-md lg:hidden">
          <div className="flex items-center justify-start">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={isMobileMenuOpen}
              className="relative flex h-10 w-10 items-center justify-center rounded-xl text-muted-foreground transition-all duration-150 hover:bg-accent hover:text-foreground active:scale-95"
            >
              <Menu className="h-5 w-5 stroke-[2.25]" />
              {unreadCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute right-2 top-2 h-2 w-2 rounded-full bg-primary ring-2 ring-sidebar"
                />
              )}
            </button>
          </div>

          <div className="flex min-w-0 items-center justify-center">
            <BrandMark compact />
          </div>

          <div aria-hidden="true" />
        </header>
      )}

      {isCompact ? (
        <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
          <SheetContent
            side="left"
            showCloseButton={false}
            className="w-64 max-w-[85vw] bg-sidebar p-0"
          >
            <SheetClose
              render={
                <button
                  type="button"
                  aria-label="Close navigation menu"
                  className="absolute right-3 top-4 z-[60] flex h-8 w-8 items-center justify-center rounded-lg bg-muted text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                />
              }
            >
              <X className="h-4 w-4" />
            </SheetClose>

            {sidebarContent}
          </SheetContent>
        </Sheet>
      ) : (
        sidebarContent
      )}
    </>
  );
};

export default ApplicationSidebar;
