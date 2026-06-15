import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Menu,
  Search,
  Bell,
  User,
  LogOut,
  Shield,
  Building2,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { useAuth } from '../../hooks/useAuth';
import { useAuthStore } from '../../store/authStore';

const ROLE_LABELS: Record<string, string> = {
  state_admin: '国调管理员',
  province_admin: '省调管理员',
  city_user: '地市用户',
  inspector: '巡检人员',
};

interface TopbarProps {
  onToggleSidebar: () => void;
}

export default function Topbar({ onToggleSidebar }: TopbarProps) {
  const { user, isLoggedIn } = useAuth();
  const { logout } = useAuthStore();
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="h-16 bg-dark-800 border-b border-dark-600 flex items-center px-4 flex-shrink-0">
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          className="p-2 rounded-lg hover:bg-dark-600 text-dark-200 hover:text-white transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center shadow-glow-sm">
            <span className="text-white font-bold text-xs">国网</span>
          </div>
          <h1 className="text-white font-bold text-lg hidden sm:block">
            国网输电线路监测平台
          </h1>
        </div>
      </div>

      <div className="flex-1 flex justify-center px-4 max-w-2xl mx-auto">
        <div className="relative w-full max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-300" />
          <input
            type="text"
            placeholder="搜索线路、杆塔、预警..."
            className={cn(
              'w-full h-9 pl-10 pr-4 rounded-lg',
              'bg-dark-700 border border-dark-500',
              'text-dark-100 placeholder:text-dark-300 text-sm',
              'focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/50',
              'transition-all'
            )}
          />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button className="relative p-2 rounded-lg hover:bg-dark-600 text-dark-200 hover:text-white transition-colors">
          <Bell className="w-5 h-5" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-danger-500 rounded-full animate-pulse"></span>
        </button>

        {isLoggedIn && user && (
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className={cn(
                'flex items-center gap-2 px-3 py-1.5 rounded-lg transition-colors',
                dropdownOpen ? 'bg-dark-600' : 'hover:bg-dark-600'
              )}
            >
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center">
                <User className="w-4 h-4 text-white" />
              </div>
              <div className="hidden md:block text-left">
                <div className="text-sm text-white font-medium leading-tight">
                  {user.realName}
                </div>
                <div className="text-xs text-dark-300 leading-tight">
                  {ROLE_LABELS[user.role] || user.role}
                </div>
              </div>
            </button>

            {dropdownOpen && (
              <div className={cn(
                'absolute right-0 top-full mt-2 w-64 rounded-xl',
                'bg-dark-700 border border-dark-500 shadow-card',
                'py-2 z-50 animate-fade-in-up'
              )}>
                <div className="px-4 py-3 border-b border-dark-600">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center">
                      <User className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <div className="text-white font-medium">{user.realName}</div>
                      <div className="text-sm text-dark-300">@{user.username}</div>
                    </div>
                  </div>
                </div>

                <div className="px-4 py-3 border-b border-dark-600 space-y-2">
                  <div className="flex items-center gap-2 text-sm text-dark-200">
                    <Shield className="w-4 h-4 text-primary-400" />
                    <span>{ROLE_LABELS[user.role] || user.role}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-dark-200">
                    <Building2 className="w-4 h-4 text-accent-cyan" />
                    <span className="truncate">{user.orgName}</span>
                  </div>
                </div>

                <button
                  onClick={handleLogout}
                  className={cn(
                    'w-full flex items-center gap-2 px-4 py-2.5',
                    'text-danger-400 hover:bg-dark-600 hover:text-danger-500',
                    'text-sm transition-colors'
                  )}
                >
                  <LogOut className="w-4 h-4" />
                  <span>退出登录</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
