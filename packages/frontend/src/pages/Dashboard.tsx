import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  FileText,
  Users,
  TrendingUp,
  Clock,
  AlertCircle,
  CheckCircle2,
  Activity
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, KPICard } from '@/components/ui';
import { LineChart, BarChart, DoughnutChart } from '@/components/charts';
import { LoadingSpinner } from '@/components/layout';
import { useDashboardStats, useAnalyticsCalculations, useSurveyRealTime } from '@/hooks';
import { useAnalyticsStore, useUIStore } from '@/stores';
import { cn, formatDate } from '@/lib/utils';
import { CHART_COLORS, SURVEY_CATEGORY_COLORS } from '@/lib/constants';
import type { DashboardStats, KPICard as KPICardType } from '@/types';

const Dashboard: React.FC = () => {
  const { stats, isLoading, error, refetch } = useDashboardStats();
  const { dateRange } = useAnalyticsStore();
  const { setLoading } = useUIStore();
  const { calculateResponseTrend } = useAnalyticsCalculations();

  // Real-time updates
  const { subscribeToSurveyUpdates } = useSurveyRealTime();

  useEffect(() => {
    setLoading('dashboard', isLoading);
    return () => setLoading('dashboard', false);
  }, [isLoading, setLoading]);

  // Subscribe to real-time updates
  useEffect(() => {
    const unsubscribe = subscribeToSurveyUpdates((update) => {
      if (update.type === 'analytics_update') {
        refetch();
      }
    });

    return unsubscribe;
  }, [subscribeToSurveyUpdates, refetch]);

  if (isLoading) {
    return <LoadingSpinner text="Loading dashboard..." overlay />;
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Failed to load dashboard</h3>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={() => refetch()}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const kpiCards: KPICardType[] = [
    {
      id: 'total-surveys',
      title: 'Total Surveys',
      value: stats?.summary.totalSurveys || 0,
      icon: FileText,
      color: 'blue',
      change: {
        value: 12,
        trend: 'up',
        period: 'last month'
      }
    },
    {
      id: 'active-surveys',
      title: 'Active Surveys',
      value: stats?.summary.activeSurveys || 0,
      icon: Activity,
      color: 'green',
      change: {
        value: 5,
        trend: 'up',
        period: 'last week'
      }
    },
    {
      id: 'total-responses',
      title: 'Total Responses',
      value: stats?.summary.totalResponses || 0,
      icon: Users,
      color: 'purple',
      change: {
        value: 18,
        trend: 'up',
        period: 'last month'
      }
    },
    {
      id: 'completion-rate',
      title: 'Avg Completion Rate',
      value: `${(stats?.summary.averageCompletionRate || 0).toFixed(1)}%`,
      icon: CheckCircle2,
      color: 'yellow',
      change: {
        value: 3,
        trend: 'up',
        period: 'last month'
      }
    }
  ];

  // Prepare chart data
  const completionTrendData = {
    labels: stats?.completionRates.map(item =>
      formatDate(item.week, 'MMM dd')
    ) || [],
    datasets: [{
      label: 'Completion Rate',
      data: stats?.completionRates.map(item =>
        item.surveys > 0 ? (item.responses / item.surveys * 100) : 0
      ) || [],
      color: CHART_COLORS.primary[0],
      fill: true,
      tension: 0.4
    }]
  };

  const categoryDistributionData = {
    labels: stats?.topCategories.map(cat =>
      cat.category.replace('_', ' ')
    ) || [],
    values: stats?.topCategories.map(cat => cat._count.category) || [],
    colors: stats?.topCategories.map(cat =>
      SURVEY_CATEGORY_COLORS[cat.category]
    ) || []
  };

  const monthlyResponsesData = {
    labels: stats?.completionRates.map(item =>
      formatDate(item.week, 'MMM dd')
    ) || [],
    datasets: [{
      label: 'Responses',
      data: stats?.completionRates.map(item => item.responses) || [],
      color: CHART_COLORS.primary[1]
    }]
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600">
            Analytics overview for {formatDate(dateRange.start)} - {formatDate(dateRange.end)}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => refetch()}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {kpiCards.map((card) => (
          <KPICard
            key={card.id}
            {...card}
            className="hover:shadow-md transition-shadow cursor-pointer"
          />
        ))}
      </div>

      {/* Main Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Completion Trend */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-blue-600" />
              Completion Rate Trend
            </CardTitle>
          </CardHeader>
          <CardContent>
            <LineChart
              data={completionTrendData}
              height={250}
              loading={isLoading}
              options={{
                scales: {
                  y: {
                    beginAtZero: true,
                    max: 100,
                    ticks: {
                      callback: (value) => `${value}%`
                    }
                  }
                }
              }}
            />
          </CardContent>
        </Card>

        {/* Survey Categories */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-green-600" />
              Survey Categories
            </CardTitle>
          </CardHeader>
          <CardContent>
            <DoughnutChart
              data={categoryDistributionData}
              height={250}
              loading={isLoading}
              showLegend={true}
              onSegmentClick={(index, value, label) => {
                console.log(`Clicked ${label}: ${value}`);
              }}
            />
          </CardContent>
        </Card>
      </div>

      {/* Secondary Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Responses */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-purple-600" />
              Response Volume
            </CardTitle>
          </CardHeader>
          <CardContent>
            <BarChart
              data={monthlyResponsesData}
              height={200}
              loading={isLoading}
              options={{
                plugins: {
                  legend: {
                    display: false
                  }
                }
              }}
            />
          </CardContent>
        </Card>

        {/* Recent Surveys */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-orange-600" />
              Recent Surveys
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {stats?.recentSurveys.slice(0, 5).map((survey) => (
                <div key={survey.id} className="flex items-center justify-between">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {survey.title}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={cn(
                        'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium',
                        survey.status === 'ACTIVE' && 'bg-green-100 text-green-800',
                        survey.status === 'DRAFT' && 'bg-gray-100 text-gray-800',
                        survey.status === 'COMPLETED' && 'bg-blue-100 text-blue-800'
                      )}>
                        {survey.status}
                      </span>
                      <span className="text-xs text-gray-500">
                        {formatDate(survey.createdAt, 'MMM d')}
                      </span>
                    </div>
                  </div>
                  <div className="text-sm text-gray-500">
                    {survey._count.surveyResponses} responses
                  </div>
                </div>
              ))}

              {(!stats?.recentSurveys || stats.recentSurveys.length === 0) && (
                <p className="text-sm text-gray-500 text-center py-4">
                  No recent surveys found
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* AI Insights (if available) */}
      {stats?.summary.hasAiInsights && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-indigo-600" />
              AI Insights
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {stats.summary.topInsights?.map((insight, index) => (
                <div key={index} className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <p className="text-sm text-blue-800">{insight}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 pt-4 border-t border-gray-200">
              <p className="text-xs text-gray-500">
                Average sentiment: <span className="font-medium">{stats.summary.avgSentiment}</span>
                {' • '}
                {stats.summary.totalAnalyzedSurveys} surveys analyzed
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export { Dashboard };