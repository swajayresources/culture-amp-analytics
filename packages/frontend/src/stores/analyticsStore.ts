import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type {
  DashboardStats,
  SurveyAnalytics,
  SentimentAnalysisResult,
  EngagementRiskAssessment,
  ManagerRecommendations,
  AsyncState,
  FilterOptions
} from '@/types';

interface AnalyticsStore {
  // Dashboard state
  dashboardStats: AsyncState<DashboardStats>;

  // Survey analytics state
  surveyAnalytics: AsyncState<Record<string, SurveyAnalytics>>;
  selectedSurveyAnalytics: AsyncState<SurveyAnalytics>;

  // AI Analytics state
  sentimentAnalysis: AsyncState<SentimentAnalysisResult>;
  engagementRisk: AsyncState<EngagementRiskAssessment>;
  managerRecommendations: AsyncState<ManagerRecommendations>;

  // Filter state
  dateRange: {
    start: string;
    end: string;
  };
  departmentFilter: string[];
  categoryFilter: string[];

  // Actions - Dashboard
  setDashboardStats: (stats: DashboardStats) => void;
  setDashboardStatsLoading: (loading: boolean) => void;
  setDashboardStatsError: (error: string | null) => void;

  // Actions - Survey Analytics
  setSurveyAnalytics: (surveyId: string, analytics: SurveyAnalytics) => void;
  setSurveyAnalyticsLoading: (loading: boolean) => void;
  setSurveyAnalyticsError: (error: string | null) => void;
  setSelectedSurveyAnalytics: (analytics: SurveyAnalytics | null) => void;
  setSelectedSurveyAnalyticsLoading: (loading: boolean) => void;
  setSelectedSurveyAnalyticsError: (error: string | null) => void;

  // Actions - AI Analytics
  setSentimentAnalysis: (analysis: SentimentAnalysisResult) => void;
  setSentimentAnalysisLoading: (loading: boolean) => void;
  setSentimentAnalysisError: (error: string | null) => void;
  setEngagementRisk: (risk: EngagementRiskAssessment) => void;
  setEngagementRiskLoading: (loading: boolean) => void;
  setEngagementRiskError: (error: string | null) => void;
  setManagerRecommendations: (recommendations: ManagerRecommendations) => void;
  setManagerRecommendationsLoading: (loading: boolean) => void;
  setManagerRecommendationsError: (error: string | null) => void;

  // Actions - Filters
  setDateRange: (start: string, end: string) => void;
  setDepartmentFilter: (departments: string[]) => void;
  setCategoryFilter: (categories: string[]) => void;
  clearAllFilters: () => void;

  // Computed properties
  getAnalyticsForSurvey: (surveyId: string) => SurveyAnalytics | undefined;
  getFilteredAnalytics: () => SurveyAnalytics[];
  getTotalResponsesInPeriod: () => number;
  getAverageCompletionRate: () => number;
  getSentimentTrends: () => Array<{ date: string; sentiment: number }>;
}

const initialAsyncState = <T>(): AsyncState<T> => ({
  data: null,
  loading: false,
  error: null
});

