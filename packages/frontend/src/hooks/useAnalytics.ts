import { useCallback } from 'react';
import { useApiQuery, useApiMutation } from './useApi';
import { useAnalyticsStore } from '@/stores';
import type {
  DashboardStats,
  SurveyAnalytics,
  SentimentAnalysisResult,
  EngagementRiskAssessment,
  ManagerRecommendations,
  ApiResponse,
  AIAnalyticsRequest,
  ExportOptions
} from '@/types';

// Query keys
const ANALYTICS_KEYS = {
  all: ['analytics'] as const,
  dashboard: () => [...ANALYTICS_KEYS.all, 'dashboard'] as const,
  survey: (surveyId: string) => [...ANALYTICS_KEYS.all, 'survey', surveyId] as const,
  sentiment: (surveyId: string) => [...ANALYTICS_KEYS.all, 'sentiment', surveyId] as const,
  engagement: () => [...ANALYTICS_KEYS.all, 'engagement'] as const,
  recommendations: (departmentId?: string) => [...ANALYTICS_KEYS.all, 'recommendations', departmentId] as const,
  trends: (surveyId: string, period: string) => [...ANALYTICS_KEYS.all, 'trends', surveyId, period] as const
};

export function useDashboardStats(dateFrom?: string, dateTo?: string) {
  const store = useAnalyticsStore();

  const params = new URLSearchParams();
  if (dateFrom) params.append('dateFrom', dateFrom);
  if (dateTo) params.append('dateTo', dateTo);

  const query = useApiQuery<ApiResponse<DashboardStats>>(
    ANALYTICS_KEYS.dashboard(),
    `/analytics/dashboard?${params.toString()}`,
    {},
    {
      onSuccess: (data) => {
        if (data.data) {
          store.setDashboardStats(data.data);
        }
      },
      onError: (error) => {
        store.setDashboardStatsError(error.message);
      },
      staleTime: 5 * 60 * 1000 // 5 minutes
    }
  );

  // Update store loading state
  if (query.isLoading !== store.dashboardStats.loading) {
    store.setDashboardStatsLoading(query.isLoading);
  }

  return {
    stats: query.data?.data || null,
    isLoading: query.isLoading,
    error: query.error?.message || null,
    refetch: query.refetch
  };
}

export function useSurveyAnalytics(surveyId: string) {
  const store = useAnalyticsStore();

  const query = useApiQuery<ApiResponse<{ analytics: SurveyAnalytics }>>(
    ANALYTICS_KEYS.survey(surveyId),
    `/analytics/surveys/${surveyId}`,
    {},
    {
      enabled: !!surveyId,
      onSuccess: (data) => {
        if (data.data?.analytics) {
          store.setSurveyAnalytics(surveyId, data.data.analytics);
          store.setSelectedSurveyAnalytics(data.data.analytics);
        }
      },
      onError: (error) => {
        store.setSelectedSurveyAnalyticsError(error.message);
      },
      staleTime: 2 * 60 * 1000 // 2 minutes
    }
  );

  return {
    analytics: query.data?.data?.analytics || null,
    isLoading: query.isLoading,
    error: query.error?.message || null,
    refetch: query.refetch
  };
}

export function useSurveyTrends(surveyId: string, period: 'day' | 'week' | 'month' = 'day') {
  return useApiQuery<ApiResponse<{ trends: Array<{ period: string; responses: number }> }>>(
    ANALYTICS_KEYS.trends(surveyId, period),
    `/analytics/surveys/${surveyId}/trends?period=${period}`,
    {},
    {
      enabled: !!surveyId,
      staleTime: 5 * 60 * 1000 // 5 minutes
    }
  );
}

// AI Analytics Hooks
export function useSentimentAnalysis() {
  const store = useAnalyticsStore();

  const mutation = useApiMutation<ApiResponse<SentimentAnalysisResult>, AIAnalyticsRequest>(
    '/ai-analytics/sentiment',
    'POST',
    {
      onSuccess: (data) => {
        if (data.data) {
          store.setSentimentAnalysis(data.data);
        }
      },
      onError: (error) => {
        store.setSentimentAnalysisError(error.message);
      },
      showSuccessNotification: false // Don't show success notification for analysis
    }
  );

  // Update store loading state
  const isLoading = mutation.isPending;
  if (isLoading !== store.sentimentAnalysis.loading) {
    store.setSentimentAnalysisLoading(isLoading);
  }

  return {
    analyze: mutation.mutate,
    result: store.sentimentAnalysis.data,
    isLoading: mutation.isPending,
    error: mutation.error?.message || store.sentimentAnalysis.error,
    reset: mutation.reset
  };
}

