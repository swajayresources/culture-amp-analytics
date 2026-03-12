// Export all stores
export * from './authStore';
export * from './surveysStore';
export * from './analyticsStore';
export * from './uiStore';

// Export specific hooks and utilities
export {
  useAuthStore,
  selectUser,
  selectToken,
  selectIsAuthenticated,
  selectIsLoading,
  selectUserRole,
  selectUserDepartment,
  hasRole,
  hasMinimumRole
} from './authStore';

export {
  useSurveysStore,
  selectSurveys,
  selectSelectedSurvey,
  selectFilters,
  selectSortBy,
  selectPagination,
  useFilteredSurveys,
  useSurveysByStatus,
  useSurveysByCategory,
  useSurveyById
} from './surveysStore';

export {
  useAnalyticsStore,
  selectDashboardStats,
  selectSurveyAnalytics,
  selectSelectedSurveyAnalytics,
  selectSentimentAnalysis,
  selectEngagementRisk,
  selectManagerRecommendations,
  selectDateRange,
  selectDepartmentFilter,
  selectCategoryFilter,
  useFilteredAnalytics,
  useTotalResponsesInPeriod,
  useAverageCompletionRate,
  useSentimentTrends
} from './analyticsStore';

export {
  useUIStore,
  selectSidebarCollapsed,
  selectSidebarWidth,
  selectTheme,
  selectModals,
  selectGlobalLoading,
  selectLoadingStates,
  selectNotifications,
  selectTablePreferences,
  selectFilterPanelOpen,
  useModal,
  useLoading,
  useNotification
} from './uiStore';

// Re-export connection monitoring from hooks for convenience
export { useConnectionMonitor } from '@/hooks/useWebSocket';