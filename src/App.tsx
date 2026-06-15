import { useEffect, useState, ReactNode } from 'react';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  Outlet,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { cn } from '@/lib/utils';
import Sidebar from '@/components/layout/Sidebar';
import Topbar from '@/components/layout/Topbar';
import Login from '@/pages/Login';
import Dashboard from '@/pages/Dashboard';
import NotFound from '@/pages/NotFound';
import LineDetail from '@/pages/LineDetail';
import AlertCenter from '@/pages/AlertCenter';
import AlertDetail from '@/pages/AlertDetail';
import Inspection from '@/pages/Inspection';
import Reports from '@/pages/Reports';
import UserAdmin from '@/pages/UserAdmin';
import { useAuthStore } from '@/store/authStore';
import { useAuth } from '@/hooks/useAuth';
import { usePermission } from '@/hooks/usePermission';

function PlaceholderPage({ title, icon }: { title: string; icon?: string }) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="text-center animate-fade-in-up">
        <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-dark-700/60 border border-dark-600 flex items-center justify-center text-4xl">
          {icon || '🚧'}
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">{title}</h2>
        <p className="text-dark-300">页面开发中，敬请期待...</p>
      </div>
    </div>
  );
}

function RequireAuth({ children }: { children: ReactNode }) {
  const { isLoggedIn } = useAuth();
  const location = useLocation();

  if (!isLoggedIn) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}

function RequirePermission({
  children,
  check,
}: {
  children: ReactNode;
  check: () => boolean;
}) {
  const navigate = useNavigate();

  if (!check()) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center animate-fade-in-up">
          <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-danger-500/10 border border-danger-500/30 flex items-center justify-center">
            <svg viewBox="0 0 24 24" fill="none" className="w-10 h-10 text-danger-400">
              <path
                d="M12 9v4M12 17h.01M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">访问被拒绝</h2>
          <p className="text-dark-300 mb-6">您没有权限访问此页面</p>
          <button
            onClick={() => navigate('/dashboard')}
            className="px-6 h-10 rounded-lg font-semibold text-white bg-primary-500 hover:bg-primary-600 transition-colors shadow-glow-sm"
          >
            返回看板
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

function AppLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-dark-900">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
      />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar onToggleSidebar={() => setSidebarCollapsed(!sidebarCollapsed)} />
        <main
          className={cn(
            'flex-1 overflow-y-auto',
            'bg-dark-900'
          )}
          style={{
            background:
              'radial-gradient(ellipse at top left, rgba(30, 111, 255, 0.06) 0%, transparent 50%), radial-gradient(ellipse at bottom right, rgba(0, 196, 140, 0.04) 0%, transparent 50%), #0A1628',
          }}
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default function App() {
  const { checkAuth } = useAuthStore();
  const { canManageUsers } = usePermission();

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route
          element={
            <RequireAuth>
              <AppLayout />
            </RequireAuth>
          }
        >
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/alerts" element={<AlertCenter />} />
          <Route path="/alerts/:alertId" element={<AlertDetail />} />
          <Route path="/lines/:lineId" element={<LineDetail />} />
          <Route path="/line/:lineId" element={<LineDetail />} />
          <Route path="/inspection" element={<Inspection />} />
          <Route path="/reports" element={<Reports />} />
          <Route
            path="/admin/users"
            element={
              <RequirePermission check={canManageUsers}>
                <UserAdmin />
              </RequirePermission>
            }
          />
        </Route>

        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Router>
  );
}
