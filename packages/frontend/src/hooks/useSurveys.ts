import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useApiQuery, useApiMutation, usePaginatedQuery } from './useApi';
import { useSurveysStore } from '@/stores';
import type { Survey, SurveyDefinition, SurveyResponse, ApiResponse, PaginatedResponse } from '@/types';

// Query keys
const SURVEYS_KEYS = {
  all: ['surveys'] as const,
  lists: () => [...SURVEYS_KEYS.all, 'list'] as const,
  list: (filters: any) => [...SURVEYS_KEYS.lists(), filters] as const,
  details: () => [...SURVEYS_KEYS.all, 'detail'] as const,
  detail: (id: string) => [...SURVEYS_KEYS.details(), id] as const,
  responses: (surveyId: string) => [...SURVEYS_KEYS.all, 'responses', surveyId] as const,
  analytics: (surveyId: string) => [...SURVEYS_KEYS.all, 'analytics', surveyId] as const
};

export function useSurveys(page = 1, limit = 20, filters?: any) {
  const store = useSurveysStore();

  const query = usePaginatedQuery<Survey>(
    SURVEYS_KEYS.list(filters),
    '/surveys',
    page,
    limit,
    filters,
    {
      onSuccess: (data) => {
        if (data.data) {
          store.setSurveys(data.data);
        }
      },
      onError: (error) => {
        store.setSurveysError(error.message);
      }
    }
  );

  // Update store loading state
  if (query.isLoading !== store.surveys.loading) {
    store.setSurveysLoading(query.isLoading);
  }

  return {
    surveys: query.data?.data || [],
    pagination: query.data?.pagination,
    isLoading: query.isLoading,
    error: query.error?.message || null,
    refetch: query.refetch
  };
}

export function useSurvey(surveyId: string) {
  const store = useSurveysStore();

  const query = useApiQuery<ApiResponse<Survey>>(
    SURVEYS_KEYS.detail(surveyId),
    `/surveys/${surveyId}`,
    {},
    {
      enabled: !!surveyId,
      onSuccess: (data) => {
        if (data.data) {
          store.setSelectedSurvey(data.data);
        }
      },
      onError: (error) => {
        store.setSelectedSurveyError(error.message);
      }
    }
  );

  // Update store loading state
  if (query.isLoading !== store.selectedSurvey.loading) {
    store.setSelectedSurveyLoading(query.isLoading);
  }

  return {
    survey: query.data?.data || null,
    isLoading: query.isLoading,
    error: query.error?.message || null,
    refetch: query.refetch
  };
}

export function useCreateSurvey() {
  const store = useSurveysStore();
  const queryClient = useQueryClient();

  return useApiMutation<ApiResponse<Survey>, Partial<Survey>>(
    '/surveys',
    'POST',
    {
      onSuccess: (data, variables) => {
        if (data.data) {
          store.addSurvey(data.data);
        }
        queryClient.invalidateQueries({ queryKey: SURVEYS_KEYS.lists() });
      },
      invalidateQueries: [SURVEYS_KEYS.lists()],
      successMessage: 'Survey created successfully'
    }
  );
}

export function useUpdateSurvey(surveyId: string) {
  const store = useSurveysStore();
  const queryClient = useQueryClient();

  return useApiMutation<ApiResponse<Survey>, Partial<Survey>>(
    `/surveys/${surveyId}`,
    'PUT',
    {
      onSuccess: (data, variables) => {
        if (data.data) {
          store.updateSurvey(surveyId, data.data);
        }
      },
      invalidateQueries: [
        SURVEYS_KEYS.lists(),
        SURVEYS_KEYS.detail(surveyId)
      ],
      successMessage: 'Survey updated successfully'
    }
  );
}

export function useDeleteSurvey() {
  const store = useSurveysStore();
  const queryClient = useQueryClient();

  return useApiMutation<ApiResponse, string>(
    '/surveys',
    'DELETE',
    {
      mutationFn: (surveyId: string) => {
        // Override the default URL to include the ID
        return queryClient.getQueryClient().getMutationCache()
          .build(queryClient, {
            mutationFn: () => fetch(`/api/surveys/${surveyId}`, { method: 'DELETE' })
          });
      },
      onSuccess: (data, surveyId) => {
        store.deleteSurvey(surveyId);
      },
      invalidateQueries: [SURVEYS_KEYS.lists()],
      successMessage: 'Survey deleted successfully'
    }
  );
}

export function useSurveyResponses(surveyId: string, page = 1, limit = 20) {
  return usePaginatedQuery<SurveyResponse>(
    SURVEYS_KEYS.responses(surveyId),
    `/surveys/${surveyId}/responses`,
    page,
    limit,
    {},
    {
      enabled: !!surveyId
    }
  );
}

export function useSurveyAnalytics(surveyId: string) {
  return useApiQuery(
    SURVEYS_KEYS.analytics(surveyId),
    `/analytics/surveys/${surveyId}`,
    {},
    {
      enabled: !!surveyId,
      staleTime: 2 * 60 * 1000 // 2 minutes - analytics don't change frequently
    }
  );
}

