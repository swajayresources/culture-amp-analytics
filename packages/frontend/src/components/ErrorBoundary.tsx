import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home, Bug } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { errorBoundaryHandler, ErrorBoundaryState } from '@/lib/errorHandling';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: (error: Error, errorInfo: ErrorInfo, retry: () => void) => ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  level?: 'page' | 'section' | 'component';
}

interface ErrorBoundaryComponentState extends ErrorBoundaryState {
  retryCount: number;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryComponentState> {
  private retryTimeoutId: NodeJS.Timeout | null = null;

  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      retryCount: 0,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryComponentState> {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    const boundaryState = errorBoundaryHandler.handleError(error, errorInfo);

    this.setState({
      ...boundaryState,
      retryCount: this.state.retryCount,
    });

    // Call custom error handler if provided
    this.props.onError?.(error, errorInfo);
  }

  componentWillUnmount() {
    if (this.retryTimeoutId) {
      clearTimeout(this.retryTimeoutId);
    }
  }

  handleRetry = () => {
    this.setState(prevState => ({
      hasError: false,
      error: undefined,
      errorId: undefined,
      retryCount: prevState.retryCount + 1,
    }));
  };

  handleAutoRetry = () => {
    // Implement exponential backoff for auto-retry
    const delay = Math.min(1000 * Math.pow(2, this.state.retryCount), 30000); // Max 30 seconds

    this.retryTimeoutId = setTimeout(() => {
      this.handleRetry();
    }, delay);
  };

  handleReportError = () => {
    if (this.state.error && this.state.errorId) {
      // Create a mailto link with error details
      const subject = encodeURIComponent(`Error Report: ${this.state.error.name}`);
      const body = encodeURIComponent(
        `Error ID: ${this.state.errorId}\n` +
        `Message: ${this.state.error.message}\n` +
        `Timestamp: ${this.state.error.timestamp}\n` +
        `URL: ${window.location.href}\n` +
        `User Agent: ${navigator.userAgent}\n\n` +
        `Additional Details:\n${JSON.stringify(this.state.error.context, null, 2)}`
      );

      window.open(`mailto:support@cultureamp.com?subject=${subject}&body=${body}`);
    }
  };

  renderErrorUI() {
    const { level = 'component' } = this.props;
    const { error, errorId, retryCount } = this.state;

    // Use custom fallback if provided
    if (this.props.fallback && error) {
      return this.props.fallback(
        new Error(error.message),
        { componentStack: error.context?.componentStack || '' },
        this.handleRetry
      );
    }

    // Different UI based on error level
    switch (level) {
      case 'page':
        return (
          <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
            <div className="max-w-lg w-full text-center">
              <div className="mb-8">
                <AlertTriangle className="h-16 w-16 text-red-500 mx-auto mb-4" />
                <h1 className="text-2xl font-bold text-gray-900 mb-2">
                  Oops! Something went wrong
                </h1>
                <p className="text-gray-600 mb-4">
                  We encountered an unexpected error. Our team has been notified and is working on a fix.
                </p>
                {errorId && (
                  <p className="text-sm text-gray-500 mb-6">
                    Error ID: <code className="bg-gray-100 px-2 py-1 rounded">{errorId}</code>
                  </p>
                )}
              </div>

              <div className="space-y-3">
                <Button onClick={this.handleRetry} className="w-full" icon={<RefreshCw className="h-4 w-4" />}>
                  Try Again
                  {retryCount > 0 && ` (${retryCount})`}
                </Button>

                <Button
                  variant="outline"
                  onClick={() => window.location.href = '/'}
                  className="w-full"
                  icon={<Home className="h-4 w-4" />}
                >
                  Go Home
                </Button>

                <Button
                  variant="outline"
                  onClick={this.handleReportError}
                  className="w-full"
                  icon={<Bug className="h-4 w-4" />}
                >
                  Report Issue
                </Button>
              </div>

              {process.env.NODE_ENV === 'development' && error && (
                <details className="mt-8 text-left">
                  <summary className="cursor-pointer text-sm text-gray-500 mb-2">
                    Developer Information
                  </summary>
                  <div className="bg-red-50 border border-red-200 rounded p-4">
                    <pre className="text-xs text-red-800 overflow-auto">
                      {error.stack || error.message}
                    </pre>
                  </div>
                </details>
              )}
            </div>
          </div>
        );

      case 'section':
        return (
          <Card className="border-red-200 bg-red-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-red-800">
                <AlertTriangle className="h-5 w-5" />
                Section Error
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-red-700 mb-4">
                This section encountered an error and couldn't load properly.
              </p>

              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={this.handleRetry}
                  icon={<RefreshCw className="h-4 w-4" />}
                >
                  Retry
                </Button>

                {errorId && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={this.handleReportError}
                    icon={<Bug className="h-4 w-4" />}
                  >
                    Report
                  </Button>
                )}
              </div>

              {process.env.NODE_ENV === 'development' && error && (
                <details className="mt-4">
                  <summary className="cursor-pointer text-sm text-red-600 mb-2">
                    Error Details
                  </summary>
                  <pre className="text-xs bg-red-100 p-2 rounded overflow-auto">
                    {JSON.stringify(error, null, 2)}
                  </pre>
                </details>
              )}
            </CardContent>
          </Card>
        );

      default: // component level
        return (
          <div className="border border-red-200 bg-red-50 rounded-lg p-4">
            <div className="flex items-center gap-2 text-red-800 mb-2">
              <AlertTriangle className="h-4 w-4" />
              <span className="font-medium">Component Error</span>
            </div>

            <p className="text-red-700 text-sm mb-3">
              This component failed to render.
              {retryCount < 3 && ' Click retry to attempt loading again.'}
            </p>

            {retryCount < 3 ? (
              <Button
                size="sm"
                variant="outline"
                onClick={this.handleRetry}
                icon={<RefreshCw className="h-4 w-4" />}
              >
                Retry {retryCount > 0 && `(${retryCount})`}
              </Button>
            ) : (
              <div className="text-red-600 text-sm">
                Component failed multiple times. Please refresh the page or contact support.
              </div>
            )}
          </div>
        );
    }
  }

