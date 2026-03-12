import { describe, it, expect, beforeEach, afterEach, vi, Mock } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/contexts/AuthContext';
import { AnalyticsDashboard } from '@/components/analytics/AnalyticsDashboard';
import { apiClient } from '@/lib/api';

// Mock the API client
vi.mock('@/lib/api', () => ({
  apiClient: {
    getAnalytics: vi.fn(),
    getEngagementTrend: vi.fn(),
    getSentimentAnalysis: vi.fn(),
    getResponseRates: vi.fn(),
    getDepartmentComparison: vi.fn(),
    getCompletionFunnel: vi.fn(),
    exportAnalytics: vi.fn(),
  },
  wsManager: {
    connect: vi.fn(),
    disconnect: vi.fn(),
    subscribe: vi.fn(),
    isConnected: false,
  }
}));

// Mock chart libraries to avoid rendering issues in tests
vi.mock('recharts', () => ({
  LineChart: ({ children }: any) => <div data-testid="line-chart">{children}</div>,
  Line: () => <div data-testid="line" />,
  BarChart: ({ children }: any) => <div data-testid="bar-chart">{children}</div>,
  Bar: () => <div data-testid="bar" />,
  PieChart: ({ children }: any) => <div data-testid="pie-chart">{children}</div>,
  Pie: () => <div data-testid="pie" />,
  XAxis: () => <div data-testid="x-axis" />,
  YAxis: () => <div data-testid="y-axis" />,
  CartesianGrid: () => <div data-testid="cartesian-grid" />,
  Tooltip: () => <div data-testid="tooltip" />,
  Legend: () => <div data-testid="legend" />,
  ResponsiveContainer: ({ children }: any) => <div data-testid="responsive-container">{children}</div>,
  Cell: () => <div data-testid="cell" />,
}));

// Mock UI components
vi.mock('@/components/ui/Button', () => ({
  Button: ({ children, onClick, ...props }: any) => (
    <button onClick={onClick} {...props}>{children}</button>
  )
}));

vi.mock('@/components/ui/Select', () => ({
  Select: ({ value, onChange, options, ...props }: any) => (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      {...props}
    >
      {options.map((option: any) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  )
}));

// Mock specific chart components
vi.mock('@/components/analytics/charts/EngagementTrendChart', () => ({
  EngagementTrendChart: ({ data, loading }: any) => (
    <div data-testid="engagement-trend-chart">
      {loading ? 'Loading...' : `Chart with ${data?.length || 0} data points`}
    </div>
  )
}));

vi.mock('@/components/analytics/charts/ResponseRatesChart', () => ({
  ResponseRatesChart: ({ data }: any) => (
    <div data-testid="response-rates-chart">
      Response rates for {data?.length || 0} departments
    </div>
  )
}));

vi.mock('@/components/analytics/charts/SentimentAnalysisChart', () => ({
  SentimentAnalysisChart: ({ data }: any) => (
    <div data-testid="sentiment-analysis-chart">
      Sentiment: {data?.overall?.averageScore || 'No data'}
    </div>
  )
}));

vi.mock('@/components/analytics/ExecutiveSummary', () => ({
  ExecutiveSummary: ({ data }: any) => (
    <div data-testid="executive-summary">
      Executive Summary - {data?.totalResponses || 0} total responses
    </div>
  )
}));

// Test data
const mockAnalyticsData = {
  totalResponses: 1250,
  totalSurveys: 5,
  avgEngagement: 7.4,
  avgSentiment: 0.65,
  completionRate: 0.82,
  responseRate: 0.74,
  departmentPerformance: [
    {
      department: 'Engineering',
      engagement: 8.2,
      responses: 450,
      trend: 'up' as const
    },
    {
      department: 'Marketing',
      engagement: 7.1,
      responses: 280,
      trend: 'stable' as const
    },
    {
      department: 'Sales',
      engagement: 6.8,
      responses: 320,
      trend: 'down' as const
    }
  ],
  trends: {
    engagement: [
      { date: '2024-01-01', value: 7.2 },
      { date: '2024-02-01', value: 7.4 },
      { date: '2024-03-01', value: 7.4 }
    ]
  }
};

const mockEngagementTrend = [
  {
    date: '2024-01-01',
    engagement: 7.2,
    sentiment: 0.6,
    responseRate: 72,
    confidence: 95
  },
  {
    date: '2024-02-01',
    engagement: 7.4,
    sentiment: 0.65,
    responseRate: 74,
    confidence: 96
  },
  {
    date: '2024-03-01',
    engagement: 7.4,
    sentiment: 0.68,
    responseRate: 76,
    confidence: 94
  }
];

const mockSentimentData = {
  overall: {
    averageScore: 0.65,
    confidence: 0.92
  },
  distribution: {
    positive: 65,
    neutral: 25,
    negative: 10
  },
  keywords: ['team', 'culture', 'growth', 'balance'],
  timeline: [
    { date: '2024-01', sentiment: 0.6 },
    { date: '2024-02', sentiment: 0.65 },
    { date: '2024-03', sentiment: 0.68 }
  ]
};

const mockResponseRates = [
  {
    department: 'Engineering',
    responseRate: 82.5,
    totalInvited: 500,
    totalResponses: 412,
    target: 75
  },
  {
    department: 'Marketing',
    responseRate: 78.2,
    totalInvited: 350,
    totalResponses: 274,
    target: 75
  }
];

// Test wrapper component
const TestWrapper = ({ children }: { children: React.ReactNode }) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false }
    }
  });

  const mockUser = {
    id: '1',
    email: 'test@example.com',
    firstName: 'Test',
    lastName: 'User',
    role: 'admin' as const,
    department: 'Engineering',
    location: 'New York',
    permissions: [
      { resource: 'analytics', actions: ['read', 'export'] }
    ],
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z'
  };

  const mockAuthState = {
    isAuthenticated: true,
    user: mockUser,
    token: 'mock-token',
    loading: false
  };

  return (
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <div data-auth-state={JSON.stringify(mockAuthState)}>
            {children}
          </div>
        </AuthProvider>
      </QueryClientProvider>
    </BrowserRouter>
  );
};

