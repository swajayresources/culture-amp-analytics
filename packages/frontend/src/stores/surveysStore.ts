import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type { Survey, SurveyStatus, SurveyCategory, AsyncState, FilterOptions } from '@/types';

interface SurveysStore {
  // State
  surveys: AsyncState<Survey[]>;
  selectedSurvey: AsyncState<Survey>;
  filters: FilterOptions;
  sortBy: {
    field: keyof Survey;
    direction: 'asc' | 'desc';
  };
  pagination: {
    page: number;
    limit: number;
    total: number;
  };

  // Actions
  setSurveys: (surveys: Survey[]) => void;
  setSurveysLoading: (loading: boolean) => void;
  setSurveysError: (error: string | null) => void;
  addSurvey: (survey: Survey) => void;
  updateSurvey: (surveyId: string, updates: Partial<Survey>) => void;
  deleteSurvey: (surveyId: string) => void;
  setSelectedSurvey: (survey: Survey | null) => void;
  setSelectedSurveyLoading: (loading: boolean) => void;
  setSelectedSurveyError: (error: string | null) => void;
  setFilters: (filters: Partial<FilterOptions>) => void;
  clearFilters: () => void;
  setSortBy: (field: keyof Survey, direction: 'asc' | 'desc') => void;
  setPagination: (pagination: Partial<SurveysStore['pagination']>) => void;

  // Computed properties
  getFilteredSurveys: () => Survey[];
  getSurveysByStatus: (status: SurveyStatus) => Survey[];
  getSurveysByCategory: (category: SurveyCategory) => Survey[];
  getSurveyById: (id: string) => Survey | undefined;
}

export const useSurveysStore = create<SurveysStore>()(
  immer((set, get) => ({
    // Initial state
    surveys: {
      data: null,
      loading: false,
      error: null
    },
    selectedSurvey: {
      data: null,
      loading: false,
      error: null
    },
    filters: {},
    sortBy: {
      field: 'createdAt',
      direction: 'desc'
    },
    pagination: {
      page: 1,
      limit: 20,
      total: 0
    },

    // Actions
    setSurveys: (surveys: Survey[]) => {
      set((state) => {
        state.surveys.data = surveys;
        state.surveys.loading = false;
        state.surveys.error = null;
        state.pagination.total = surveys.length;
      });
    },

    setSurveysLoading: (loading: boolean) => {
      set((state) => {
        state.surveys.loading = loading;
        if (loading) {
          state.surveys.error = null;
        }
      });
    },

    setSurveysError: (error: string | null) => {
      set((state) => {
        state.surveys.error = error;
        state.surveys.loading = false;
      });
    },

    addSurvey: (survey: Survey) => {
      set((state) => {
        if (state.surveys.data) {
          state.surveys.data.unshift(survey);
          state.pagination.total += 1;
        }
      });
    },

    updateSurvey: (surveyId: string, updates: Partial<Survey>) => {
      set((state) => {
        if (state.surveys.data) {
          const index = state.surveys.data.findIndex(s => s.id === surveyId);
          if (index !== -1) {
            state.surveys.data[index] = { ...state.surveys.data[index], ...updates };
          }
        }

        if (state.selectedSurvey.data?.id === surveyId) {
          state.selectedSurvey.data = { ...state.selectedSurvey.data, ...updates };
        }
      });
    },

    deleteSurvey: (surveyId: string) => {
      set((state) => {
        if (state.surveys.data) {
          state.surveys.data = state.surveys.data.filter(s => s.id !== surveyId);
          state.pagination.total -= 1;
        }

        if (state.selectedSurvey.data?.id === surveyId) {
          state.selectedSurvey.data = null;
        }
      });
    },

    setSelectedSurvey: (survey: Survey | null) => {
      set((state) => {
        state.selectedSurvey.data = survey;
        state.selectedSurvey.loading = false;
        state.selectedSurvey.error = null;
      });
    },

    setSelectedSurveyLoading: (loading: boolean) => {
      set((state) => {
        state.selectedSurvey.loading = loading;
        if (loading) {
          state.selectedSurvey.error = null;
        }
      });
    },

    setSelectedSurveyError: (error: string | null) => {
      set((state) => {
        state.selectedSurvey.error = error;
        state.selectedSurvey.loading = false;
      });
    },

    setFilters: (newFilters: Partial<FilterOptions>) => {
      set((state) => {
        state.filters = { ...state.filters, ...newFilters };
        state.pagination.page = 1; // Reset to first page when filtering
      });
    },

    clearFilters: () => {
      set((state) => {
        state.filters = {};
        state.pagination.page = 1;
      });
    },

    setSortBy: (field: keyof Survey, direction: 'asc' | 'desc') => {
      set((state) => {
        state.sortBy = { field, direction };
      });
    },

    setPagination: (newPagination: Partial<SurveysStore['pagination']>) => {
      set((state) => {
        state.pagination = { ...state.pagination, ...newPagination };
      });
    },

    // Computed properties
    getFilteredSurveys: () => {
      const { surveys, filters, sortBy } = get();
      if (!surveys.data) return [];

      let filtered = [...surveys.data];

      // Apply filters
      if (filters.departments?.length) {
        filtered = filtered.filter(survey =>
          survey.departmentId && filters.departments!.includes(survey.departmentId)
        );
      }

      if (filters.surveyCategories?.length) {
        filtered = filtered.filter(survey =>
          filters.surveyCategories!.includes(survey.category)
        );
      }

      if (filters.status?.length) {
        filtered = filtered.filter(survey =>
          filters.status!.includes(survey.status)
        );
      }

      if (filters.dateRange) {
        const { start, end } = filters.dateRange;
        filtered = filtered.filter(survey => {
          const createdAt = new Date(survey.createdAt);
          const startDate = new Date(start);
          const endDate = new Date(end);
          return createdAt >= startDate && createdAt <= endDate;
        });
      }

      // Apply sorting
      filtered.sort((a, b) => {
        const aValue = a[sortBy.field];
        const bValue = b[sortBy.field];

        if (aValue < bValue) return sortBy.direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return sortBy.direction === 'asc' ? 1 : -1;
        return 0;
      });

      return filtered;
    },

    getSurveysByStatus: (status: SurveyStatus) => {
      const { surveys } = get();
      if (!surveys.data) return [];
      return surveys.data.filter(survey => survey.status === status);
    },

    getSurveysByCategory: (category: SurveyCategory) => {
      const { surveys } = get();
      if (!surveys.data) return [];
      return surveys.data.filter(survey => survey.category === category);
    },

    getSurveyById: (id: string) => {
      const { surveys } = get();
      if (!surveys.data) return undefined;
      return surveys.data.find(survey => survey.id === id);
    }
  }))
);

// Selectors
export const selectSurveys = (state: SurveysStore) => state.surveys;
export const selectSelectedSurvey = (state: SurveysStore) => state.selectedSurvey;
export const selectFilters = (state: SurveysStore) => state.filters;
export const selectSortBy = (state: SurveysStore) => state.sortBy;
export const selectPagination = (state: SurveysStore) => state.pagination;

// Computed selectors
export const useFilteredSurveys = () => useSurveysStore(state => state.getFilteredSurveys());
export const useSurveysByStatus = (status: SurveyStatus) =>
  useSurveysStore(state => state.getSurveysByStatus(status));
export const useSurveysByCategory = (category: SurveyCategory) =>
  useSurveysStore(state => state.getSurveysByCategory(category));
export const useSurveyById = (id: string) =>
  useSurveysStore(state => state.getSurveyById(id));