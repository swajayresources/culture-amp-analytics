import { APIError, AuthenticationError, ValidationError } from './api';

// Error types
export interface ErrorDetails {
  code?: string;
  field?: string;
  value?: any;
  constraints?: string[];
}

export interface ApplicationError {
  name: string;
  message: string;
  status?: number;
  code?: string;
  details?: ErrorDetails[];
  stack?: string;
  timestamp: string;
  userId?: string;
  context?: Record<string, any>;
}

// Error categories
export enum ErrorCategory {
  NETWORK = 'network',
  AUTHENTICATION = 'authentication',
  AUTHORIZATION = 'authorization',
  VALIDATION = 'validation',
  BUSINESS_LOGIC = 'business_logic',
  SYSTEM = 'system',
  UNKNOWN = 'unknown'
}

// Error severity levels
export enum ErrorSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

// Error logging interface
export interface ErrorLogger {
  logError(error: ApplicationError, severity: ErrorSeverity, category: ErrorCategory): void;
  logWarning(message: string, context?: Record<string, any>): void;
  logInfo(message: string, context?: Record<string, any>): void;
}

// Console logger implementation
class ConsoleLogger implements ErrorLogger {
  logError(error: ApplicationError, severity: ErrorSeverity, category: ErrorCategory): void {
    const logData = {
      ...error,
      severity,
      category,
    };

    switch (severity) {
      case ErrorSeverity.CRITICAL:
      case ErrorSeverity.HIGH:
        console.error(`[${severity.toUpperCase()}] ${category}:`, logData);
        break;
      case ErrorSeverity.MEDIUM:
        console.warn(`[${severity.toUpperCase()}] ${category}:`, logData);
        break;
      default:
        console.log(`[${severity.toUpperCase()}] ${category}:`, logData);
    }
  }

  logWarning(message: string, context?: Record<string, any>): void {
    console.warn('[WARNING]', message, context);
  }

  logInfo(message: string, context?: Record<string, any>): void {
    console.log('[INFO]', message, context);
  }
}

// Remote logger implementation (sends to backend)
class RemoteLogger implements ErrorLogger {
  private endpoint: string;

  constructor(endpoint: string = '/api/errors') {
    this.endpoint = endpoint;
  }

  async logError(error: ApplicationError, severity: ErrorSeverity, category: ErrorCategory): Promise<void> {
    try {
      await fetch(this.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
        },
        body: JSON.stringify({
          ...error,
          severity,
          category,
        }),
      });
    } catch (fetchError) {
      // Fallback to console if remote logging fails
      console.error('Failed to send error to remote logger:', fetchError);
      console.error('Original error:', error);
    }
  }

  logWarning(message: string, context?: Record<string, any>): void {
    this.logError(
      {
        name: 'Warning',
        message,
        timestamp: new Date().toISOString(),
        context,
      },
      ErrorSeverity.LOW,
      ErrorCategory.UNKNOWN
    );
  }

  logInfo(message: string, context?: Record<string, any>): void {
    // Don't send info logs to remote endpoint to reduce noise
    console.log('[INFO]', message, context);
  }
}

// Combined logger (console + remote)
class CombinedLogger implements ErrorLogger {
  private loggers: ErrorLogger[];

  constructor(loggers: ErrorLogger[]) {
    this.loggers = loggers;
  }

  logError(error: ApplicationError, severity: ErrorSeverity, category: ErrorCategory): void {
    this.loggers.forEach(logger => {
      try {
        logger.logError(error, severity, category);
      } catch (err) {
        console.error('Logger failed:', err);
      }
    });
  }

  logWarning(message: string, context?: Record<string, any>): void {
    this.loggers.forEach(logger => {
      try {
        logger.logWarning(message, context);
      } catch (err) {
        console.error('Logger failed:', err);
      }
    });
  }

  logInfo(message: string, context?: Record<string, any>): void {
    this.loggers.forEach(logger => {
      try {
        logger.logInfo(message, context);
      } catch (err) {
        console.error('Logger failed:', err);
      }
    });
  }
}

// Error handler class
export class ErrorHandler {
  private logger: ErrorLogger;
  private userIdProvider: () => string | undefined;
  private contextProvider: () => Record<string, any>;

  constructor(
    logger?: ErrorLogger,
    userIdProvider: () => string | undefined = () => undefined,
    contextProvider: () => Record<string, any> = () => ({})
  ) {
    this.logger = logger || new CombinedLogger([
      new ConsoleLogger(),
      new RemoteLogger()
    ]);
    this.userIdProvider = userIdProvider;
    this.contextProvider = contextProvider;
  }

  // Convert native errors to application errors
  private normalizeError(error: any, context?: Record<string, any>): ApplicationError {
    const timestamp = new Date().toISOString();
    const userId = this.userIdProvider();
    const baseContext = this.contextProvider();

    if (error instanceof APIError) {
      return {
        name: error.name,
        message: error.message,
        status: error.status,
        code: error.code,
        details: error.details,
        stack: error.stack,
        timestamp,
        userId,
        context: { ...baseContext, ...context }
      };
    }

    if (error instanceof Error) {
      return {
        name: error.name,
        message: error.message,
        stack: error.stack,
        timestamp,
        userId,
        context: { ...baseContext, ...context }
      };
    }

    // Handle non-Error objects
    return {
      name: 'UnknownError',
      message: typeof error === 'string' ? error : 'An unknown error occurred',
      timestamp,
      userId,
      context: { ...baseContext, ...context, originalError: error }
    };
  }

