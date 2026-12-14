import React, { useState, useRef, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  LogOut,
  User,
  Shield,
  Sun,
  Moon,
  Menu,
  X,
} from 'lucide-react';

import { navigationConfig } from '@/lib/navigation';
import { useAuthStore } from '@/store/auth.store';
import { useThemeStore } from '@/store/theme.store';
import { useNotificationsQuery } from '@/api/notification.api';
import type { AuthUser, UserRole } from '@/types/auth.type';
import type { NavigationGroup, NavigationItem } from '@/types/navigation.type';
import { useNavigate, useLocation } from 'react-router-dom';
import { useIsMobile } from '@/hooks/use-mobile';
import { Sheet, SheetContent, SheetClose } from '@/components/ui/sheet';
import ntcLogo from '@/assets/ntc_logo.png';

const PROFILE_ROUTE = '/dashboard/profile';

const isNotificationNavItem = (item: NavigationItem): boolean => {
  const normalizedUrl = item.url.toLowerCase();
  const normalizedTitle = item.title.toLowerCase();

  return (
    normalizedUrl.includes('notification') ||
    normalizedTitle.includes('notification')
  );
};

export const ApplicationSidebar: React.FC = () => {
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState<boolean>(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);

  const isMobile = useIsMobile();
  const isSidebarCollapsed = !isMobile && isCollapsed;

  const menuRef = useRef<HTMLDivElement>(null);

  const user: AuthUser | null = useAuthStore((state) => state.user);
  const { theme, toggleTheme } = useThemeStore();

  const { data: unreadNotifications = [] } = useNotificationsQuery(
    user?.id
      ? {
          user_id: user.id,
          is_read: false,
          limit: 100,
          offset: 0,
        }
      : undefined
  );

  const unreadCount = unreadNotifications.length;

  const userRole: UserRole =
    (user?.role?.toLowerCase() as UserRole) || 'customer';

  const navigationGroups: NavigationGroup[] =
    navigationConfig[userRole] || navigationConfig.customer;

  const username = user?.username || 'Guest User';
  const userEmail = user?.email || 'guest@example.com';

  const userAvatar = `https://api.dicebear.com/7.x/initials/svg?seed=${username}&backgroundColor=2563eb&textColor=ffffff`;

  const navigate = useNavigate();
  const location = useLocation();
  const currentPath = location.pathname;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node)
      ) {
        setIsProfileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Close the mobile drawer when the route changes.
  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsProfileMenuOpen(false);
  }, [currentPath]);

  const sidebarContent = (
    <aside
      className={`relative md:sticky md:top-0 flex flex-col h-dvh shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 transition-all duration-300 ease-in-out select-none ${
        isMobile ? 'w-full' : isSidebarCollapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Sidebar Header */}
      <div className="flex items-center justify-between h-16 px-4 border-b border-slate-200 dark:border-slate-800/80 shrink-0">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-blue-50 to-slate-100 dark:from-blue-500/15 dark:to-slate-800 ring-1 ring-blue-500/20 dark:ring-blue-400/20 p-1.5 shadow-xs shrink-0">
            <img
              src={ntcLogo}
              alt="NTC Logo"
              className="w-full h-full object-contain"
            />
          </div>

          {!isSidebarCollapsed && (
            <div className="flex flex-col leading-none truncate">
              <span className="font-bold text-base text-slate-900 dark:text-white tracking-tight truncate">
                Nepal<span className="text-blue-600 dark:text-blue-400">Telecom</span>
              </span>
              <span className="text-[10px] font-medium tracking-widest text-slate-400 dark:text-slate-500 uppercase mt-1">
                Portal
              </span>
            </div>
          )}
        </div>

        {/* Desktop Collapse Button */}
        {!isMobile && (
          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className={`flex items-center justify-center w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700/65 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700/70 transition-all duration-200 ${
              isSidebarCollapsed
                ? 'absolute -right-3.5 top-5 z-20 shadow-md bg-white dark:bg-slate-800'
                : ''
            }`}
            aria-label={
              isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'
            }
          >
            {isCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 px-3 space-y-6 overflow-y-auto">
        {navigationGroups.map(
          (group: NavigationGroup, groupIdx: number) => (
            <div key={groupIdx} className="space-y-1">
              {!isSidebarCollapsed && group.label && (
                <h3 className="px-3 mb-2 text-[11px] font-semibold tracking-wider text-slate-400 dark:text-slate-500 uppercase">
                  {group.label}
                </h3>
              )}

              {group.items.map((item: NavigationItem) => {
                const Icon = item.icon;
                const isActive = currentPath === item.url;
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
                    onClick={() => {
                      navigate(item.url);
                      setIsMobileMenuOpen(false);
                      setIsProfileMenuOpen(false);
                    }}
                    title={
                      isSidebarCollapsed ? item.title : undefined
                    }
                    className={`relative flex items-center w-full h-11 px-3.5 rounded-lg font-medium text-sm transition-all duration-200 group ${
                      isActive
                        ? 'bg-blue-50 dark:bg-blue-600/15 text-blue-600 dark:text-blue-400 font-semibold before:absolute before:left-0 before:top-2.5 before:bottom-2.5 before:w-1 before:bg-blue-500 before:rounded-r-full'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-200'
                    } ${
                      isSidebarCollapsed
                        ? 'justify-center px-0'
                        : 'justify-start'
                    }`}
                  >
                    <Icon
                      className={`w-5 h-5 shrink-0 transition-colors duration-200 ${
                        isActive
                          ? 'text-blue-600 dark:text-blue-400'
                          : 'text-slate-500 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-slate-200'
                      }`}
                    />

                    {!isSidebarCollapsed && (
                      <span className="ml-3 truncate">
                        {item.title}
                      </span>
                    )}

                    {badgeValue !== undefined && (
                      <span
                        className={`flex items-center justify-center font-semibold rounded-full transition-colors ${
                          isNotificationItem
                            ? 'bg-blue-100 text-blue-700 ring-1 ring-blue-300/80 dark:bg-blue-500/20 dark:text-blue-300 dark:ring-blue-400/30'
                            : 'bg-blue-500 text-white'
                        } ${
                          isSidebarCollapsed
                            ? 'absolute top-1.5 right-1.5 min-w-4 h-4 px-1 text-[10px]'
                            : 'ml-auto px-2 py-0.5 text-xs tabular-nums'
                        }`}
                      >
                        {isNotificationItem &&
                        typeof badgeValue === 'number' &&
                        badgeValue > 99
                          ? '99+'
                          : badgeValue}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )
        )}
      </nav>

      {/* User Profile Section */}
      <div
        className="relative p-3 border-t border-slate-200 dark:border-slate-800/80 shrink-0"
        ref={menuRef}
      >
        {isProfileMenuOpen && (
          <div
            className={`absolute bottom-full mb-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl shadow-2xl p-1.5 z-50 text-slate-700 dark:text-slate-300 animate-in fade-in slide-in-from-bottom-2 duration-150 ${
              isSidebarCollapsed ? 'left-14 w-48' : 'left-3 right-3'
            }`}
          >
            <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-700/50 mb-1">
              <p className="text-xs font-semibold text-slate-900 dark:text-white">
                {username}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {userEmail}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setIsProfileMenuOpen(false);
                setIsMobileMenuOpen(false);
                navigate(PROFILE_ROUTE);
              }}
              className="flex items-center w-full px-3 py-2 text-xs font-medium rounded-md hover:bg-slate-100 dark:hover:bg-slate-700/60 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              <User className="w-4 h-4 mr-2.5 text-slate-500 dark:text-slate-400" />
              View Profile
            </button>

            <button
              type="button"
              onClick={() => setIsProfileMenuOpen(false)}
              className="flex items-center w-full px-3 py-2 text-xs font-medium rounded-md hover:bg-slate-100 dark:hover:bg-slate-700/60 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              <Shield className="w-4 h-4 mr-2.5 text-slate-500 dark:text-slate-400" />
              Account &amp; Security
            </button>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={() => {
                toggleTheme();
              }}
              className="flex items-center justify-between w-full px-3 py-2 text-xs font-medium rounded-md hover:bg-slate-100 dark:hover:bg-slate-700/60 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              <span className="flex items-center">
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4 mr-2.5 text-amber-400" />
                ) : (
                  <Moon className="w-4 h-4 mr-2.5 text-blue-600" />
                )}

                {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
              </span>

              <span className="text-[10px] uppercase bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 rounded text-slate-600 dark:text-slate-300">
                {theme}
              </span>
            </button>

            <div className="my-1 border-t border-slate-100 dark:border-slate-700/50" />

            {/* Logout */}
            <button
              type="button"
              onClick={() => {
                setIsProfileMenuOpen(false);
                setIsMobileMenuOpen(false);

                useAuthStore.getState().logout();

                navigate('/login', {
                  replace: true,
                  state: null,
                });
              }}
              className="flex items-center w-full px-3 py-2 text-xs font-medium rounded-md text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 hover:text-red-700 dark:hover:text-red-300 transition-colors"
            >
              <LogOut className="w-4 h-4 mr-2.5 text-red-500 dark:text-red-400" />
              Log Out
            </button>
          </div>
        )}

        {/* Profile Button */}
        <button
          type="button"
          onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
          className={`flex items-center w-full p-2 rounded-xl transition-all duration-200 hover:bg-slate-100 dark:hover:bg-slate-800/80 group ${
            isProfileMenuOpen
              ? 'bg-slate-100 dark:bg-slate-800'
              : ''
          } ${
            isSidebarCollapsed
              ? 'justify-center'
              : 'justify-start'
          }`}
        >
          <div className="relative shrink-0">
            <img
              src={userAvatar}
              alt={username}
              className="w-9 h-9 rounded-lg object-cover ring-2 ring-slate-200 dark:ring-slate-700/50 group-hover:ring-blue-500/50 transition-all"
            />

            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 rounded-full ring-2 ring-white dark:ring-slate-900" />
          </div>

          {!isSidebarCollapsed && (
            <div className="ml-3 text-left overflow-hidden">
              <h4 className="text-sm font-medium text-slate-900 dark:text-white truncate group-hover:text-blue-600 dark:group-hover:text-blue-300 transition-colors">
                {username}
              </h4>

              <p className="text-xs text-slate-500 dark:text-slate-400 capitalize truncate">
                {userRole}
              </p>
            </div>
          )}
        </button>
      </div>
    </aside>
  );

  return (
    <>
      {/* Mobile Top Header Bar (dedicated layout space) */}
      {isMobile && (
        <header className="sticky top-0 z-40 grid h-14 w-full shrink-0 grid-cols-3 items-center border-b border-slate-200/80 bg-white/90 px-3 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/90 md:hidden">
          {/* Left: Hamburger Button */}
          <div className="flex items-center justify-start">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={isMobileMenuOpen}
              className="relative flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-900 active:scale-95 transition-all duration-150 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <Menu className="h-5 w-5 stroke-[2.25]" />
              {unreadCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute right-2 top-2 h-2 w-2 rounded-full bg-blue-600 ring-2 ring-white dark:bg-blue-500 dark:ring-slate-900"
                />
              )}
            </button>
          </div>

          {/* Center: Brand Logo & Title */}
          <div className="flex items-center justify-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-50 to-slate-100 p-1.5 ring-1 ring-blue-500/20 shadow-xs dark:from-blue-500/15 dark:to-slate-800 dark:ring-blue-400/20">
              <img
                src={ntcLogo}
                alt="NTC Logo"
                className="h-full w-full object-contain"
              />
            </div>
            <span className="whitespace-nowrap text-[17px] font-bold tracking-tight text-slate-900 dark:text-white">
              Nepal<span className="text-blue-600 dark:text-blue-400">Telecom</span>
            </span>
          </div>

          {/* Right: Balanced Spacer */}
          <div className="flex items-center justify-end" />
        </header>
      )}

      {/* Mobile Sidebar Drawer */}
      {isMobile ? (
        <Sheet
          open={isMobileMenuOpen}
          onOpenChange={setIsMobileMenuOpen}
        >
          <SheetContent
            side="left"
            showCloseButton={false}
            className="w-64 max-w-[85vw] p-0 bg-white dark:bg-slate-900"
          >
            <SheetClose
              render={
                <button
                  type="button"
                  aria-label="Close navigation menu"
                  className="absolute right-3 top-4 z-[60] flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                />
              }
            >
              <X className="h-4 w-4" />
            </SheetClose>

            {sidebarContent}
          </SheetContent>
        </Sheet>
      ) : (
        /* Desktop Sidebar */
        sidebarContent
      )}
    </>
  );
};

export default ApplicationSidebar;