export const useAnalyticsStore = create<AnalyticsStore>()(
  immer((set, get) => ({
    // Initial state
    dashboardStats: initialAsyncState<DashboardStats>(),
    surveyAnalytics: initialAsyncState<Record<string, SurveyAnalytics>>(),
    selectedSurveyAnalytics: initialAsyncState<SurveyAnalytics>(),
    sentimentAnalysis: initialAsyncState<SentimentAnalysisResult>(),
    engagementRisk: initialAsyncState<EngagementRiskAssessment>(),
    managerRecommendations: initialAsyncState<ManagerRecommendations>(),

    dateRange: {
      start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 30 days ago
      end: new Date().toISOString().split('T')[0] // today
    },
    departmentFilter: [],
    categoryFilter: [],

    // Dashboard actions
    setDashboardStats: (stats: DashboardStats) => {
      set((state) => {
        state.dashboardStats.data = stats;
        state.dashboardStats.loading = false;
        state.dashboardStats.error = null;
      });
    },

    setDashboardStatsLoading: (loading: boolean) => {
      set((state) => {
        state.dashboardStats.loading = loading;
        if (loading) {
          state.dashboardStats.error = null;
        }
      });
    },

    setDashboardStatsError: (error: string | null) => {
      set((state) => {
        state.dashboardStats.error = error;
        state.dashboardStats.loading = false;
      });
    },

    // Survey analytics actions
    setSurveyAnalytics: (surveyId: string, analytics: SurveyAnalytics) => {
      set((state) => {
        if (!state.surveyAnalytics.data) {
          state.surveyAnalytics.data = {};
        }
        state.surveyAnalytics.data[surveyId] = analytics;
        state.surveyAnalytics.loading = false;
        state.surveyAnalytics.error = null;
      });
    },

    setSurveyAnalyticsLoading: (loading: boolean) => {
      set((state) => {
        state.surveyAnalytics.loading = loading;
        if (loading) {
          state.surveyAnalytics.error = null;
        }
      });
    },

    setSurveyAnalyticsError: (error: string | null) => {
      set((state) => {
        state.surveyAnalytics.error = error;
        state.surveyAnalytics.loading = false;
      });
    },

    setSelectedSurveyAnalytics: (analytics: SurveyAnalytics | null) => {
      set((state) => {
        state.selectedSurveyAnalytics.data = analytics;
        state.selectedSurveyAnalytics.loading = false;
        state.selectedSurveyAnalytics.error = null;
      });
    },

    setSelectedSurveyAnalyticsLoading: (loading: boolean) => {
      set((state) => {
        state.selectedSurveyAnalytics.loading = loading;
        if (loading) {
          state.selectedSurveyAnalytics.error = null;
        }
      });
    },

    setSelectedSurveyAnalyticsError: (error: string | null) => {
      set((state) => {
        state.selectedSurveyAnalytics.error = error;
        state.selectedSurveyAnalytics.loading = false;
      });
    },

    // AI Analytics actions
    setSentimentAnalysis: (analysis: SentimentAnalysisResult) => {
      set((state) => {
        state.sentimentAnalysis.data = analysis;
        state.sentimentAnalysis.loading = false;
        state.sentimentAnalysis.error = null;
      });
    },

    setSentimentAnalysisLoading: (loading: boolean) => {
      set((state) => {
        state.sentimentAnalysis.loading = loading;
        if (loading) {
          state.sentimentAnalysis.error = null;
        }
      });
    },

    setSentimentAnalysisError: (error: string | null) => {
      set((state) => {
        state.sentimentAnalysis.error = error;
        state.sentimentAnalysis.loading = false;
      });
    },

    setEngagementRisk: (risk: EngagementRiskAssessment) => {
      set((state) => {
        state.engagementRisk.data = risk;
        state.engagementRisk.loading = false;
        state.engagementRisk.error = null;
      });
    },

    setEngagementRiskLoading: (loading: boolean) => {
      set((state) => {
        state.engagementRisk.loading = loading;
        if (loading) {
          state.engagementRisk.error = null;
        }
      });
    },

    setEngagementRiskError: (error: string | null) => {
      set((state) => {
        state.engagementRisk.error = error;
        state.engagementRisk.loading = false;
      });
    },

    setManagerRecommendations: (recommendations: ManagerRecommendations) => {
      set((state) => {
        state.managerRecommendations.data = recommendations;
        state.managerRecommendations.loading = false;
        state.managerRecommendations.error = null;
      });
    },

    setManagerRecommendationsLoading: (loading: boolean) => {
      set((state) => {
        state.managerRecommendations.loading = loading;
        if (loading) {
          state.managerRecommendations.error = null;
        }
      });
    },

    setManagerRecommendationsError: (error: string | null) => {
      set((state) => {
        state.managerRecommendations.error = error;
        state.managerRecommendations.loading = false;
      });
    },

    // Filter actions
    setDateRange: (start: string, end: string) => {
      set((state) => {
        state.dateRange = { start, end };
      });
    },

    setDepartmentFilter: (departments: string[]) => {
      set((state) => {
        state.departmentFilter = departments;
      });
    },

    setCategoryFilter: (categories: string[]) => {
      set((state) => {
        state.categoryFilter = categories;
      });
    },

    clearAllFilters: () => {
      set((state) => {
        state.dateRange = {
          start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          end: new Date().toISOString().split('T')[0]
        };
        state.departmentFilter = [];
        state.categoryFilter = [];
      });
    },

    // Computed properties
    getAnalyticsForSurvey: (surveyId: string) => {
      const { surveyAnalytics } = get();
      return surveyAnalytics.data?.[surveyId];
    },

    getFilteredAnalytics: () => {
      const { surveyAnalytics, dateRange, departmentFilter, categoryFilter } = get();
      if (!surveyAnalytics.data) return [];

      const analytics = Object.values(surveyAnalytics.data);

      return analytics.filter(analytic => {
        const createdAt = new Date(analytic.createdAt);
        const startDate = new Date(dateRange.start);
        const endDate = new Date(dateRange.end);

        // Date range filter
        if (createdAt < startDate || createdAt > endDate) {
          return false;
        }

        // Department filter (would need analytics data to fully implement)
        // Category filter (would need analytics data to fully implement)

        return true;
      });
    },

    getTotalResponsesInPeriod: () => {
      const filteredAnalytics = get().getFilteredAnalytics();
      return filteredAnalytics.reduce((total, analytic) => total + analytic.totalCompleted, 0);
    },

    getAverageCompletionRate: () => {
      const filteredAnalytics = get().getFilteredAnalytics();
      if (filteredAnalytics.length === 0) return 0;

      const totalRate = filteredAnalytics.reduce(
        (total, analytic) => total + analytic.completionRate,
        0
      );
      return totalRate / filteredAnalytics.length;
    },

    getSentimentTrends: () => {
      const { surveyAnalytics, dateRange } = get();
      if (!surveyAnalytics.data) return [];

      // This would typically process sentiment data over time
      // For now, returning mock trend data
      const trends: Array<{ date: string; sentiment: number }> = [];
      const startDate = new Date(dateRange.start);
      const endDate = new Date(dateRange.end);
      const daysDiff = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 3600 * 24));

      for (let i = 0; i <= daysDiff; i += Math.max(1, Math.floor(daysDiff / 10))) {
        const date = new Date(startDate);
        date.setDate(startDate.getDate() + i);
        trends.push({
          date: date.toISOString().split('T')[0],
          sentiment: 0.5 + Math.random() * 0.5 // Mock sentiment score
        });
      }

      return trends;
    }
  }))
);

