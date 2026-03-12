import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  BarChart3,
  FileText,
  TrendingUp,
  FileBarChart,
  Users,
  Building2,
  Settings,
  ChevronLeft,
  ChevronDown,
  ChevronRight
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUIStore, useAuthStore } from '@/stores';
import { NAVIGATION_ITEMS, ROLE_HIERARCHY } from '@/lib/constants';
import type { NavigationItem, UserRole } from '@/types';

const iconMap = {
  BarChart3,
  FileText,
  TrendingUp,
  FileBarChart,
  Users,
  Building2,
  Settings
};

interface SidebarItemProps {
  item: NavigationItem;
  collapsed: boolean;
  level?: number;
}

const SidebarItem: React.FC<SidebarItemProps> = ({ item, collapsed, level = 0 }) => {
  const location = useLocation();
  const [isExpanded, setIsExpanded] = React.useState(false);

  const hasChildren = item.children && item.children.length > 0;
  const isActive = location.pathname === item.path ||
    (hasChildren && item.children.some(child => location.pathname === child.path));

  const IconComponent = iconMap[item.icon as keyof typeof iconMap];

  const handleClick = () => {
    if (hasChildren) {
      setIsExpanded(!isExpanded);
    }
  };

  return (
    <div className="relative">
      <NavLink
        to={hasChildren ? '#' : item.path}
        onClick={handleClick}
        className={({ isActive: navIsActive }) =>
          cn(
            'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
            'hover:bg-gray-100 hover:text-gray-900',
            (isActive || navIsActive) && 'bg-blue-50 text-blue-700 border-r-2 border-blue-700',
            collapsed && 'justify-center px-2',
            level > 0 && 'ml-4'
          )
        }
        style={{ paddingLeft: collapsed ? '0.5rem' : `${0.75 + level * 0.75}rem` }}
      >
        {IconComponent && (
          <IconComponent className={cn(
            'h-4 w-4 flex-shrink-0',
            isActive && 'text-blue-700',
            !isActive && 'text-gray-500'
          )} />
        )}

        {!collapsed && (
          <>
            <span className="flex-1 text-left">{item.label}</span>
            {item.badge && (
              <span className="ml-auto flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-xs text-white">
                {item.badge}
              </span>
            )}
            {hasChildren && (
              <div className="ml-auto">
                {isExpanded ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </div>
            )}
          </>
        )}
      </NavLink>

      {/* Children */}
      {hasChildren && isExpanded && !collapsed && (
        <div className="mt-1 space-y-1">
          {item.children?.map((child) => (
            <SidebarItem
              key={child.id}
              item={child}
              collapsed={collapsed}
              level={level + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const Sidebar: React.FC = () => {
  const { sidebarCollapsed, toggleSidebar } = useUIStore();
  const { user } = useAuthStore();

  // Filter navigation items based on user role
  const filteredNavigation = NAVIGATION_ITEMS.filter(item => {
    if (!item.roles || !user?.role) return true;

    const userRoleLevel = ROLE_HIERARCHY[user.role as UserRole] || 0;
    const requiredRoles = item.roles as UserRole[];

    return requiredRoles.some(role => {
      const requiredLevel = ROLE_HIERARCHY[role] || 0;
      return userRoleLevel >= requiredLevel;
    });
  });

  return (
    <div className={cn(
      'relative flex h-screen flex-col border-r border-gray-200 bg-white transition-all duration-300',
      sidebarCollapsed ? 'w-16' : 'w-64'
    )}>
      {/* Header */}
      <div className={cn(
        'flex items-center border-b border-gray-200 p-4',
        sidebarCollapsed && 'justify-center px-2'
      )}>
        {!sidebarCollapsed ? (
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600">
              <BarChart3 className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-gray-900">Culture Amp</h1>
              <p className="text-xs text-gray-500">Analytics Dashboard</p>
            </div>
          </div>
        ) : (
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600">
            <BarChart3 className="h-5 w-5 text-white" />
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 p-4 overflow-y-auto">
        {filteredNavigation.map((item) => (
          <SidebarItem
            key={item.id}
            item={item}
            collapsed={sidebarCollapsed}
          />
        ))}
      </nav>

      {/* User Info */}
      {!sidebarCollapsed && user && (
        <div className="border-t border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-200 text-sm font-medium text-gray-600">
              {user.firstName.charAt(0)}{user.lastName.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">
                {user.firstName} {user.lastName}
              </p>
              <p className="text-xs text-gray-500 truncate">
                {user.role.replace('_', ' ').toLowerCase()}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Collapse Button */}
      <button
        onClick={toggleSidebar}
        className={cn(
          'absolute -right-3 top-20 flex h-6 w-6 items-center justify-center rounded-full border border-gray-200 bg-white shadow-sm transition-transform hover:scale-110',
          sidebarCollapsed && 'rotate-180'
        )}
      >
        <ChevronLeft className="h-4 w-4 text-gray-500" />
      </button>
    </div>
  );
};

export { Sidebar };