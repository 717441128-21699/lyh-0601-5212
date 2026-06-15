import { create } from 'zustand';
import type { Alert, ApprovalStep } from '../types/model.types';
import type { Page, AlertQueryParams } from '../types/api.types';
import { http } from '../utils/request';

interface AlertState {
  alerts: Page<Alert> | null;
  currentAlert: Alert | null;
  approvalSteps: ApprovalStep[];
  loading: {
    list: boolean;
    detail: boolean;
    action: boolean;
    steps: boolean;
  };
  fetchAlerts: (params?: AlertQueryParams) => Promise<void>;
  fetchAlert: (id: string) => Promise<void>;
  acknowledge: (id: string, comment?: string) => Promise<void>;
  review: (id: string, comment?: string) => Promise<void>;
  approve: (id: string, comment?: string) => Promise<void>;
  execute: (id: string, type: '融冰' | '降压' | '其他') => Promise<void>;
  clearCurrentAlert: () => void;
}

const initialLoading = {
  list: false,
  detail: false,
  action: false,
  steps: false,
};

export const useAlertStore = create<AlertState>((set) => ({
  alerts: null,
  currentAlert: null,
  approvalSteps: [],
  loading: { ...initialLoading },

  fetchAlerts: async (params?: AlertQueryParams) => {
    set((s) => ({ loading: { ...s.loading, list: true } }));
    try {
      const data = await http.get<Page<Alert>>('/alerts', params);
      set({ alerts: data });
    } finally {
      set((s) => ({ loading: { ...s.loading, list: false } }));
    }
  },

  fetchAlert: async (id: string) => {
    set((s) => ({ loading: { ...s.loading, detail: true, steps: true } }));
    try {
      const [alert, steps] = await Promise.all([
        http.get<Alert>(`/alerts/${id}`),
        http.get<ApprovalStep[]>(`/alerts/${id}/approval-steps`),
      ]);
      set({ currentAlert: alert, approvalSteps: steps });
    } finally {
      set((s) => ({ loading: { ...s.loading, detail: false, steps: false } }));
    }
  },

  acknowledge: async (id: string, comment?: string) => {
    set((s) => ({ loading: { ...s.loading, action: true } }));
    try {
      await http.post(`/alerts/${id}/acknowledge`, { comment });
      set((s) => ({
        currentAlert: s.currentAlert && s.currentAlert.id === id
          ? { ...s.currentAlert, status: 'IN_PROGRESS' }
          : s.currentAlert,
      }));
    } finally {
      set((s) => ({ loading: { ...s.loading, action: false } }));
    }
  },

  review: async (id: string, comment?: string) => {
    set((s) => ({ loading: { ...s.loading, action: true } }));
    try {
      await http.post(`/alerts/${id}/review`, { comment });
      set((s) => ({
        currentAlert: s.currentAlert && s.currentAlert.id === id
          ? { ...s.currentAlert, status: 'APPROVING' }
          : s.currentAlert,
      }));
    } finally {
      set((s) => ({ loading: { ...s.loading, action: false } }));
    }
  },

  approve: async (id: string, comment?: string) => {
    set((s) => ({ loading: { ...s.loading, action: true } }));
    try {
      await http.post(`/alerts/${id}/approve`, { comment });
      set((s) => ({
        currentAlert: s.currentAlert && s.currentAlert.id === id
          ? { ...s.currentAlert, status: 'EXECUTING' }
          : s.currentAlert,
      }));
    } finally {
      set((s) => ({ loading: { ...s.loading, action: false } }));
    }
  },

  execute: async (id: string, type: '融冰' | '降压' | '其他') => {
    set((s) => ({ loading: { ...s.loading, action: true } }));
    try {
      await http.post(`/alerts/${id}/execute`, { type });
      set((s) => ({
        currentAlert: s.currentAlert && s.currentAlert.id === id
          ? { ...s.currentAlert, status: 'CLOSED', executionType: type }
          : s.currentAlert,
      }));
    } finally {
      set((s) => ({ loading: { ...s.loading, action: false } }));
    }
  },

  clearCurrentAlert: () => {
    set({ currentAlert: null, approvalSteps: [] });
  },
}));