export function useEngagementRiskAssessment() {
  const store = useAnalyticsStore();

  const mutation = useApiMutation<ApiResponse<EngagementRiskAssessment>, {
    departmentId?: string;
    timeframe?: '30d' | '90d';
  }>(
    '/analytics/engagement-risks',
    'GET', // This should be GET but we're using mutation for store integration
    {
      mutationFn: async (params) => {
        const queryParams = new URLSearchParams();
        if (params.departmentId) queryParams.append('departmentId', params.departmentId);
        if (params.timeframe) queryParams.append('timeframe', params.timeframe);

        const response = await fetch(`/api/analytics/engagement-risks?${queryParams.toString()}`);
        return response.json();
      },
      onSuccess: (data) => {
        if (data.data || data.riskLevel) { // Handle different response formats
          const riskData = data.data || data;
          store.setEngagementRisk(riskData as EngagementRiskAssessment);
        }
      },
      onError: (error) => {
        store.setEngagementRiskError(error.message);
      },
      showSuccessNotification: false
    }
  );

  return {
    assess: mutation.mutate,
    result: store.engagementRisk.data,
    isLoading: mutation.isPending,
    error: mutation.error?.message || store.engagementRisk.error,
    reset: mutation.reset
  };
}

export function useManagerRecommendations(departmentId?: string) {
  const store = useAnalyticsStore();

  const query = useApiQuery<ApiResponse<ManagerRecommendations>>(
    ANALYTICS_KEYS.recommendations(departmentId),
    `/analytics/manager-recommendations${departmentId ? `/${departmentId}` : ''}`,
    {},
    {
      enabled: true, // Always enabled, backend will handle user permissions
      onSuccess: (data) => {
        if (data.data || data.recommendations) { // Handle different response formats
          const recommendations = data.data || data;
          store.setManagerRecommendations(recommendations as ManagerRecommendations);
        }
      },
      onError: (error) => {
        store.setManagerRecommendationsError(error.message);
      },
      staleTime: 10 * 60 * 1000 // 10 minutes - recommendations don't change frequently
    }
  );

  return {
    recommendations: query.data?.data || query.data || store.managerRecommendations.data,
    isLoading: query.isLoading,
    error: query.error?.message || store.managerRecommendations.error,
    refetch: query.refetch
  };
}

// AI Analytics with specific analytics data
export function useAnalyzeSurvey() {
  return useApiMutation<ApiResponse<SentimentAnalysisResult>, {
    surveyId: string;
    responses: string[];
    organizationId: string;
  }>(
    '/ai-analytics/survey-insights',
    'POST',
    {
      successMessage: 'Survey analysis completed successfully'
    }
  );
}

export function useResponseQualityAssessment() {
  return useApiMutation<ApiResponse<{
    overallQuality: number;
    qualityDistribution: Record<string, number>;
    flaggedResponses: Array<{
      responseId: string;
      issues: string[];
      severity: 'low' | 'medium' | 'high';
    }>;
    recommendations: string[];
  }>, {
    surveyId: string;
    responses: Array<{
      id: string;
      responses: string[];
      completionTime?: number;
      metadata?: Record<string, any>;
    }>;
  }>(
    '/ai-analytics/response-quality',
    'POST',
    {
      showSuccessNotification: false
    }
  );
}

// Export and Reporting Hooks
export function useExportAnalytics() {
  return useApiMutation<ApiResponse<{ downloadUrl: string; filename: string }>, ExportOptions>(
    '/analytics/export',
    'POST',
    {
      onSuccess: (data) => {
        if (data.data?.downloadUrl) {
          // Trigger download
          const link = document.createElement('a');
          link.href = data.data.downloadUrl;
          link.download = data.data.filename;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        }
      },
      successMessage: 'Export completed successfully'
    }
  );
}

