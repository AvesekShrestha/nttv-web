import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { navigationConfig, NOTIFICATIONS_URL } from '@/lib/navigation';
import { useUnreadCountQuery } from '@/api/notification.api';
import { normalizeRole } from '@/lib/roles';
import { useAuthStore } from '@/store/auth.store';
import type { NavigationGroup, NavigationItem } from '@/types/navigation.type';

interface ApplicationSidebarProps {
  collapsed: boolean;
}

/** Plain corporate side navigation: white panel, blue active marker. */
export const ApplicationSidebar: React.FC<ApplicationSidebarProps> = ({ collapsed }) => {
  const user = useAuthStore((state) => state.user);
  const navigationGroups: NavigationGroup[] =
    navigationConfig[normalizeRole(user?.role)] || navigationConfig.CUSTOMER;

  const navigate = useNavigate();
  const location = useLocation();
  const currentFull = `${location.pathname}${location.search}`;
  const { data: unreadCount = 0 } = useUnreadCountQuery();

  // Links with a query string match exactly; plain links match the path unless
  // the current URL is itself one of the query-string shortcuts.
  const isQueryShortcut = navigationGroups.some((g) => g.items.some((i) => i.url === currentFull && i.url.includes('?')));
  const isItemActive = (url: string) =>
    url.includes('?') ? currentFull === url : location.pathname === url && !isQueryShortcut;

  return (
    <aside
      className={`shrink-0 h-full overflow-y-auto bg-white border-r border-line transition-[width] duration-200 ${
        collapsed ? 'w-16' : 'w-60'
      }`}
    >
      <nav className="py-3">
        {navigationGroups.map((group) => (
          <div key={group.label} className="mb-3">
            {!collapsed && (
              <h3 className="px-5 pt-2 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {group.label}
              </h3>
            )}
            <ul>
              {group.items.map((item: NavigationItem) => {
                const Icon = item.icon;
                const isActive = isItemActive(item.url);
                const badge =
                  item.url === NOTIFICATIONS_URL && unreadCount > 0
                    ? unreadCount > 99 ? '99+' : String(unreadCount)
                    : item.badge;

                return (
                  <li key={item.url}>
                    <button
                      type="button"
                      onClick={() => navigate(item.url)}
                      title={collapsed ? item.title : undefined}
                      className={`relative w-full flex items-center gap-3 h-10 text-sm border-l-[3px] transition-colors cursor-pointer ${
                        collapsed ? 'justify-center px-0' : 'px-4'
                      } ${
                        isActive
                          ? 'border-ntc-700 bg-ntc-50 text-ntc-700 font-semibold'
                          : 'border-transparent text-slate-600 hover:bg-slate-50 hover:text-ntc-700'
                      }`}
                    >
                      <Icon className={`w-[18px] h-[18px] shrink-0 ${isActive ? 'text-ntc-700' : 'text-slate-400'}`} />
                      {!collapsed && <span className="truncate">{item.title}</span>}
                      {badge && (
                        <span
                          className={`rounded-full bg-ntc-red text-white text-[10px] font-bold leading-none ${
                            collapsed ? 'absolute top-1.5 right-2 px-1 py-0.5' : 'ml-auto px-1.5 py-1'
                          }`}
                        >
                          {badge}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
};

export default ApplicationSidebar;