  // Categorize errors
  private categorizeError(error: ApplicationError): ErrorCategory {
    if (error.name === 'AuthenticationError' || error.status === 401) {
      return ErrorCategory.AUTHENTICATION;
    }

    if (error.status === 403) {
      return ErrorCategory.AUTHORIZATION;
    }

    if (error.name === 'ValidationError' || error.status === 400) {
      return ErrorCategory.VALIDATION;
    }

    if (error.status && error.status >= 400 && error.status < 500) {
      return ErrorCategory.BUSINESS_LOGIC;
    }

    if (error.status && error.status >= 500) {
      return ErrorCategory.SYSTEM;
    }

    if (error.name === 'NetworkError' || error.message.includes('fetch')) {
      return ErrorCategory.NETWORK;
    }

    return ErrorCategory.UNKNOWN;
  }

  // Determine error severity
  private determineSeverity(error: ApplicationError, category: ErrorCategory): ErrorSeverity {
    if (error.status === 500 || category === ErrorCategory.SYSTEM) {
      return ErrorSeverity.CRITICAL;
    }

    if (category === ErrorCategory.AUTHENTICATION || category === ErrorCategory.AUTHORIZATION) {
      return ErrorSeverity.HIGH;
    }

    if (category === ErrorCategory.NETWORK) {
      return ErrorSeverity.MEDIUM;
    }

    if (category === ErrorCategory.VALIDATION) {
      return ErrorSeverity.LOW;
    }

    return ErrorSeverity.MEDIUM;
  }

  // Handle errors with automatic categorization and logging
  handleError(error: any, context?: Record<string, any>): ApplicationError {
    const normalizedError = this.normalizeError(error, context);
    const category = this.categorizeError(normalizedError);
    const severity = this.determineSeverity(normalizedError, category);

    this.logger.logError(normalizedError, severity, category);

    return normalizedError;
  }

  // Handle async operations with error catching
  async handleAsyncError<T>(
    operation: () => Promise<T>,
    context?: Record<string, any>
  ): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      throw this.handleError(error, context);
    }
  }

  // Warn about potential issues
  warn(message: string, context?: Record<string, any>): void {
    this.logger.logWarning(message, { ...this.contextProvider(), ...context });
  }

  // Log informational messages
  info(message: string, context?: Record<string, any>): void {
    this.logger.logInfo(message, { ...this.contextProvider(), ...context });
  }
}

// React Error Boundary integration
export interface ErrorBoundaryState {
  hasError: boolean;
  error?: ApplicationError;
  errorId?: string;
}

export class ErrorBoundaryHandler {
  private errorHandler: ErrorHandler;

  constructor(errorHandler: ErrorHandler) {
    this.errorHandler = errorHandler;
  }

  handleError(error: Error, errorInfo: any): ErrorBoundaryState {
    const errorId = this.generateErrorId();

    const handledError = this.errorHandler.handleError(error, {
      errorBoundary: true,
      componentStack: errorInfo.componentStack,
      errorId
    });

    return {
      hasError: true,
      error: handledError,
      errorId
    };
  }