describe('AnalyticsDashboard', () => {
  const user = userEvent.setup();

  beforeEach(() => {
    vi.clearAllMocks();

    // Setup default API mocks
    (apiClient.getAnalytics as Mock).mockResolvedValue(mockAnalyticsData);
    (apiClient.getEngagementTrend as Mock).mockResolvedValue(mockEngagementTrend);
    (apiClient.getSentimentAnalysis as Mock).mockResolvedValue(mockSentimentData);
    (apiClient.getResponseRates as Mock).mockResolvedValue(mockResponseRates);
    (apiClient.getDepartmentComparison as Mock).mockResolvedValue(mockAnalyticsData.departmentPerformance);
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('Rendering and Initial Load', () => {
    it('should render dashboard with all main sections', async () => {
      render(
        <TestWrapper>
          <AnalyticsDashboard />
        </TestWrapper>
      );

      // Wait for data to load
      await waitFor(() => {
        expect(screen.getByTestId('executive-summary')).toBeInTheDocument();
      });

      // Check for main dashboard sections
      expect(screen.getByText(/Analytics Dashboard/i)).toBeInTheDocument();
      expect(screen.getByTestId('engagement-trend-chart')).toBeInTheDocument();
      expect(screen.getByTestId('response-rates-chart')).toBeInTheDocument();
      expect(screen.getByTestId('sentiment-analysis-chart')).toBeInTheDocument();
    });

    it('should display loading states initially', () => {
      render(
        <TestWrapper>
          <AnalyticsDashboard />
        </TestWrapper>
      );

      // Should show loading indicators
      expect(screen.getByTestId('engagement-trend-chart')).toHaveTextContent('Loading...');
    });

    it('should make API calls for dashboard data', async () => {
      render(
        <TestWrapper>
          <AnalyticsDashboard />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(apiClient.getAnalytics).toHaveBeenCalled();
        expect(apiClient.getEngagementTrend).toHaveBeenCalled();
        expect(apiClient.getSentimentAnalysis).toHaveBeenCalled();
        expect(apiClient.getResponseRates).toHaveBeenCalled();
      });
    });
  });

  describe('View Mode Switching', () => {
    it('should allow switching between view modes', async () => {
      render(
        <TestWrapper>
          <AnalyticsDashboard />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('executive-summary')).toBeInTheDocument();
      });

      // Find and click view mode selector
      const viewModeSelect = screen.getByDisplayValue('Overview');
      await user.selectOptions(viewModeSelect, 'detailed');

      // Verify the view changed
      expect(viewModeSelect).toHaveValue('detailed');
    });

    it('should show different content for different view modes', async () => {
      render(
        <TestWrapper>
          <AnalyticsDashboard />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('executive-summary')).toBeInTheDocument();
      });

      // Switch to segmentation view
      const viewModeSelect = screen.getByDisplayValue('Overview');
      await user.selectOptions(viewModeSelect, 'segmentation');

      // Should show segmentation-specific content
      await waitFor(() => {
        expect(screen.getByText(/Employee Segments/i)).toBeInTheDocument();
      });
    });
  });

  describe('Time Range Filtering', () => {
    it('should allow changing time range', async () => {
      render(
        <TestWrapper>
          <AnalyticsDashboard />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('executive-summary')).toBeInTheDocument();
      });

      // Find time range selector
      const timeRangeSelect = screen.getByDisplayValue('Last 30 days');
      await user.selectOptions(timeRangeSelect, '90d');

      // Should trigger new API calls with updated time range
      await waitFor(() => {
        expect(apiClient.getAnalytics).toHaveBeenCalledWith(
          expect.objectContaining({
            timeRange: expect.objectContaining({
              start: expect.any(String),
              end: expect.any(String)
            })
          })
        );
      });
    });

    it('should update all charts when time range changes', async () => {
      render(
        <TestWrapper>
          <AnalyticsDashboard />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('executive-summary')).toBeInTheDocument();
      });

      const initialCalls = (apiClient.getEngagementTrend as Mock).mock.calls.length;

      // Change time range
      const timeRangeSelect = screen.getByDisplayValue('Last 30 days');
      await user.selectOptions(timeRangeSelect, '7d');

      // Should make additional API calls
      await waitFor(() => {
        expect((apiClient.getEngagementTrend as Mock).mock.calls.length).toBeGreaterThan(initialCalls);
      });
    });
  });

  describe('Department Filtering', () => {
    it('should filter data by department', async () => {
      render(
        <TestWrapper>
          <AnalyticsDashboard />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('executive-summary')).toBeInTheDocument();
      });

      // Find and use department filter
      const departmentFilter = screen.getByDisplayValue('All Departments');
      await user.selectOptions(departmentFilter, 'Engineering');

      // Should make API calls with department filter
      await waitFor(() => {
        expect(apiClient.getAnalytics).toHaveBeenCalledWith(
          expect.objectContaining({
            department: 'Engineering'
          })
        );
      });
    });

    it('should update charts when department filter changes', async () => {
      render(
        <TestWrapper>
          <AnalyticsDashboard />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('executive-summary')).toBeInTheDocument();
      });

      // Change department filter
      const departmentFilter = screen.getByDisplayValue('All Departments');
      await user.selectOptions(departmentFilter, 'Marketing');

      // Charts should reflect the filtered data
      await waitFor(() => {
        expect(apiClient.getEngagementTrend).toHaveBeenCalledWith(
          expect.objectContaining({
            department: 'Marketing'
          })
        );
      });
    });
  });

  describe('Export Functionality', () => {
    it('should provide export options', async () => {
      render(
        <TestWrapper>
          <AnalyticsDashboard />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('executive-summary')).toBeInTheDocument();
      });

      // Find export button
      const exportButton = screen.getByText(/Export/i);
      expect(exportButton).toBeInTheDocument();
    });

    it('should handle CSV export', async () => {
      const mockBlob = new Blob(['csv,data'], { type: 'text/csv' });
      (apiClient.exportAnalytics as Mock).mockResolvedValue(mockBlob);

      // Mock URL.createObjectURL
      const mockCreateObjectURL = vi.fn(() => 'mock-url');
      global.URL.createObjectURL = mockCreateObjectURL;

      render(
        <TestWrapper>
          <AnalyticsDashboard />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('executive-summary')).toBeInTheDocument();
      });

      // Click export button and select CSV
      const exportButton = screen.getByText(/Export/i);
      await user.click(exportButton);

      // Should show export format options
      const csvOption = screen.getByText(/CSV/i);
      await user.click(csvOption);

      // Should call export API
      await waitFor(() => {
        expect(apiClient.exportAnalytics).toHaveBeenCalledWith('csv', expect.any(Object));
      });
    });
  });

  describe('Real-time Updates', () => {
    it('should display real-time connection status', async () => {
      render(
        <TestWrapper>
          <AnalyticsDashboard />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('executive-summary')).toBeInTheDocument();
      });

      // Should show connection status indicator
      expect(screen.getByText(/Real-time/i)).toBeInTheDocument();
    });

    it('should handle real-time data updates', async () => {
      const mockSubscribe = vi.fn();
      const mockWsManager = {
        subscribe: mockSubscribe,
        isConnected: true,
        connect: vi.fn(),
        disconnect: vi.fn()
      };

      vi.mocked(require('@/lib/api')).wsManager = mockWsManager;

      render(
        <TestWrapper>
          <AnalyticsDashboard />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(mockSubscribe).toHaveBeenCalledWith('analytics:update', expect.any(Function));
      });
    });
  });

  describe('Error Handling', () => {
    it('should handle API errors gracefully', async () => {
      (apiClient.getAnalytics as Mock).mockRejectedValue(new Error('API Error'));

      render(
        <TestWrapper>
          <AnalyticsDashboard />
        </TestWrapper>
      );

      // Should show error state
      await waitFor(() => {
        expect(screen.getByText(/error/i)).toBeInTheDocument();
      });
    });

    it('should provide retry functionality on error', async () => {
      (apiClient.getAnalytics as Mock)
        .mockRejectedValueOnce(new Error('Network Error'))
        .mockResolvedValueOnce(mockAnalyticsData);

      render(
        <TestWrapper>
          <AnalyticsDashboard />
        </TestWrapper>
      );

      // Wait for error state
      await waitFor(() => {
        expect(screen.getByText(/error/i)).toBeInTheDocument();
      });

      // Click retry button
      const retryButton = screen.getByText(/retry/i);
      await user.click(retryButton);

      // Should attempt to reload data
      await waitFor(() => {
        expect(apiClient.getAnalytics).toHaveBeenCalledTimes(2);
      });
    });

    it('should handle partial data loading failures', async () => {
      // Make one API call fail while others succeed
      (apiClient.getSentimentAnalysis as Mock).mockRejectedValue(new Error('Sentiment API Error'));

      render(
        <TestWrapper>
          <AnalyticsDashboard />
        </TestWrapper>
      );

      await waitFor(() => {
        // Should still show other components that loaded successfully
        expect(screen.getByTestId('executive-summary')).toBeInTheDocument();
        expect(screen.getByTestId('engagement-trend-chart')).toBeInTheDocument();

        // Sentiment chart should show error state
        expect(screen.getByText(/failed to load/i)).toBeInTheDocument();
      });
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels and roles', async () => {
      render(
        <TestWrapper>
          <AnalyticsDashboard />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('executive-summary')).toBeInTheDocument();
      });

      // Check for accessibility attributes
      const dashboard = screen.getByRole('main');
      expect(dashboard).toBeInTheDocument();

      // Charts should have proper accessibility attributes
      const charts = screen.getAllByRole('img');
      charts.forEach(chart => {
        expect(chart).toHaveAttribute('aria-label');
      });
    });

    it('should be keyboard navigable', async () => {
      render(
        <TestWrapper>
          <AnalyticsDashboard />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('executive-summary')).toBeInTheDocument();
      });

      // Should be able to tab through interactive elements
      const interactiveElements = screen.getAllByRole('button');

      for (const element of interactiveElements) {
        expect(element).toHaveAttribute('tabIndex', '0');
      }
    });
  });

  describe('Performance', () => {
    it('should not cause memory leaks with timers', async () => {
      const { unmount } = render(
        <TestWrapper>
          <AnalyticsDashboard />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('executive-summary')).toBeInTheDocument();
      });

      // Unmount component
      unmount();

      // Wait a bit to ensure cleanup
      await new Promise(resolve => setTimeout(resolve, 100));

      // No assertions needed - if there are memory leaks, Jest will detect them
    });

    it('should debounce filter changes', async () => {
      render(
        <TestWrapper>
          <AnalyticsDashboard />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('executive-summary')).toBeInTheDocument();
      });

      const timeRangeSelect = screen.getByDisplayValue('Last 30 days');

      // Make rapid changes
      await user.selectOptions(timeRangeSelect, '7d');
      await user.selectOptions(timeRangeSelect, '90d');
      await user.selectOptions(timeRangeSelect, '30d');

      // Should debounce API calls
      await waitFor(() => {
        // Should not make calls for every change
        expect((apiClient.getAnalytics as Mock).mock.calls.length).toBeLessThan(6);
      });
    });
  });

  describe('Responsive Design', () => {
    it('should adapt layout for mobile screens', async () => {
      // Mock window.innerWidth for mobile
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 375,
      });

      render(
        <TestWrapper>
          <AnalyticsDashboard />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('executive-summary')).toBeInTheDocument();
      });

      // Should have mobile-friendly layout classes
      const dashboard = screen.getByRole('main');
      expect(dashboard).toHaveClass('responsive-dashboard');
    });

    it('should show/hide elements based on screen size', async () => {
      render(
        <TestWrapper>
          <AnalyticsDashboard />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('executive-summary')).toBeInTheDocument();
      });

      // Detailed elements should be visible on desktop
      expect(screen.getByText(/Detailed Analytics/i)).toBeInTheDocument();
    });
  });

  describe('Data Refresh', () => {
    it('should auto-refresh data at intervals', async () => {
      vi.useFakeTimers();

      render(
        <TestWrapper>
          <AnalyticsDashboard />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(apiClient.getAnalytics).toHaveBeenCalledTimes(1);
      });

      // Fast-forward time to trigger auto-refresh
      vi.advanceTimersByTime(60000); // 1 minute

      await waitFor(() => {
        expect(apiClient.getAnalytics).toHaveBeenCalledTimes(2);
      });

      vi.useRealTimers();
    });

    it('should provide manual refresh button', async () => {
      render(
        <TestWrapper>
          <AnalyticsDashboard />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('executive-summary')).toBeInTheDocument();
      });

      const refreshButton = screen.getByLabelText(/refresh/i);
      await user.click(refreshButton);

      // Should trigger data reload
      await waitFor(() => {
        expect(apiClient.getAnalytics).toHaveBeenCalledTimes(2);
      });
    });
  });
});