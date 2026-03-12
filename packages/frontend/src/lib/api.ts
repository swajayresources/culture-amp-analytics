import { AuthState, User } from '@/types/auth';
import { AnalyticsData, Survey, SurveyResponse } from '@/types';

// API Configuration
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
const WS_BASE_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:3001';

// Error classes
export class APIError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
    public details?: any
  ) {
    super(message);
    this.name = 'APIError';
  }
}

export class AuthenticationError extends APIError {
  constructor(message: string = 'Authentication required') {
    super(message, 401, 'AUTHENTICATION_ERROR');
    this.name = 'AuthenticationError';
  }
}

export class ValidationError extends APIError {
  constructor(message: string, details?: any) {
    super(message, 400, 'VALIDATION_ERROR', details);
    this.name = 'ValidationError';
  }
}

// Request configuration
interface RequestConfig extends RequestInit {
  timeout?: number;
  retry?: number;
  requireAuth?: boolean;
}

class APIClient {
  private baseURL: string;
  private defaultTimeout: number = 10000;
  private maxRetries: number = 3;

  constructor(baseURL: string) {
    this.baseURL = baseURL;
  }

  // Get auth token from storage
  private getAuthToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('auth_token');
  }

  // Set auth token
  private setAuthToken(token: string): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem('auth_token', token);
  }

  // Remove auth token
  private removeAuthToken(): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem('auth_token');
  }

  // Build request headers
  private buildHeaders(config?: RequestConfig): HeadersInit {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };

    const token = this.getAuthToken();
    if (token && (config?.requireAuth !== false)) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    return headers;
  }

  // Handle fetch with timeout
  private async fetchWithTimeout(
    url: string,
    options: RequestInit,
    timeout: number
  ): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
      });
      return response;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  // Handle API response
  private async handleResponse<T>(response: Response): Promise<T> {
    const contentType = response.headers.get('content-type');
    const isJSON = contentType?.includes('application/json');

    let data: any;
    try {
      data = isJSON ? await response.json() : await response.text();
    } catch (error) {
      throw new APIError('Invalid response format', response.status);
    }

    if (!response.ok) {
      // Handle specific error cases
      switch (response.status) {
        case 401:
          this.removeAuthToken();
          throw new AuthenticationError(data.message || 'Authentication required');
        case 400:
          throw new ValidationError(data.message || 'Validation failed', data.details);
        case 403:
          throw new APIError(data.message || 'Forbidden', response.status, 'FORBIDDEN');
        case 404:
          throw new APIError(data.message || 'Not found', response.status, 'NOT_FOUND');
        case 429:
          throw new APIError(data.message || 'Rate limit exceeded', response.status, 'RATE_LIMITED');
        case 500:
          throw new APIError(data.message || 'Internal server error', response.status, 'SERVER_ERROR');
        default:
          throw new APIError(
            data.message || `Request failed with status ${response.status}`,
            response.status
          );
      }
    }

    return data;
  }

  // Main request method with retry logic
  private async request<T>(
    endpoint: string,
    config: RequestConfig = {}
  ): Promise<T> {
    const {
      timeout = this.defaultTimeout,
      retry = this.maxRetries,
      requireAuth = true,
      ...fetchConfig
    } = config;

    const url = `${this.baseURL}${endpoint}`;
    const headers = this.buildHeaders(config);

    const requestConfig: RequestInit = {
      ...fetchConfig,
      headers: { ...headers, ...fetchConfig.headers },
    };

    let lastError: Error;

    for (let attempt = 1; attempt <= retry; attempt++) {
      try {
        const response = await this.fetchWithTimeout(url, requestConfig, timeout);
        return await this.handleResponse<T>(response);
      } catch (error) {
        lastError = error as Error;

        // Don't retry on authentication or validation errors
        if (error instanceof AuthenticationError || error instanceof ValidationError) {
          throw error;
        }

        // Don't retry if this is the last attempt
        if (attempt === retry) {
          throw error;
        }

        // Exponential backoff for retries
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt - 1) * 1000));
      }
    }

    throw lastError!;
  }

  // HTTP methods
  async get<T>(endpoint: string, config?: RequestConfig): Promise<T> {
    return this.request<T>(endpoint, { ...config, method: 'GET' });
  }

  async post<T>(endpoint: string, data?: any, config?: RequestConfig): Promise<T> {
    return this.request<T>(endpoint, {
      ...config,
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async put<T>(endpoint: string, data?: any, config?: RequestConfig): Promise<T> {
    return this.request<T>(endpoint, {
      ...config,
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async patch<T>(endpoint: string, data?: any, config?: RequestConfig): Promise<T> {
    return this.request<T>(endpoint, {
      ...config,
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async delete<T>(endpoint: string, config?: RequestConfig): Promise<T> {
    return this.request<T>(endpoint, { ...config, method: 'DELETE' });
  }

  // File upload with progress
  async upload<T>(
    endpoint: string,
    file: File,
    onProgress?: (progress: number) => void,
    config?: Omit<RequestConfig, 'body'>
  ): Promise<T> {
    const formData = new FormData();
    formData.append('file', file);

    const headers = this.buildHeaders(config);
    delete (headers as any)['Content-Type']; // Let browser set content-type for FormData

    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const url = `${this.baseURL}${endpoint}`;

      xhr.upload.addEventListener('progress', (event) => {
        if (event.lengthComputable && onProgress) {
          const progress = (event.loaded / event.total) * 100;
          onProgress(progress);
        }
      });

      xhr.addEventListener('load', async () => {
        try {
          const response = new Response(xhr.response, {
            status: xhr.status,
            statusText: xhr.statusText,
            headers: new Headers(xhr.getAllResponseHeaders().split('\r\n').reduce((acc, line) => {
              const [key, value] = line.split(': ');
              if (key && value) acc[key] = value;
              return acc;
            }, {} as Record<string, string>))
          });

          const data = await this.handleResponse<T>(response);
          resolve(data);
        } catch (error) {
          reject(error);
        }
      });

      xhr.addEventListener('error', () => {
        reject(new APIError('Upload failed', xhr.status));
      });

      xhr.addEventListener('timeout', () => {
        reject(new APIError('Upload timeout', 408));
      });

      xhr.open('POST', url);

      // Set headers
      Object.entries(headers).forEach(([key, value]) => {
        xhr.setRequestHeader(key, value as string);
      });

      xhr.timeout = config?.timeout || this.defaultTimeout;
      xhr.send(formData);
    });
  }

  // Authentication methods
  async login(credentials: { email: string; password: string }): Promise<AuthState> {
    const response = await this.post<{ token: string; user: User; expiresIn: number }>('/auth/login', credentials, {
      requireAuth: false
    });

    this.setAuthToken(response.token);

    return {
      isAuthenticated: true,
      user: response.user,
      token: response.token,
      expiresIn: response.expiresIn,
    };
  }

  async logout(): Promise<void> {
    try {
      await this.post('/auth/logout');
    } catch (error) {
      // Continue with logout even if server request fails
      console.warn('Logout request failed:', error);
    } finally {
      this.removeAuthToken();
    }
  }

  async refreshToken(): Promise<AuthState> {
    const response = await this.post<{ token: string; user: User; expiresIn: number }>('/auth/refresh');

    this.setAuthToken(response.token);

    return {
      isAuthenticated: true,
      user: response.user,
      token: response.token,
      expiresIn: response.expiresIn,
    };
  }

  async getProfile(): Promise<User> {
    return this.get<User>('/auth/profile');
  }

  // Survey methods
  async getSurveys(): Promise<Survey[]> {
    return this.get<Survey[]>('/surveys');
  }

  async getSurvey(id: string): Promise<Survey> {
    return this.get<Survey>(`/surveys/${id}`);
  }

  async createSurvey(survey: Omit<Survey, 'id' | 'createdAt' | 'updatedAt'>): Promise<Survey> {
    return this.post<Survey>('/surveys', survey);
  }

  async updateSurvey(id: string, survey: Partial<Survey>): Promise<Survey> {
    return this.put<Survey>(`/surveys/${id}`, survey);
  }

  async deleteSurvey(id: string): Promise<void> {
    return this.delete<void>(`/surveys/${id}`);
  }

  async publishSurvey(id: string): Promise<Survey> {
    return this.post<Survey>(`/surveys/${id}/publish`);
  }

  async unpublishSurvey(id: string): Promise<Survey> {
    return this.post<Survey>(`/surveys/${id}/unpublish`);
  }

  // Survey response methods
  async getSurveyResponses(surveyId: string, options?: {
    page?: number;
    limit?: number;
    status?: string;
  }): Promise<{ responses: SurveyResponse[]; total: number; page: number; limit: number }> {
    const params = new URLSearchParams();
    if (options?.page) params.set('page', options.page.toString());
    if (options?.limit) params.set('limit', options.limit.toString());
    if (options?.status) params.set('status', options.status);

    return this.get<{ responses: SurveyResponse[]; total: number; page: number; limit: number }>(
      `/surveys/${surveyId}/responses?${params.toString()}`
    );
  }

  async submitSurveyResponse(surveyId: string, response: Omit<SurveyResponse, 'id' | 'createdAt' | 'updatedAt'>): Promise<SurveyResponse> {
    return this.post<SurveyResponse>(`/surveys/${surveyId}/responses`, response);
  }

  async getSurveyResponse(surveyId: string, responseId: string): Promise<SurveyResponse> {
    return this.get<SurveyResponse>(`/surveys/${surveyId}/responses/${responseId}`);
  }

  // Analytics methods
  async getAnalytics(options?: {
    timeRange?: { start: string; end: string };
    department?: string;
    surveyId?: string;
  }): Promise<AnalyticsData> {
    const params = new URLSearchParams();
    if (options?.timeRange) {
      params.set('start', options.timeRange.start);
      params.set('end', options.timeRange.end);
    }
    if (options?.department) params.set('department', options.department);
    if (options?.surveyId) params.set('surveyId', options.surveyId);

    return this.get<AnalyticsData>(`/analytics?${params.toString()}`);
  }

  async getEngagementTrend(options?: {
    timeRange?: { start: string; end: string };
    department?: string;
    granularity?: 'daily' | 'weekly' | 'monthly';
  }): Promise<any[]> {
    const params = new URLSearchParams();
    if (options?.timeRange) {
      params.set('start', options.timeRange.start);
      params.set('end', options.timeRange.end);
    }
    if (options?.department) params.set('department', options.department);
    if (options?.granularity) params.set('granularity', options.granularity);

    return this.get<any[]>(`/analytics/engagement-trend?${params.toString()}`);
  }

  async getSentimentAnalysis(options?: {
    surveyId?: string;
    timeRange?: { start: string; end: string };
  }): Promise<any> {
    const params = new URLSearchParams();
    if (options?.surveyId) params.set('surveyId', options.surveyId);
    if (options?.timeRange) {
      params.set('start', options.timeRange.start);
      params.set('end', options.timeRange.end);
    }

    return this.get<any>(`/analytics/sentiment?${params.toString()}`);
  }

  async getResponseRates(options?: {
    timeRange?: { start: string; end: string };
    groupBy?: 'department' | 'location' | 'role';
  }): Promise<any[]> {
    const params = new URLSearchParams();
    if (options?.timeRange) {
      params.set('start', options.timeRange.start);
      params.set('end', options.timeRange.end);
    }
    if (options?.groupBy) params.set('groupBy', options.groupBy);

    return this.get<any[]>(`/analytics/response-rates?${params.toString()}`);
  }

  async getDepartmentComparison(): Promise<any[]> {
    return this.get<any[]>('/analytics/department-comparison');
  }

  async getCompletionFunnel(surveyId: string): Promise<any[]> {
    return this.get<any[]>(`/analytics/completion-funnel/${surveyId}`);
  }

  // Export methods
  async exportAnalytics(format: 'csv' | 'xlsx' | 'pdf', options?: {
    timeRange?: { start: string; end: string };
    includeCharts?: boolean;
  }): Promise<Blob> {
    const params = new URLSearchParams();
    params.set('format', format);
    if (options?.timeRange) {
      params.set('start', options.timeRange.start);
      params.set('end', options.timeRange.end);
    }
    if (options?.includeCharts) params.set('includeCharts', 'true');

    const response = await fetch(`${this.baseURL}/analytics/export?${params.toString()}`, {
      method: 'GET',
      headers: this.buildHeaders(),
    });

    if (!response.ok) {
      throw new APIError('Export failed', response.status);
    }

    return response.blob();
  }

  // Health check
  async healthCheck(): Promise<{ status: string; timestamp: string; version: string }> {
    return this.get<{ status: string; timestamp: string; version: string }>('/health', {
      requireAuth: false,
      timeout: 5000,
      retry: 1,
    });
  }
}

// Create singleton instance
export const apiClient = new APIClient(API_BASE_URL);

// WebSocket Manager
export class WebSocketManager {
  private ws: WebSocket | null = null;
  private url: string;
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 5;
  private reconnectDelay: number = 1000;
  private listeners: Map<string, Set<(data: any) => void>> = new Map();
  private isManualClose: boolean = false;

  constructor(url: string) {
    this.url = url;
  }

  connect(token?: string): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        const wsUrl = token ? `${this.url}?token=${token}` : this.url;
        this.ws = new WebSocket(wsUrl);
        this.isManualClose = false;

        this.ws.onopen = () => {
          this.reconnectAttempts = 0;
          console.log('WebSocket connected');
          resolve();
        };

        this.ws.onmessage = (event) => {
          try {
            const message = JSON.parse(event.data);
            this.handleMessage(message);
          } catch (error) {
            console.error('Error parsing WebSocket message:', error);
          }
        };

        this.ws.onclose = (event) => {
          console.log('WebSocket closed:', event.code, event.reason);

          if (!this.isManualClose && this.reconnectAttempts < this.maxReconnectAttempts) {
            this.scheduleReconnect();
          }
        };

        this.ws.onerror = (error) => {
          console.error('WebSocket error:', error);
          reject(new Error('WebSocket connection failed'));
        };

        // Connection timeout
        setTimeout(() => {
          if (this.ws?.readyState === WebSocket.CONNECTING) {
            this.ws.close();
            reject(new Error('WebSocket connection timeout'));
          }
        }, 10000);

      } catch (error) {
        reject(error);
      }
    });
  }

  disconnect(): void {
    this.isManualClose = true;
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  subscribe(event: string, callback: (data: any) => void): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }

    this.listeners.get(event)!.add(callback);

    // Return unsubscribe function
    return () => {
      this.listeners.get(event)?.delete(callback);
    };
  }

  send(event: string, data: any): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ event, data }));
    } else {
      console.warn('WebSocket not connected. Cannot send message:', event, data);
    }
  }

  private handleMessage(message: { event: string; data: any }): void {
    const listeners = this.listeners.get(message.event);
    if (listeners) {
      listeners.forEach(callback => {
        try {
          callback(message.data);
        } catch (error) {
          console.error('Error in WebSocket message handler:', error);
        }
      });
    }
  }

  private scheduleReconnect(): void {
    this.reconnectAttempts++;
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);

    console.log(`Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);

    setTimeout(() => {
      if (!this.isManualClose) {
        const token = localStorage.getItem('auth_token');
        this.connect(token || undefined).catch((error) => {
          console.error('Reconnection failed:', error);
        });
      }
    }, delay);
  }

  get isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }
}

// Create singleton WebSocket manager
export const wsManager = new WebSocketManager(WS_BASE_URL);

// Utility functions for common API patterns
export const apiUtils = {
  // Paginated requests
  async getAllPages<T>(
    fetcher: (page: number, limit: number) => Promise<{ data: T[]; total: number; page: number; limit: number }>,
    limit: number = 50
  ): Promise<T[]> {
    const results: T[] = [];
    let page = 1;
    let hasMore = true;

    while (hasMore) {
      const response = await fetcher(page, limit);
      results.push(...response.data);

      hasMore = response.data.length === limit && results.length < response.total;
      page++;
    }

    return results;
  },

  // Batch operations
  async batchProcess<T, R>(
    items: T[],
    processor: (item: T) => Promise<R>,
    batchSize: number = 10,
    delayMs: number = 100
  ): Promise<R[]> {
    const results: R[] = [];

    for (let i = 0; i < items.length; i += batchSize) {
      const batch = items.slice(i, i + batchSize);
      const batchResults = await Promise.all(batch.map(processor));
      results.push(...batchResults);

      // Add delay between batches to avoid rate limiting
      if (i + batchSize < items.length) {
        await new Promise(resolve => setTimeout(resolve, delayMs));
      }
    }

    return results;
  },

  // Retry with exponential backoff
  async retry<T>(
    operation: () => Promise<T>,
    maxAttempts: number = 3,
    baseDelayMs: number = 1000
  ): Promise<T> {
    let lastError: Error;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error as Error;

        if (attempt === maxAttempts) break;

        const delay = baseDelayMs * Math.pow(2, attempt - 1);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }

    throw lastError!;
  },
};