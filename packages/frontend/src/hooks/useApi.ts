import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient, QueryKey } from '@tanstack/react-query';
import axios, { AxiosError, AxiosRequestConfig, AxiosResponse } from 'axios';
import { useAuthStore, useNotification } from '@/stores';
import { API_BASE_URL, API_TIMEOUT } from '@/lib/constants';
import type { ApiResponse, PaginatedResponse } from '@/types';

// Create axios instance with default config
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: API_TIMEOUT,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor to add auth token
apiClient.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().token;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle auth errors
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      useAuthStore.getState().logout();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Generic API hook
export function useApi() {
  const notification = useNotification();

  const request = useCallback(
    async <T = any>(config: AxiosRequestConfig): Promise<T> => {
      try {
        const response: AxiosResponse<T> = await apiClient(config);
        return response.data;
      } catch (error) {
        const axiosError = error as AxiosError<ApiResponse>;
        const message = axiosError.response?.data?.message || axiosError.message || 'An error occurred';

        // Only show notification for non-query errors (mutations)
        if (config.method && config.method.toLowerCase() !== 'get') {
          notification.error('Request Failed', message);
        }

        throw new Error(message);
      }
    },
    [notification]
  );

  const get = useCallback(
    <T = any>(url: string, config?: AxiosRequestConfig): Promise<T> =>
      request<T>({ ...config, method: 'GET', url }),
    [request]
  );

  const post = useCallback(
    <T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> =>
      request<T>({ ...config, method: 'POST', url, data }),
    [request]
  );

  const put = useCallback(
    <T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> =>
      request<T>({ ...config, method: 'PUT', url, data }),
    [request]
  );

  const patch = useCallback(
    <T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> =>
      request<T>({ ...config, method: 'PATCH', url, data }),
    [request]
  );

  const del = useCallback(
    <T = any>(url: string, config?: AxiosRequestConfig): Promise<T> =>
      request<T>({ ...config, method: 'DELETE', url }),
    [request]
  );

  return {
    request,
    get,
    post,
    put,
    patch,
    delete: del
  };
}

// Generic query hook
export function useApiQuery<T = any>(
  key: QueryKey,
  url: string,
  config?: AxiosRequestConfig,
  options?: {
    enabled?: boolean;
    staleTime?: number;
    cacheTime?: number;
    refetchOnWindowFocus?: boolean;
    retry?: number | boolean;
    onSuccess?: (data: T) => void;
    onError?: (error: Error) => void;
  }
) {
  const { get } = useApi();

  return useQuery({
    queryKey: key,
    queryFn: () => get<T>(url, config),
    staleTime: 5 * 60 * 1000, // 5 minutes
    cacheTime: 10 * 60 * 1000, // 10 minutes
    refetchOnWindowFocus: false,
    retry: 1,
    ...options
  });
}

// Generic mutation hook
export function useApiMutation<T = any, D = any>(
  url: string,
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE' = 'POST',
  options?: {
    onSuccess?: (data: T, variables: D) => void;
    onError?: (error: Error, variables: D) => void;
    onSettled?: (data: T | undefined, error: Error | null, variables: D) => void;
    invalidateQueries?: QueryKey[];
    showSuccessNotification?: boolean;
    successMessage?: string;
  }
) {
  const { post, put, patch, delete: del } = useApi();
  const queryClient = useQueryClient();
  const notification = useNotification();

  const methodMap = {
    POST: post,
    PUT: put,
    PATCH: patch,
    DELETE: del
  };

  return useMutation({
    mutationFn: (data: D) => {
      const apiMethod = methodMap[method];
      return method === 'DELETE'
        ? apiMethod<T>(url)
        : apiMethod<T>(url, data);
    },
    onSuccess: (data, variables) => {
      // Invalidate queries
      if (options?.invalidateQueries) {
        options.invalidateQueries.forEach(queryKey => {
          queryClient.invalidateQueries({ queryKey });
        });
      }

      // Show success notification
      if (options?.showSuccessNotification !== false) {
        const message = options?.successMessage || 'Operation completed successfully';
        notification.success('Success', message);
      }

      options?.onSuccess?.(data, variables);
    },
    onError: (error, variables) => {
      options?.onError?.(error, variables);
    },
    onSettled: options?.onSettled
  });
}