export function usePublishSurvey(surveyId: string) {
  const store = useSurveysStore();

  return useApiMutation<ApiResponse<Survey>>(
    `/surveys/${surveyId}/publish`,
    'POST',
    {
      onSuccess: (data) => {
        if (data.data) {
          store.updateSurvey(surveyId, { status: 'ACTIVE' });
        }
      },
      invalidateQueries: [
        SURVEYS_KEYS.lists(),
        SURVEYS_KEYS.detail(surveyId)
      ],
      successMessage: 'Survey published successfully'
    }
  );
}

export function usePauseSurvey(surveyId: string) {
  const store = useSurveysStore();

  return useApiMutation<ApiResponse<Survey>>(
    `/surveys/${surveyId}/pause`,
    'POST',
    {
      onSuccess: (data) => {
        if (data.data) {
          store.updateSurvey(surveyId, { status: 'PAUSED' });
        }
      },
      invalidateQueries: [
        SURVEYS_KEYS.lists(),
        SURVEYS_KEYS.detail(surveyId)
      ],
      successMessage: 'Survey paused successfully'
    }
  );
}

export function useCompleteSurvey(surveyId: string) {
  const store = useSurveysStore();

  return useApiMutation<ApiResponse<Survey>>(
    `/surveys/${surveyId}/complete`,
    'POST',
    {
      onSuccess: (data) => {
        if (data.data) {
          store.updateSurvey(surveyId, { status: 'COMPLETED' });
        }
      },
      invalidateQueries: [
        SURVEYS_KEYS.lists(),
        SURVEYS_KEYS.detail(surveyId)
      ],
      successMessage: 'Survey completed successfully'
    }
  );
}

export function useDuplicateSurvey() {
  const store = useSurveysStore();
  const queryClient = useQueryClient();

  return useApiMutation<ApiResponse<Survey>, { surveyId: string; title: string }>(
    '/surveys/duplicate',
    'POST',
    {
      mutationFn: ({ surveyId, title }) =>
        queryClient.getQueryClient().getMutationCache()
          .build(queryClient, {
            mutationFn: () => fetch(`/api/surveys/${surveyId}/duplicate`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ title })
            })
          }),
      onSuccess: (data) => {
        if (data.data) {
          store.addSurvey(data.data);
        }
      },
      invalidateQueries: [SURVEYS_KEYS.lists()],
      successMessage: 'Survey duplicated successfully'
    }
  );
}

export function useSurveyTemplates() {
  return useApiQuery<ApiResponse<Survey[]>>(
    ['survey-templates'],
    '/surveys/templates',
    {},
    {
      staleTime: 10 * 60 * 1000 // 10 minutes - templates don't change often
    }
  );
}

export function useCreateSurveyFromTemplate() {
  const store = useSurveysStore();

  return useApiMutation<ApiResponse<Survey>, { templateId: string; title: string; description?: string }>(
    '/surveys/from-template',
    'POST',
    {
      onSuccess: (data) => {
        if (data.data) {
          store.addSurvey(data.data);
        }
      },
      invalidateQueries: [SURVEYS_KEYS.lists()],
      successMessage: 'Survey created from template successfully'
    }
  );
}

// Custom hook for survey form validation
export function useSurveyValidation() {
  const validateSurvey = useCallback((survey: Partial<Survey>): string[] => {
    const errors: string[] = [];

    if (!survey.title?.trim()) {
      errors.push('Survey title is required');
    }

    if (!survey.surveyData?.pages?.length) {
      errors.push('Survey must have at least one page');
    }

    if (survey.surveyData?.pages) {
      survey.surveyData.pages.forEach((page, pageIndex) => {
        if (!page.elements?.length) {
          errors.push(`Page ${pageIndex + 1} must have at least one question`);
        }

        page.elements?.forEach((element, elementIndex) => {
          if (!element.title?.trim()) {
            errors.push(`Question ${elementIndex + 1} on page ${pageIndex + 1} must have a title`);
          }

          if (element.type === 'radiogroup' || element.type === 'checkbox' || element.type === 'dropdown') {
            if (!element.choices?.length) {
              errors.push(`Question "${element.title}" must have at least one choice`);
            }
          }
        });
      });
    }

    if (survey.startDate && survey.endDate) {
      const startDate = new Date(survey.startDate);
      const endDate = new Date(survey.endDate);

      if (endDate <= startDate) {
        errors.push('End date must be after start date');
      }

      if (startDate < new Date()) {
        errors.push('Start date cannot be in the past');
      }
    }

    return errors;
  }, []);

  const validateSurveyData = useCallback((surveyData: SurveyDefinition): string[] => {
    const errors: string[] = [];

    if (!surveyData.pages?.length) {
      errors.push('Survey must have at least one page');
      return errors;
    }

    surveyData.pages.forEach((page, pageIndex) => {
      if (!page.elements?.length) {
        errors.push(`Page ${pageIndex + 1} must have at least one element`);
      }

      page.elements?.forEach((element, elementIndex) => {
        if (!element.name?.trim()) {
          errors.push(`Element ${elementIndex + 1} on page ${pageIndex + 1} must have a name`);
        }

        if (!element.title?.trim()) {
          errors.push(`Element ${elementIndex + 1} on page ${pageIndex + 1} must have a title`);
        }
      });
    });

    return errors;
  }, []);

  return {
    validateSurvey,
    validateSurveyData
  };
}

// Export query keys for external use
export { SURVEYS_KEYS };