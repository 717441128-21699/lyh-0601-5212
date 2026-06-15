import { create } from 'zustand';
import type {
  DashboardSummary,
  ProvinceHealthData,
  TopRiskLine,
  Alert,
} from '../types/model.types';
import { http } from '../utils/request';

interface DashboardState {
  summary: DashboardSummary | null;
  provinceHealth: ProvinceHealthData[];
  topRisks: TopRiskLine[];
  recentAlerts: Alert[];
  loading: {
    summary: boolean;
    heatmap: boolean;
    topRisks: boolean;
    recentAlerts: boolean;
  };
  fetchSummary: () => Promise<void>;
  fetchHeatmap: () => Promise<void>;
  fetchTopRisks: () => Promise<void>;
  fetchRecentAlerts: () => Promise<void>;
  fetchAll: () => Promise<void>;
}

const initialLoading = {
  summary: false,
  heatmap: false,
  topRisks: false,
  recentAlerts: false,
};

export const useDashboardStore = create<DashboardState>((set, get) => ({
  summary: null,
  provinceHealth: [],
  topRisks: [],
  recentAlerts: [],
  loading: { ...initialLoading },

  fetchSummary: async () => {
    set((s) => ({ loading: { ...s.loading, summary: true } }));
    try {
      const data = await http.get<DashboardSummary>('/dashboard/summary');
      set({ summary: data });
    } finally {
      set((s) => ({ loading: { ...s.loading, summary: false } }));
    }
  },

  fetchHeatmap: async () => {
    set((s) => ({ loading: { ...s.loading, heatmap: true } }));
    try {
      const data = await http.get<ProvinceHealthData[]>('/dashboard/heatmap');
      set({ provinceHealth: data });
    } finally {
      set((s) => ({ loading: { ...s.loading, heatmap: false } }));
    }
  },

  fetchTopRisks: async () => {
    set((s) => ({ loading: { ...s.loading, topRisks: true } }));
    try {
      const data = await http.get<TopRiskLine[]>('/dashboard/top-risks');
      set({ topRisks: data });
    } finally {
      set((s) => ({ loading: { ...s.loading, topRisks: false } }));
    }
  },

  fetchRecentAlerts: async () => {
    set((s) => ({ loading: { ...s.loading, recentAlerts: true } }));
    try {
      const data = await http.get<Alert[]>('/dashboard/recent-alerts', {
        pageSize: 10,
        page: 1,
      });
      set({ recentAlerts: data || [] });
    } finally {
      set((s) => ({ loading: { ...s.loading, recentAlerts: false } }));
    }
  },

  fetchAll: async () => {
    const { fetchSummary, fetchHeatmap, fetchTopRisks, fetchRecentAlerts } = get();
    await Promise.all([
      fetchSummary(),
      fetchHeatmap(),
      fetchTopRisks(),
      fetchRecentAlerts(),
    ]);
  },
}));