// Paginated query hook
export function usePaginatedQuery<T = any>(
  key: QueryKey,
  url: string,
  page: number = 1,
  limit: number = 20,
  filters?: Record<string, any>,
  options?: {
    enabled?: boolean;
    keepPreviousData?: boolean;
    onSuccess?: (data: PaginatedResponse<T>) => void;
    onError?: (error: Error) => void;
  }
) {
  const { get } = useApi();

  const queryParams = new URLSearchParams({
    page: page.toString(),
    limit: limit.toString(),
    ...filters
  });

  return useQuery({
    queryKey: [...key, page, limit, filters],
    queryFn: () => get<PaginatedResponse<T>>(`${url}?${queryParams.toString()}`),
    staleTime: 2 * 60 * 1000, // 2 minutes
    cacheTime: 5 * 60 * 1000, // 5 minutes
    keepPreviousData: true,
    refetchOnWindowFocus: false,
    retry: 1,
    ...options
  });
}

// Infinite query hook for loading more data
export function useInfiniteApiQuery<T = any>(
  key: QueryKey,
  url: string,
  limit: number = 20,
  filters?: Record<string, any>,
  options?: {
    enabled?: boolean;
    onSuccess?: (data: any) => void;
    onError?: (error: Error) => void;
  }
) {
  const { get } = useApi();

  return useQuery({
    queryKey: [...key, 'infinite', limit, filters],
    queryFn: async ({ pageParam = 1 }) => {
      const queryParams = new URLSearchParams({
        page: pageParam.toString(),
        limit: limit.toString(),
        ...filters
      });
      return get<PaginatedResponse<T>>(`${url}?${queryParams.toString()}`);
    },
    getNextPageParam: (lastPage: PaginatedResponse<T>) => {
      const { pagination } = lastPage;
      return pagination.page < pagination.totalPages
        ? pagination.page + 1
        : undefined;
    },
    staleTime: 2 * 60 * 1000,
    cacheTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 1,
    ...options
  } as any); // Type assertion needed for infinite query
}

// File upload hook
export function useFileUpload(
  url: string,
  options?: {
    onProgress?: (progress: number) => void;
    onSuccess?: (data: any) => void;
    onError?: (error: Error) => void;
    maxFileSize?: number;
    acceptedTypes?: string[];
  }
) {
  const [progress, setProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const notification = useNotification();

  const upload = useCallback(
    async (file: File) => {
      // Validate file size
      if (options?.maxFileSize && file.size > options.maxFileSize) {
        const error = new Error(`File size must be less than ${options.maxFileSize / 1024 / 1024}MB`);
        notification.error('Upload Failed', error.message);
        options?.onError?.(error);
        return;
      }

      // Validate file type
      if (options?.acceptedTypes && !options.acceptedTypes.includes(file.type)) {
        const error = new Error(`File type ${file.type} is not supported`);
        notification.error('Upload Failed', error.message);
        options?.onError?.(error);
        return;
      }

      setIsUploading(true);
      setProgress(0);

      try {
        const formData = new FormData();
        formData.append('file', file);

        const token = useAuthStore.getState().token;
        const response = await axios.post(
          `${API_BASE_URL}${url}`,
          formData,
          {
            headers: {
              'Content-Type': 'multipart/form-data',
              ...(token && { Authorization: `Bearer ${token}` })
            },
            onUploadProgress: (progressEvent) => {
              if (progressEvent.total) {
                const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                setProgress(progress);
                options?.onProgress?.(progress);
              }
            },
            timeout: 120000 // 2 minutes for uploads
          }
        );

        notification.success('Upload Complete', 'File uploaded successfully');
        options?.onSuccess?.(response.data);
        return response.data;
      } catch (error) {
        const axiosError = error as AxiosError<ApiResponse>;
        const message = axiosError.response?.data?.message || 'Upload failed';
        notification.error('Upload Failed', message);
        const uploadError = new Error(message);
        options?.onError?.(uploadError);
        throw uploadError;
      } finally {
        setIsUploading(false);
        setProgress(0);
      }
    },
    [url, options, notification]
  );

  return {
    upload,
    isUploading,
    progress
  };
}

// Debounced search hook
export function useDebounceQuery<T = any>(
  key: QueryKey,
  url: string,
  searchTerm: string,
  delay: number = 500,
  options?: {
    enabled?: boolean;
    minLength?: number;
    onSuccess?: (data: T) => void;
    onError?: (error: Error) => void;
  }
) {
  const { get } = useApi();
  const [debouncedTerm, setDebouncedTerm] = useState(searchTerm);

  // Debounce the search term
  useState(() => {
    const timer = setTimeout(() => {
      setDebouncedTerm(searchTerm);
    }, delay);

    return () => clearTimeout(timer);
  }, [searchTerm, delay]);

  const enabled = options?.enabled !== false &&
    debouncedTerm.length >= (options?.minLength || 1);

  return useQuery({
    queryKey: [...key, debouncedTerm],
    queryFn: () => get<T>(`${url}?q=${encodeURIComponent(debouncedTerm)}`),
    enabled,
    staleTime: 2 * 60 * 1000,
    cacheTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 1,
    ...options
  });
}

export { apiClient };