import { useAuthStore } from '../store/authStore';
import type { UserRole } from '../types/model.types';

export function useAuth() {
  const { user, token } = useAuthStore();

  const isLoggedIn = !!token && !!user;

  const hasRole = (roles: UserRole[]): boolean => {
    if (!user) return false;
    return roles.includes(user.role);
  };

  return {
    user,
    token,
    isLoggedIn,
    hasRole,
  };
}