  private generateErrorId(): string {
    return `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

// Global error handlers
export class GlobalErrorHandler {
  private errorHandler: ErrorHandler;

  constructor(errorHandler: ErrorHandler) {
    this.errorHandler = errorHandler;
    this.setupGlobalHandlers();
  }

  private setupGlobalHandlers(): void {
    // Handle unhandled promise rejections
    window.addEventListener('unhandledrejection', (event) => {
      this.errorHandler.handleError(event.reason, {
        type: 'unhandledRejection',
        promise: event.promise
      });
    });

    // Handle JavaScript runtime errors
    window.addEventListener('error', (event) => {
      this.errorHandler.handleError(event.error || new Error(event.message), {
        type: 'javascriptError',
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno
      });
    });

    // Handle resource loading errors
    window.addEventListener('error', (event) => {
      if (event.target && event.target !== window) {
        this.errorHandler.handleError(new Error(`Resource failed to load: ${(event.target as any).src}`), {
          type: 'resourceError',
          target: event.target
        });
      }
    }, true);
  }
}

// Utility functions
export const errorUtils = {
  // Check if error is retryable
  isRetryable(error: ApplicationError): boolean {
    return (
      error.status === 429 || // Rate limited
      error.status === 503 || // Service unavailable
      error.status === 502 || // Bad gateway
      error.category === ErrorCategory.NETWORK
    );
  },

  // Check if error should trigger user notification
  shouldNotifyUser(error: ApplicationError): boolean {
    return (
      error.category !== ErrorCategory.NETWORK &&
      error.severity !== ErrorSeverity.LOW
    );
  },

  // Generate user-friendly error messages
  getUserMessage(error: ApplicationError): string {
    switch (error.category) {
      case ErrorCategory.AUTHENTICATION:
        return 'Please log in to continue.';
      case ErrorCategory.AUTHORIZATION:
        return 'You don\'t have permission to perform this action.';
      case ErrorCategory.VALIDATION:
        return error.message || 'Please check your input and try again.';
      case ErrorCategory.NETWORK:
        return 'Connection problem. Please check your internet connection and try again.';
      case ErrorCategory.SYSTEM:
        return 'A system error occurred. Our team has been notified.';
      default:
        return 'An unexpected error occurred. Please try again.';
    }
  },

  // Extract validation errors for form handling
  getValidationErrors(error: ApplicationError): Record<string, string[]> {
    if (error.details && Array.isArray(error.details)) {
      return error.details.reduce((acc, detail) => {
        if (detail.field) {
          acc[detail.field] = detail.constraints || [detail.value?.toString() || 'Invalid value'];
        }
        return acc;
      }, {} as Record<string, string[]>);
    }
    return {};
  }
};

// Create singleton instances
const createErrorHandler = () => {
  const getUserId = (): string | undefined => {
    try {
      const token = localStorage.getItem('auth_token');
      if (token) {
        const payload = JSON.parse(atob(token.split('.')[1]));
        return payload.sub || payload.userId;
      }
    } catch (error) {
      // Ignore token parsing errors
    }
    return undefined;
  };

  const getContext = (): Record<string, any> => ({
    userAgent: navigator.userAgent,
    url: window.location.href,
    timestamp: new Date().toISOString(),
    viewport: {
      width: window.innerWidth,
      height: window.innerHeight
    }
  });

  const errorHandler = new ErrorHandler(undefined, getUserId, getContext);

  // Set up global error handling
  new GlobalErrorHandler(errorHandler);

  return errorHandler;
};

export const errorHandler = createErrorHandler();
export const errorBoundaryHandler = new ErrorBoundaryHandler(errorHandler);

// React hooks for error handling
export function useErrorHandler() {
  const handleError = (error: any, context?: Record<string, any>) => {
    return errorHandler.handleError(error, context);
  };

  const handleAsyncError = async <T,>(
    operation: () => Promise<T>,
    context?: Record<string, any>
  ): Promise<T> => {
    return errorHandler.handleAsyncError(operation, context);
  };

  const warn = (message: string, context?: Record<string, any>) => {
    errorHandler.warn(message, context);
  };

  const info = (message: string, context?: Record<string, any>) => {
    errorHandler.info(message, context);
  };

  return {
    handleError,
    handleAsyncError,
    warn,
    info,
    utils: errorUtils
  };
}

// Performance monitoring
export class PerformanceMonitor {
  private errorHandler: ErrorHandler;
  private metrics: Map<string, number[]> = new Map();

  constructor(errorHandler: ErrorHandler) {
    this.errorHandler = errorHandler;
  }

  // Time an operation
  time<T>(operation: () => T, operationName: string): T {
    const start = performance.now();

    try {
      const result = operation();
      const duration = performance.now() - start;
      this.recordMetric(operationName, duration);
      return result;
    } catch (error) {
      const duration = performance.now() - start;
      this.recordMetric(`${operationName}_error`, duration);
      throw error;
    }
  }

  // Time an async operation
  async timeAsync<T>(operation: () => Promise<T>, operationName: string): Promise<T> {
    const start = performance.now();

    try {
      const result = await operation();
      const duration = performance.now() - start;
      this.recordMetric(operationName, duration);
      return result;
    } catch (error) {
      const duration = performance.now() - start;
      this.recordMetric(`${operationName}_error`, duration);
      throw error;
    }
  }

  private recordMetric(name: string, value: number): void {
    if (!this.metrics.has(name)) {
      this.metrics.set(name, []);
    }

    const values = this.metrics.get(name)!;
    values.push(value);

    // Keep only last 100 measurements
    if (values.length > 100) {
      values.shift();
    }

    // Log slow operations
    if (value > 5000) { // 5 seconds
      this.errorHandler.warn(`Slow operation detected: ${name}`, {
        duration: value,
        operation: name
      });
    }
  }

  // Get performance statistics
  getStats(operationName: string): {
    count: number;
    avg: number;
    min: number;
    max: number;
    p95: number;
  } | null {
    const values = this.metrics.get(operationName);
    if (!values || values.length === 0) return null;

    const sorted = [...values].sort((a, b) => a - b);
    const count = values.length;
    const avg = values.reduce((sum, val) => sum + val, 0) / count;
    const min = sorted[0];
    const max = sorted[sorted.length - 1];
    const p95Index = Math.floor(count * 0.95);
    const p95 = sorted[p95Index];

    return { count, avg, min, max, p95 };
  }

  // Report all metrics
  getAllStats(): Record<string, any> {
    const stats: Record<string, any> = {};

    for (const [name] of this.metrics) {
      stats[name] = this.getStats(name);
    }

    return stats;
  }
}

export const performanceMonitor = new PerformanceMonitor(errorHandler);