  render() {
    if (this.state.hasError) {
      return this.renderErrorUI();
    }

    return this.props.children;
  }
}

// HOC for automatic error boundary wrapping
export function withErrorBoundary<T extends {}>(
  Component: React.ComponentType<T>,
  errorBoundaryProps?: Omit<ErrorBoundaryProps, 'children'>
) {
  const WrappedComponent = (props: T) => (
    <ErrorBoundary {...errorBoundaryProps}>
      <Component {...props} />
    </ErrorBoundary>
  );

  WrappedComponent.displayName = `withErrorBoundary(${Component.displayName || Component.name})`;

  return WrappedComponent;
}

// Async error boundary for handling promise rejections
export function AsyncErrorBoundary({ children }: { children: ReactNode }) {
  React.useEffect(() => {
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      // This will be caught by the global error handler
      console.error('Unhandled promise rejection in AsyncErrorBoundary:', event.reason);
    };

    window.addEventListener('unhandledrejection', handleUnhandledRejection);

    return () => {
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, []);

  return <>{children}</>;
}

// Hook for manual error reporting within components
export function useErrorBoundary() {
  const [error, setError] = React.useState<Error | null>(null);

  React.useEffect(() => {
    if (error) {
      throw error;
    }
  }, [error]);

  const captureError = React.useCallback((error: Error | string) => {
    const errorObj = typeof error === 'string' ? new Error(error) : error;
    setError(errorObj);
  }, []);

  const resetError = React.useCallback(() => {
    setError(null);
  }, []);

  return { captureError, resetError };
}

// Error boundary specifically for route components
export function RouteErrorBoundary({ children }: { children: ReactNode }) {
  return (
    <ErrorBoundary
      level="page"
      onError={(error, errorInfo) => {
        // Log route-specific error information
        console.error('Route error:', {
          error,
          errorInfo,
          route: window.location.pathname,
          timestamp: new Date().toISOString(),
        });
      }}
    >
      <AsyncErrorBoundary>
        {children}
      </AsyncErrorBoundary>
    </ErrorBoundary>
  );
}

// Error fallback components for different scenarios
export const ErrorFallbacks = {
  Loading: ({ retry }: { retry: () => void }) => (
    <div className="flex items-center justify-center p-8">
      <div className="text-center">
        <AlertTriangle className="h-8 w-8 text-yellow-500 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Loading Error</h3>
        <p className="text-gray-600 mb-4">Failed to load content.</p>
        <Button onClick={retry} icon={<RefreshCw className="h-4 w-4" />}>
          Try Again
        </Button>
      </div>
    </div>
  ),

  Chart: ({ retry }: { retry: () => void }) => (
    <div className="flex items-center justify-center h-64 border border-red-200 bg-red-50 rounded-lg">
      <div className="text-center">
        <AlertTriangle className="h-8 w-8 text-red-500 mx-auto mb-2" />
        <p className="text-red-700 mb-3">Chart failed to render</p>
        <Button size="sm" variant="outline" onClick={retry}>
          Retry
        </Button>
      </div>
    </div>
  ),

  Form: ({ retry }: { retry: () => void }) => (
    <div className="border border-red-200 bg-red-50 rounded-lg p-4">
      <div className="flex items-center gap-2 text-red-800 mb-2">
        <AlertTriangle className="h-4 w-4" />
        <span className="font-medium">Form Error</span>
      </div>
      <p className="text-red-700 text-sm mb-3">
        The form encountered an error. Please try again.
      </p>
      <Button size="sm" variant="outline" onClick={retry}>
        Reset Form
      </Button>
    </div>
  ),

  Dashboard: ({ retry }: { retry: () => void }) => (
    <div className="flex items-center justify-center min-h-96 bg-gray-50 rounded-lg">
      <div className="text-center">
        <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
        <h3 className="text-xl font-medium text-gray-900 mb-2">Dashboard Error</h3>
        <p className="text-gray-600 mb-4">
          Unable to load dashboard data. This might be a temporary issue.
        </p>
        <Button onClick={retry} icon={<RefreshCw className="h-4 w-4" />}>
          Reload Dashboard
        </Button>
      </div>
    </div>
  ),
};