// Export all custom hooks
export * from './useApi';
export * from './useSurveys';
export * from './useAnalytics';
export * from './useWebSocket';

// Re-export commonly used hooks
export {
  useApi,
  useApiQuery,
  useApiMutation,
  usePaginatedQuery,
  useInfiniteApiQuery,
  useFileUpload,
  useDebounceQuery
} from './useApi';

export {
  useSurveys,
  useSurvey,
  useCreateSurvey,
  useUpdateSurvey,
  useDeleteSurvey,
  useSurveyResponses,
  useSurveyAnalytics,
  usePublishSurvey,
  usePauseSurvey,
  useCompleteSurvey,
  useDuplicateSurvey,
  useSurveyTemplates,
  useCreateSurveyFromTemplate,
  useSurveyValidation,
  SURVEYS_KEYS
} from './useSurveys';

export {
  useDashboardStats,
  useSurveyAnalytics as useAnalyticsSurveyData,
  useSurveyAnalytics as useAnalyticsData,
  useSurveyTrends,
  useSentimentAnalysis,
  useEngagementRiskAssessment,
  useEngagementRiskAssessment as useEngagementRisks,
  useManagerRecommendations,
  useManagerRecommendations as useRecommendations,
  useAnalyzeSurvey,
  useResponseQualityAssessment,
  useExportAnalytics,
  useExportSurveyData,
  useExportSurveyData as useExportData,
  useAnalyticsCalculations,
  useAnalyticsRealTime,
  ANALYTICS_KEYS
} from './useAnalytics';

export {
  useWebSocket,
  useSurveyRealTime,
  useUserActivity,
  useRealtimeNotifications,
  useConnectionMonitor
} from './useWebSocket';