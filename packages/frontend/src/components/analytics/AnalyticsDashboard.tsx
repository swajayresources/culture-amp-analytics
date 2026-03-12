import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  BarChart3, TrendingUp, Users, Clock, Target, Filter,
  Download, RefreshCw, Calendar, ChevronDown, Eye,
  AlertTriangle, CheckCircle, Activity, Zap,
  ArrowUp, ArrowDown, Minus, MoreHorizontal
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Select } from '@/components/ui/Select';
import { DateRangePicker } from '@/components/ui/DateRangePicker';
import { Badge } from '@/components/ui/Badge';
import { Modal, ModalBody, ModalFooter, ModalHeader } from '@/components/ui/Modal';

// Chart components
import { EngagementTrendChart } from './charts/EngagementTrendChart';
import { ResponseRatesChart } from './charts/ResponseRatesChart';
import { SentimentAnalysisChart } from './charts/SentimentAnalysisChart';
import { CompletionFunnelChart } from './charts/CompletionFunnelChart';
import { DepartmentComparisonChart } from './charts/DepartmentComparisonChart';
import { HeatmapChart } from './charts/HeatmapChart';
import { QuestionAnalyticsChart } from './charts/QuestionAnalyticsChart';
import { GeographicDistributionChart } from './charts/GeographicDistributionChart';

// Sub-components
import { ExecutiveSummary } from './ExecutiveSummary';
import { KPIWidget } from './KPIWidget';
import { AIInsightsPanel } from './AIInsightsPanel';
import { RealTimeMonitor } from './RealTimeMonitor';
import { FilterPanel } from './FilterPanel';
import { SegmentationView } from './SegmentationView';

// Hooks and utilities
import { useAnalyticsData } from '@/hooks/useAnalytics';
import { useWebSocket } from '@/hooks/useWebSocket';
import { useNotification } from '@/stores';
import { formatNumber, formatPercentage, calculateTrend } from '@/lib/utils';
import type { AnalyticsFilters, TimeRange, Department, UserRole } from '@/types';

interface AnalyticsDashboardProps {
  userRole?: UserRole;
  initialFilters?: Partial<AnalyticsFilters>;
  enableRealTime?: boolean;
  allowExport?: boolean;
}

interface DashboardFilters extends AnalyticsFilters {
  timeRange: TimeRange;
  departments: string[];
  roles: UserRole[];
  surveyTypes: string[];
  responseStatus: 'all' | 'completed' | 'partial' | 'not_started';
  includeAnonymous: boolean;
}

const defaultFilters: DashboardFilters = {
  timeRange: {
    start: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000), // 90 days ago
    end: new Date()
  },
  departments: [],
  roles: [],
  surveyTypes: [],
  responseStatus: 'all',
  includeAnonymous: true
};