// Selectors
export const selectDashboardStats = (state: AnalyticsStore) => state.dashboardStats;
export const selectSurveyAnalytics = (state: AnalyticsStore) => state.surveyAnalytics;
export const selectSelectedSurveyAnalytics = (state: AnalyticsStore) => state.selectedSurveyAnalytics;
export const selectSentimentAnalysis = (state: AnalyticsStore) => state.sentimentAnalysis;
export const selectEngagementRisk = (state: AnalyticsStore) => state.engagementRisk;
export const selectManagerRecommendations = (state: AnalyticsStore) => state.managerRecommendations;
export const selectDateRange = (state: AnalyticsStore) => state.dateRange;
export const selectDepartmentFilter = (state: AnalyticsStore) => state.departmentFilter;
export const selectCategoryFilter = (state: AnalyticsStore) => state.categoryFilter;

// Computed selectors
export const useFilteredAnalytics = () => useAnalyticsStore(state => state.getFilteredAnalytics());
export const useTotalResponsesInPeriod = () => useAnalyticsStore(state => state.getTotalResponsesInPeriod());
export const useAverageCompletionRate = () => useAnalyticsStore(state => state.getAverageCompletionRate());
export const useSentimentTrends = () => useAnalyticsStore(state => state.getSentimentTrends());