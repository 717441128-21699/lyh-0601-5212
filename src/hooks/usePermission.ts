import { useAuth } from './useAuth';

const ROLE_HIERARCHY: Record<string, number> = {
  state_admin: 4,
  province_admin: 3,
  city_user: 2,
  inspector: 1,
};

function getRoleLevel(role: string): number {
  return ROLE_HIERARCHY[role] || 0;
}

export function usePermission() {
  const { user, isLoggedIn } = useAuth();

  const canViewAllProvinces = (): boolean => {
    if (!isLoggedIn || !user) return false;
    return getRoleLevel(user.role) >= getRoleLevel('province_admin');
  };

  const canApproveAlerts = (): boolean => {
    if (!isLoggedIn || !user) return false;
    return getRoleLevel(user.role) >= getRoleLevel('province_admin');
  };

  const canManageUsers = (): boolean => {
    if (!isLoggedIn || !user) return false;
    return getRoleLevel(user.role) >= getRoleLevel('province_admin');
  };

  const canViewInspection = (): boolean => {
    if (!isLoggedIn || !user) return false;
    return true;
  };

  const isRoleAtLeast = (role: string): boolean => {
    if (!isLoggedIn || !user) return false;
    return getRoleLevel(user.role) >= getRoleLevel(role);
  };

  return {
    canViewAllProvinces,
    canApproveAlerts,
    canManageUsers,
    canViewInspection,
    isRoleAtLeast,
  };
}
