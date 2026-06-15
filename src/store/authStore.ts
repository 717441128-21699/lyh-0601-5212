import { create } from 'zustand';
import type { UserRole } from '../types/model.types';
import type { LoginResponse } from '../types/api.types';
import { http } from '../utils/request';

interface AuthUser {
  id: string;
  username: string;
  realName: string;
  role: UserRole;
  orgId: string;
  orgName: string;
  phone?: string;
  avatar?: string;
}

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  checkAuth: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  user: null,

  login: async (username: string, password: string) => {
    const response = await http.post<LoginResponse>('/auth/login', {
      username,
      password,
    });

    const { token, user } = response;
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));

    set({ token, user });
  },

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    set({ token: null, user: null });
    window.location.href = '/login';
  },

  checkAuth: () => {
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');

    if (token && userStr) {
      try {
        const user = JSON.parse(userStr) as AuthUser;
        set({ token, user });
      } catch {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    }
  },
}));