export function useExportSurveyData(surveyId: string) {
  return useApiMutation<ApiResponse<{ downloadUrl: string; filename: string }>, ExportOptions>(
    `/surveys/${surveyId}/export`,
    'POST',
    {
      onSuccess: (data) => {
        if (data.data?.downloadUrl) {
          const link = document.createElement('a');
          link.href = data.data.downloadUrl;
          link.download = data.data.filename;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        }
      },
      successMessage: 'Survey data exported successfully'
    }
  );
}

// Custom hook for analytics calculations
export function useAnalyticsCalculations() {
  const calculateCompletionRate = useCallback((totalInvited: number, totalCompleted: number): number => {
    if (totalInvited === 0) return 0;
    return Math.round((totalCompleted / totalInvited) * 100);
  }, []);

  const calculateEngagementScore = useCallback((analytics: SurveyAnalytics): number => {
    // Simple engagement score calculation
    const completionRate = analytics.completionRate || 0;
    const avgCompletionTime = analytics.averageCompletionTime || 0;

    // Score based on completion rate (70% weight) and reasonable completion time (30% weight)
    let timeScore = 100;
    if (avgCompletionTime > 0) {
      // Assuming 5-15 minutes is optimal completion time
      const optimalTime = 10 * 60 * 1000; // 10 minutes in milliseconds
      const timeDiff = Math.abs(avgCompletionTime - optimalTime);
      timeScore = Math.max(0, 100 - (timeDiff / optimalTime) * 100);
    }

    return Math.round((completionRate * 0.7) + (timeScore * 0.3));
  }, []);

  const calculateResponseTrend = useCallback((
    current: number,
    previous: number
  ): { trend: 'up' | 'down' | 'neutral'; percentage: number } => {
    if (previous === 0) {
      return { trend: 'neutral', percentage: 0 };
    }

    const percentage = Math.round(((current - previous) / previous) * 100);
    const trend = percentage > 5 ? 'up' : percentage < -5 ? 'down' : 'neutral';

    return { trend, percentage: Math.abs(percentage) };
  }, []);

  const getSentimentColor = useCallback((sentiment: 'positive' | 'neutral' | 'negative'): string => {
    switch (sentiment) {
      case 'positive':
        return 'text-green-600';
      case 'negative':
        return 'text-red-600';
      default:
        return 'text-yellow-600';
    }
  }, []);

  const getRiskLevelColor = useCallback((riskLevel: 'low' | 'medium' | 'high' | 'unknown'): string => {
    switch (riskLevel) {
      case 'low':
        return 'text-green-600';
      case 'medium':
        return 'text-yellow-600';
      case 'high':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  }, []);

  const formatSentimentScore = useCallback((score: number): string => {
    return `${Math.round(score * 100)}%`;
  }, []);

  return {
    calculateCompletionRate,
    calculateEngagementScore,
    calculateResponseTrend,
    getSentimentColor,
    getRiskLevelColor,
    formatSentimentScore
  };
}

// Hook for real-time analytics updates
export function useAnalyticsRealTime(surveyId?: string) {
  const store = useAnalyticsStore();

  const subscribeToUpdates = useCallback((callback: (data: any) => void) => {
    // This would integrate with WebSocket for real-time updates
    // For now, we'll use polling as a fallback
    const interval = setInterval(async () => {
      try {
        if (surveyId) {
          const response = await fetch(`/api/analytics/surveys/${surveyId}`);
          const data = await response.json();
          if (data.data?.analytics) {
            store.setSurveyAnalytics(surveyId, data.data.analytics);
            callback(data.data.analytics);
          }
        } else {
          const response = await fetch('/api/analytics/dashboard');
          const data = await response.json();
          if (data.data) {
            store.setDashboardStats(data.data);
            callback(data.data);
          }
        }
      } catch (error) {
        console.error('Failed to fetch real-time analytics:', error);
      }
    }, 30000); // Update every 30 seconds

    return () => clearInterval(interval);
  }, [surveyId, store]);

  return {
    subscribeToUpdates
  };
}

// Export query keys for external use
export { ANALYTICS_KEYS };