const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({
  userRole = 'HR_ADMIN',
  initialFilters = {},
  enableRealTime = true,
  allowExport = true
}) => {
  // State management
  const [filters, setFilters] = useState<DashboardFilters>({
    ...defaultFilters,
    ...initialFilters
  });
  const [selectedView, setSelectedView] = useState<'overview' | 'detailed' | 'segmentation'>('overview');
  const [drillDownData, setDrillDownData] = useState<any>(null);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedMetric, setSelectedMetric] = useState<string>('engagement');
  const [comparisonMode, setComparisonMode] = useState<'none' | 'departments' | 'timeperiods'>('none');

  // Data fetching
  const {
    data: analyticsData,
    isLoading,
    error,
    refetch
  } = useAnalyticsData(filters);

  // Real-time WebSocket connection
  const { data: realTimeData, connectionStatus } = useWebSocket(
    '/analytics/realtime',
    enableRealTime
  );

  const notification = useNotification();

  // Computed metrics
  const keyMetrics = useMemo(() => {
    if (!analyticsData) return null;

    const currentPeriod = analyticsData.currentPeriod;
    const previousPeriod = analyticsData.previousPeriod;

    return {
      totalResponses: {
        value: currentPeriod.totalResponses,
        change: calculateTrend(currentPeriod.totalResponses, previousPeriod.totalResponses),
        trend: currentPeriod.totalResponses > previousPeriod.totalResponses ? 'up' :
               currentPeriod.totalResponses < previousPeriod.totalResponses ? 'down' : 'stable'
      },
      avgEngagement: {
        value: currentPeriod.avgEngagement,
        change: calculateTrend(currentPeriod.avgEngagement, previousPeriod.avgEngagement),
        trend: currentPeriod.avgEngagement > previousPeriod.avgEngagement ? 'up' :
               currentPeriod.avgEngagement < previousPeriod.avgEngagement ? 'down' : 'stable'
      },
      responseRate: {
        value: currentPeriod.responseRate,
        change: calculateTrend(currentPeriod.responseRate, previousPeriod.responseRate),
        trend: currentPeriod.responseRate > previousPeriod.responseRate ? 'up' :
               currentPeriod.responseRate < previousPeriod.responseRate ? 'down' : 'stable'
      },
      completionRate: {
        value: currentPeriod.completionRate,
        change: calculateTrend(currentPeriod.completionRate, previousPeriod.completionRate),
        trend: currentPeriod.completionRate > previousPeriod.completionRate ? 'up' :
               currentPeriod.completionRate < previousPeriod.completionRate ? 'down' : 'stable'
      },
      avgSentiment: {
        value: currentPeriod.avgSentiment,
        change: calculateTrend(currentPeriod.avgSentiment, previousPeriod.avgSentiment),
        trend: currentPeriod.avgSentiment > previousPeriod.avgSentiment ? 'up' :
               currentPeriod.avgSentiment < previousPeriod.avgSentiment ? 'down' : 'stable'
      }
    };
  }, [analyticsData]);

  // Event handlers
  const handleFilterChange = useCallback((newFilters: Partial<DashboardFilters>) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
  }, []);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await refetch();
      notification.success('Data Refreshed', 'Analytics data has been updated');
    } catch (error) {
      notification.error('Refresh Failed', 'Unable to refresh analytics data');
    } finally {
      setIsRefreshing(false);
    }
  }, [refetch, notification]);

  const handleDrillDown = useCallback((data: any, context: string) => {
    setDrillDownData({ ...data, context });
    setSelectedView('detailed');
  }, []);

  const handleExport = useCallback(async (format: 'csv' | 'xlsx' | 'pdf') => {
    try {
      // Implementation would call export API
      const exportData = {
        filters,
        data: analyticsData,
        format,
        timestamp: new Date().toISOString()
      };

      // Mock export process
      const blob = new Blob([JSON.stringify(exportData, null, 2)],
        { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `analytics-export-${format}.json`;
      a.click();

      setShowExportModal(false);
      notification.success('Export Complete', `Analytics data exported as ${format.toUpperCase()}`);
    } catch (error) {
      notification.error('Export Failed', 'Unable to export analytics data');
    }
  }, [filters, analyticsData, notification]);

  // View options
  const viewOptions = [
    { label: 'Overview', value: 'overview' },
    { label: 'Detailed Analysis', value: 'detailed' },
    { label: 'Segmentation', value: 'segmentation' }
  ];

  const metricOptions = [
    { label: 'Employee Engagement', value: 'engagement' },
    { label: 'Response Rates', value: 'response_rates' },
    { label: 'Sentiment Analysis', value: 'sentiment' },
    { label: 'Completion Rates', value: 'completion' }
  ];

  if (isLoading && !analyticsData) {
    return (
      <div className="space-y-6 animate-pulse">
        {/* Header skeleton */}
        <div className="flex justify-between items-center">
          <div className="h-8 bg-gray-200 rounded w-64"></div>
          <div className="flex gap-2">
            <div className="h-10 bg-gray-200 rounded w-32"></div>
            <div className="h-10 bg-gray-200 rounded w-24"></div>
          </div>
        </div>

        {/* KPI cards skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="bg-white p-6 rounded-lg shadow-sm border">
              <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
              <div className="h-8 bg-gray-200 rounded w-1/2 mb-2"></div>
              <div className="h-3 bg-gray-200 rounded w-1/4"></div>
            </div>
          ))}
        </div>

        {/* Charts skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white p-6 rounded-lg shadow-sm border">
              <div className="h-6 bg-gray-200 rounded w-48 mb-4"></div>
              <div className="h-64 bg-gray-200 rounded"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <AlertTriangle className="h-16 w-16 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Error Loading Analytics</h3>
          <p className="text-gray-600 mb-4">Unable to load analytics data. Please try again.</p>
          <Button onClick={handleRefresh}>Retry</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Analytics Dashboard</h1>
          <p className="text-gray-600">
            Real-time insights into employee engagement and survey performance
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Real-time status */}
          {enableRealTime && (
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${
                connectionStatus === 'connected' ? 'bg-green-500' :
                connectionStatus === 'connecting' ? 'bg-yellow-500' : 'bg-red-500'
              }`} />
              <span className="text-sm text-gray-600">
                {connectionStatus === 'connected' ? 'Live' :
                 connectionStatus === 'connecting' ? 'Connecting...' : 'Offline'}
              </span>
            </div>
          )}

          <Select
            value={selectedView}
            onChange={(value) => setSelectedView(value as any)}
            options={viewOptions}
            className="w-48"
          />

          <Select
            value={selectedMetric}
            onChange={(value) => setSelectedMetric(value as string)}
            options={metricOptions}
            className="w-48"
          />

          <Button
            variant="outline"
            onClick={() => setShowFilterPanel(true)}
            icon={<Filter className="h-4 w-4" />}
          >
            Filters
          </Button>

          <Button
            variant="outline"
            onClick={handleRefresh}
            disabled={isRefreshing}
            icon={<RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>

          {allowExport && (
            <Button
              variant="outline"
              onClick={() => setShowExportModal(true)}
              icon={<Download className="h-4 w-4" />}
            >
              Export
            </Button>
          )}
        </div>
      </div>

      {/* Executive Summary */}
      {analyticsData && (
        <ExecutiveSummary
          data={analyticsData}
          keyMetrics={keyMetrics}
          timeRange={filters.timeRange}
        />
      )}

      {/* KPI Widgets */}
      {keyMetrics && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
          <KPIWidget
            title="Total Responses"
            value={formatNumber(keyMetrics.totalResponses.value)}
            change={keyMetrics.totalResponses.change}
            trend={keyMetrics.totalResponses.trend}
            icon={<Users className="h-5 w-5" />}
            color="blue"
            onClick={() => handleDrillDown({ metric: 'responses' }, 'responses')}
          />

          <KPIWidget
            title="Avg Engagement"
            value={formatNumber(keyMetrics.avgEngagement.value, 1)}
            change={keyMetrics.avgEngagement.change}
            trend={keyMetrics.avgEngagement.trend}
            icon={<TrendingUp className="h-5 w-5" />}
            color="green"
            onClick={() => handleDrillDown({ metric: 'engagement' }, 'engagement')}
          />

          <KPIWidget
            title="Response Rate"
            value={formatPercentage(keyMetrics.responseRate.value)}
            change={keyMetrics.responseRate.change}
            trend={keyMetrics.responseRate.trend}
            icon={<Target className="h-5 w-5" />}
            color="purple"
            onClick={() => handleDrillDown({ metric: 'response_rate' }, 'response_rate')}
          />

          <KPIWidget
            title="Completion Rate"
            value={formatPercentage(keyMetrics.completionRate.value)}
            change={keyMetrics.completionRate.change}
            trend={keyMetrics.completionRate.trend}
            icon={<CheckCircle className="h-5 w-5" />}
            color="orange"
            onClick={() => handleDrillDown({ metric: 'completion' }, 'completion')}
          />

          <KPIWidget
            title="Avg Sentiment"
            value={formatNumber(keyMetrics.avgSentiment.value, 1)}
            change={keyMetrics.avgSentiment.change}
            trend={keyMetrics.avgSentiment.trend}
            icon={<Activity className="h-5 w-5" />}
            color="teal"
            onClick={() => handleDrillDown({ metric: 'sentiment' }, 'sentiment')}
          />
        </div>
      )}

      {/* Main Content Area */}
      {selectedView === 'overview' && analyticsData && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column - Main Charts */}
          <div className="lg:col-span-8 space-y-6">
            {/* Engagement Trend Chart */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-blue-600" />
                  Employee Engagement Over Time
                </CardTitle>
                <div className="flex gap-2">
                  <Button
                    variant={comparisonMode === 'departments' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setComparisonMode(comparisonMode === 'departments' ? 'none' : 'departments')}
                  >
                    Compare Departments
                  </Button>
                  <Button variant="ghost" size="sm" icon={<MoreHorizontal className="h-4 w-4" />} />
                </div>
              </CardHeader>
              <CardContent>
                <EngagementTrendChart
                  data={analyticsData.engagementTrends}
                  height={400}
                  showComparison={comparisonMode === 'departments'}
                  onDataPointClick={(data) => handleDrillDown(data, 'engagement_trend')}
                />
              </CardContent>
            </Card>

            {/* Response Rates by Department */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-green-600" />
                  Response Rates by Department
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponseRatesChart
                  data={analyticsData.responseRatesByDepartment}
                  height={350}
                  onBarClick={(data) => handleDrillDown(data, 'department_responses')}
                />
              </CardContent>
            </Card>

            {/* Survey Completion Funnel */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5 text-purple-600" />
                  Survey Completion Funnel
                </CardTitle>
              </CardHeader>
              <CardContent>
                <CompletionFunnelChart
                  data={analyticsData.completionFunnel}
                  height={300}
                  onStageClick={(data) => handleDrillDown(data, 'completion_funnel')}
                />
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Side Panels */}
          <div className="lg:col-span-4 space-y-6">
            {/* Real-time Monitor */}
            {enableRealTime && realTimeData && (
              <RealTimeMonitor
                data={realTimeData}
                connectionStatus={connectionStatus}
              />
            )}

            {/* AI Insights Panel */}
            <AIInsightsPanel
              data={analyticsData}
              insights={analyticsData.aiInsights}
              onInsightClick={(insight) => handleDrillDown(insight, 'ai_insight')}
            />

            {/* Sentiment Analysis */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-teal-600" />
                  Sentiment Analysis
                </CardTitle>
              </CardHeader>
              <CardContent>
                <SentimentAnalysisChart
                  data={analyticsData.sentimentDistribution}
                  height={250}
                  showDetails={true}
                />
              </CardContent>
            </Card>

            {/* Department Comparison */}
            <Card>
              <CardHeader>
                <CardTitle>Top Performing Departments</CardTitle>
              </CardHeader>
              <CardContent>
                <DepartmentComparisonChart
                  data={analyticsData.departmentPerformance}
                  height={200}
                  metric={selectedMetric}
                  onDepartmentClick={(dept) => handleDrillDown(dept, 'department_detail')}
                />
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Detailed View */}
      {selectedView === 'detailed' && analyticsData && (
        <div className="space-y-6">
          {/* Question-level Analytics */}
          <Card>
            <CardHeader>
              <CardTitle>Question-level Analytics</CardTitle>
            </CardHeader>
            <CardContent>
              <QuestionAnalyticsChart
                data={analyticsData.questionAnalytics}
                height={400}
                onQuestionClick={(question) => handleDrillDown(question, 'question_detail')}
              />
            </CardContent>
          </Card>

          {/* Heatmap */}
          <Card>
            <CardHeader>
              <CardTitle>Response Patterns Heatmap</CardTitle>
            </CardHeader>
            <CardContent>
              <HeatmapChart
                data={analyticsData.responsePatterns}
                height={400}
                onCellClick={(cell) => handleDrillDown(cell, 'response_pattern')}
              />
            </CardContent>
          </Card>

          {/* Geographic Distribution */}
          {analyticsData.geographicData && (
            <Card>
              <CardHeader>
                <CardTitle>Geographic Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <GeographicDistributionChart
                  data={analyticsData.geographicData}
                  height={400}
                  onRegionClick={(region) => handleDrillDown(region, 'geographic')}
                />
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Segmentation View */}
      {selectedView === 'segmentation' && analyticsData && (
        <SegmentationView
          data={analyticsData}
          onSegmentClick={handleDrillDown}
        />
      )}

      {/* Modals */}

      {/* Filter Panel Modal */}
      <Modal
        isOpen={showFilterPanel}
        onClose={() => setShowFilterPanel(false)}
        title="Analytics Filters"
        size="lg"
      >
        <ModalBody>
          <FilterPanel
            filters={filters}
            onFiltersChange={handleFilterChange}
            availableDepartments={analyticsData?.departments || []}
            availableRoles={['EMPLOYEE', 'MANAGER', 'HR_ADMIN', 'SUPER_ADMIN']}
            availableSurveyTypes={analyticsData?.surveyTypes || []}
          />
        </ModalBody>
        <ModalFooter>
          <Button
            variant="outline"
            onClick={() => setShowFilterPanel(false)}
          >
            Cancel
          </Button>
          <Button
            onClick={() => setShowFilterPanel(false)}
          >
            Apply Filters
          </Button>
        </ModalFooter>
      </Modal>

      {/* Export Modal */}
      <Modal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        title="Export Analytics Data"
      >
        <ModalBody>
          <div className="space-y-4">
            <p className="text-gray-600">
              Choose the format for exporting your analytics data:
            </p>
            <div className="grid grid-cols-3 gap-4">
              <Button
                variant="outline"
                onClick={() => handleExport('csv')}
                className="h-24 flex-col"
              >
                <div className="text-lg font-bold">CSV</div>
                <div className="text-sm text-gray-500">Spreadsheet format</div>
              </Button>
              <Button
                variant="outline"
                onClick={() => handleExport('xlsx')}
                className="h-24 flex-col"
              >
                <div className="text-lg font-bold">Excel</div>
                <div className="text-sm text-gray-500">Advanced analysis</div>
              </Button>
              <Button
                variant="outline"
                onClick={() => handleExport('pdf')}
                className="h-24 flex-col"
              >
                <div className="text-lg font-bold">PDF</div>
                <div className="text-sm text-gray-500">Report format</div>
              </Button>
            </div>
          </div>
        </ModalBody>
        <ModalFooter>
          <Button
            variant="outline"
            onClick={() => setShowExportModal(false)}
          >
            Cancel
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  );
};

export { AnalyticsDashboard };