import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  AlertTriangle,
  Route,
  FileBarChart,
  Users,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { usePermission } from '../../hooks/usePermission';

interface MenuItem {
  label: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  visible?: () => boolean;
}

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

export default function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const location = useLocation();
  const { canManageUsers } = usePermission();

  const menuItems: MenuItem[] = [
    {
      label: '核心看板',
      path: '/dashboard',
      icon: LayoutDashboard,
    },
    {
      label: '预警中心',
      path: '/alerts',
      icon: AlertTriangle,
    },
    {
      label: '巡检管理',
      path: '/inspection',
      icon: Route,
    },
    {
      label: '周报中心',
      path: '/reports',
      icon: FileBarChart,
    },
    {
      label: '用户管理',
      path: '/admin/users',
      icon: Users,
      visible: () => canManageUsers(),
    },
  ];

  const visibleItems = menuItems.filter((item) => !item.visible || item.visible());

  const isActive = (path: string) => {
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  return (
    <aside
      className={cn(
        'h-screen flex flex-col bg-dark-800 border-r border-dark-600 transition-all duration-300 flex-shrink-0',
        collapsed ? 'w-16' : 'w-60'
      )}
    >
      <div className="h-16 flex items-center justify-between px-4 border-b border-dark-600">
        {!collapsed && (
          <span className="text-white font-bold text-sm truncate">
            输电监测平台
          </span>
        )}
        <button
          onClick={onToggle}
          className="p-2 rounded-lg hover:bg-dark-600 text-dark-200 hover:text-white transition-colors"
        >
          {collapsed ? (
            <ChevronRight className="w-5 h-5" />
          ) : (
            <ChevronLeft className="w-5 h-5" />
          )}
        </button>
      </div>

      <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);

          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200',
                active
                  ? 'bg-primary-600 text-white shadow-glow-sm'
                  : 'text-dark-200 hover:bg-dark-600 hover:text-white'
              )}
              title={collapsed ? item.label : undefined}
            >
              <Icon className={cn('w-5 h-5 flex-shrink-0', active ? 'text-white' : '')} />
              {!collapsed && (
                <span className="text-sm font-medium truncate">{item.label}</span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {!collapsed && (
        <div className="p-4 border-t border-dark-600">
          <div className="text-xs text-dark-300 text-center">
            V1.0.0
          </div>
        </div>
      )}
    </aside>
  );
}
