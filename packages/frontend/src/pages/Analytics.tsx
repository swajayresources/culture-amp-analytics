import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  Users,
  Brain,
  Target,
  AlertTriangle,
  CheckCircle,
  Calendar,
  Filter,
  Download,
  RefreshCw
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, KPICard } from '@/components/ui';
import { LineChart, BarChart, DoughnutChart } from '@/components/charts';
import { LoadingSpinner } from '@/components/layout';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { DateRangePicker } from '@/components/ui/DateRangePicker';
import { Badge } from '@/components/ui/Badge';
import {
  useAnalyticsData,
  useSentimentAnalysis,
  useEngagementRisks,
  useRecommendations,
  useExportData
} from '@/hooks';
import { useAnalyticsStore, useUIStore } from '@/stores';
import { cn, formatDate, formatNumber, formatPercentage } from '@/lib/utils';
import { CHART_COLORS, AI_CONFIDENCE_THRESHOLDS, DATE_RANGE_PRESETS } from '@/lib/constants';
import type { DateRange, AnalyticsFilter, SentimentData, EngagementRisk } from '@/types';

const Analytics: React.FC = () => {
  const [selectedPeriod, setSelectedPeriod] = useState('30d');
  const [selectedDepartment, setSelectedDepartment] = useState('all');
  const [selectedMetric, setSelectedMetric] = useState('sentiment');
  const [showAIInsights, setShowAIInsights] = useState(true);

  const { dateRange, setDateRange, filters, setFilters } = useAnalyticsStore();
  const { isMobile } = useUIStore();

  // Data hooks
  const {
    data: analyticsData,
    isLoading: analyticsLoading,
    error: analyticsError,
    refetch: refetchAnalytics
  } = useAnalyticsData({ dateRange, filters });

  const {
    data: sentimentData,
    isLoading: sentimentLoading
  } = useSentimentAnalysis({ dateRange, filters });

  const {
    data: engagementRisks,
    isLoading: risksLoading
  } = useEngagementRisks({ dateRange, filters });

  const {
    data: recommendations,
    isLoading: recommendationsLoading
  } = useRecommendations({ dateRange, filters });

  const exportData = useExportData();

  const isLoading = analyticsLoading || sentimentLoading || risksLoading || recommendationsLoading;

  // Handle period change
  useEffect(() => {
    const preset = DATE_RANGE_PRESETS.find(p => p.value === selectedPeriod);
    if (preset) {
      const end = new Date();
      let start: Date;

      switch (preset.value) {
        case '7d':
          start = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
          break;
        case '30d':
          start = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
          break;
        case '3m':
          start = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
          break;
        case '6m':
          start = new Date(Date.now() - 180 * 24 * 60 * 60 * 1000);
          break;
        case '1y':
          start = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000);
          break;
        default:
          start = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      }

      setDateRange({ start, end });
    }
  }, [selectedPeriod, setDateRange]);

  const handleExport = async (format: string) => {
    try {
      await exportData.mutateAsync({
        type: 'analytics',
        format,
        dateRange,
        filters
      });
    } catch (error) {
      console.error('Export failed:', error);
    }
  };

  const handleRefresh = () => {
    refetchAnalytics();
  };

  // Prepare chart data
  const sentimentTrendData = {
    labels: sentimentData?.trend?.map(item => formatDate(item.date, 'MMM dd')) || [],
    datasets: [
      {
        label: 'Positive',
        data: sentimentData?.trend?.map(item => item.positive) || [],
        color: CHART_COLORS.sentiment.positive,
        fill: false
      },
      {
        label: 'Neutral',
        data: sentimentData?.trend?.map(item => item.neutral) || [],
        color: CHART_COLORS.sentiment.neutral,
        fill: false
      },
      {
        label: 'Negative',
        data: sentimentData?.trend?.map(item => item.negative) || [],
        color: CHART_COLORS.sentiment.negative,
        fill: false
      }
    ]
  };

  const departmentSentimentData = {
    labels: sentimentData?.byDepartment?.map(dept => dept.name) || [],
    datasets: [{
      label: 'Average Sentiment Score',
      data: sentimentData?.byDepartment?.map(dept => dept.score) || [],
      color: CHART_COLORS.departments
    }]
  };

  const engagementRiskData = {
    labels: ['Low Risk', 'Medium Risk', 'High Risk'],
    values: [
      engagementRisks?.summary?.lowRisk || 0,
      engagementRisks?.summary?.mediumRisk || 0,
      engagementRisks?.summary?.highRisk || 0
    ],
    colors: ['#10B981', '#F59E0B', '#EF4444']
  };

  const kpiCards = [
    {
      id: 'overall-sentiment',
      title: 'Overall Sentiment',
      value: sentimentData?.overall ? `${(sentimentData.overall.score * 100).toFixed(1)}%` : '0%',
      icon: Brain,
      color: 'blue',
      change: {
        value: sentimentData?.overall?.change || 0,
        trend: (sentimentData?.overall?.change || 0) >= 0 ? 'up' : 'down',
        period: 'vs last month'
      }
    },
    {
      id: 'high-risk-employees',
      title: 'High Risk Employees',
      value: engagementRisks?.summary?.highRisk || 0,
      icon: AlertTriangle,
      color: 'red',
      change: {
        value: engagementRisks?.summary?.highRiskChange || 0,
        trend: (engagementRisks?.summary?.highRiskChange || 0) <= 0 ? 'up' : 'down',
        period: 'vs last month'
      }
    },
    {
      id: 'engagement-score',
      title: 'Engagement Score',
      value: analyticsData?.engagement ? `${(analyticsData.engagement.score * 100).toFixed(1)}%` : '0%',
      icon: Target,
      color: 'green',
      change: {
        value: analyticsData?.engagement?.change || 0,
        trend: (analyticsData?.engagement?.change || 0) >= 0 ? 'up' : 'down',
        period: 'vs last month'
      }
    },
    {
      id: 'action-items',
      title: 'Action Items',
      value: recommendations?.summary?.total || 0,
      icon: CheckCircle,
      color: 'purple',
      change: {
        value: recommendations?.summary?.completed || 0,
        trend: 'neutral',
        period: 'completed'
      }
    }
  ];

  if (isLoading) {
    return <LoadingSpinner text="Loading analytics..." overlay />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Advanced Analytics</h1>
          <p className="text-gray-600">
            AI-powered insights and sentiment analysis for {formatDate(dateRange.start)} - {formatDate(dateRange.end)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Select
            value={selectedPeriod}
            onChange={setSelectedPeriod}
            options={DATE_RANGE_PRESETS}
            className="min-w-36"
          />

          <Select
            value={selectedDepartment}
            onChange={setSelectedDepartment}
            options={[
              { label: 'All Departments', value: 'all' },
              { label: 'Engineering', value: 'engineering' },
              { label: 'Marketing', value: 'marketing' },
              { label: 'Sales', value: 'sales' },
              { label: 'HR', value: 'hr' }
            ]}
            className="min-w-40"
          />

          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            icon={<RefreshCw className="h-4 w-4" />}
          >
            Refresh
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => handleExport('xlsx')}
            loading={exportData.isPending}
            icon={<Download className="h-4 w-4" />}
          >
            Export
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {kpiCards.map((card) => (
          <KPICard key={card.id} {...card} />
        ))}
      </div>

      {/* Main Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sentiment Trend */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-blue-600" />
              Sentiment Trend Analysis
            </CardTitle>
          </CardHeader>
          <CardContent>
            <LineChart
              data={sentimentTrendData}
              height={300}
              loading={sentimentLoading}
              options={{
                plugins: {
                  legend: {
                    display: true,
                    position: 'bottom' as const
                  }
                },
                scales: {
                  y: {
                    beginAtZero: true,
                    max: 1,
                    ticks: {
                      callback: (value) => `${(Number(value) * 100).toFixed(0)}%`
                    }
                  }
                }
              }}
            />
          </CardContent>
        </Card>
      </div>

      {/* Secondary Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Department Sentiment */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-green-600" />
              Sentiment by Department
            </CardTitle>
          </CardHeader>
          <CardContent>
            <BarChart
              data={departmentSentimentData}
              height={250}
              loading={sentimentLoading}
              options={{
                indexAxis: 'y' as const,
                plugins: {
                  legend: {
                    display: false
                  }
                },
                scales: {
                  x: {
                    beginAtZero: true,
                    max: 1,
                    ticks: {
                      callback: (value) => `${(Number(value) * 100).toFixed(0)}%`
                    }
                  }
                }
              }}
            />
          </CardContent>
        </Card>

        {/* Engagement Risk Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-orange-600" />
              Engagement Risk
            </CardTitle>
          </CardHeader>
          <CardContent>
            <DoughnutChart
              data={engagementRiskData}
              height={250}
              loading={risksLoading}
              showLegend={true}
            />
          </CardContent>
        </Card>
      </div>

      {/* AI Insights & Recommendations */}
      {showAIInsights && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* High-Risk Employees */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-red-600" />
                  High-Risk Employees
                </div>
                <Badge variant="destructive">
                  {engagementRisks?.highRiskEmployees?.length || 0}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {engagementRisks?.highRiskEmployees?.map((employee, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">{employee.name}</p>
                      <p className="text-xs text-gray-600">{employee.department}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge size="sm" variant="destructive">
                          Risk: {(employee.riskScore * 100).toFixed(0)}%
                        </Badge>
                        {employee.confidence >= AI_CONFIDENCE_THRESHOLDS.HIGH && (
                          <Badge size="sm" variant="outline">
                            High Confidence
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="text-xs text-gray-500">
                      Last Survey: {formatDate(employee.lastSurveyDate)}
                    </div>
                  </div>
                ))}

                {(!engagementRisks?.highRiskEmployees || engagementRisks.highRiskEmployees.length === 0) && (
                  <p className="text-sm text-gray-500 text-center py-8">
                    No high-risk employees identified
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* AI Recommendations */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Brain className="h-5 w-5 text-purple-600" />
                  AI Recommendations
                </div>
                <Badge variant="secondary">
                  {recommendations?.items?.length || 0}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {recommendations?.items?.map((rec, index) => (
                  <div key={index} className="p-3 bg-blue-50 rounded-lg">
                    <div className="flex items-start justify-between mb-2">
                      <Badge
                        size="sm"
                        variant={
                          rec.priority === 'high' ? 'destructive' :
                          rec.priority === 'medium' ? 'default' : 'secondary'
                        }
                      >
                        {rec.priority} Priority
                      </Badge>
                      <span className="text-xs text-gray-500">{rec.category}</span>
                    </div>
                    <p className="text-sm font-medium text-gray-900 mb-1">{rec.title}</p>
                    <p className="text-xs text-gray-600">{rec.description}</p>
                    {rec.confidence && (
                      <div className="mt-2">
                        <span className="text-xs text-gray-500">
                          Confidence: {(rec.confidence * 100).toFixed(0)}%
                        </span>
                      </div>
                    )}
                  </div>
                ))}

                {(!recommendations?.items || recommendations.items.length === 0) && (
                  <p className="text-sm text-gray-500 text-center py-8">
                    No recommendations available
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Key Insights Summary */}
      {analyticsData?.insights && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-indigo-600" />
              Key Insights Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {analyticsData.insights.map((insight, index) => (
                <div key={index} className="p-4 bg-indigo-50 rounded-lg border border-indigo-200">
                  <div className="flex items-start justify-between mb-2">
                    <Badge size="sm" variant="secondary">
                      {insight.category}
                    </Badge>
                    {insight.confidence >= AI_CONFIDENCE_THRESHOLDS.HIGH && (
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    )}
                  </div>
                  <p className="text-sm text-indigo-800">{insight.text}</p>
                  <div className="mt-2 flex items-center justify-between text-xs text-indigo-600">
                    <span>Impact: {insight.impact || 'Medium'}</span>
                    <span>Confidence: {(insight.confidence * 100).toFixed(0)}%</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export { Analytics };