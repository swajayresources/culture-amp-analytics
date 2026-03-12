import React from 'react';
import {
  TrendingUp, TrendingDown, Minus, AlertTriangle, CheckCircle,
  Users, Target, Clock, Activity, Lightbulb
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { formatNumber, formatPercentage } from '@/lib/utils';
import type { AnalyticsData, TimeRange } from '@/types';

interface ExecutiveSummaryProps {
  data: AnalyticsData;
  keyMetrics: any;
  timeRange: TimeRange;
}

interface InsightCard {
  id: string;
  type: 'positive' | 'negative' | 'neutral' | 'action';
  title: string;
  description: string;
  metric?: string;
  change?: number;
  priority: 'high' | 'medium' | 'low';
}

const ExecutiveSummary: React.FC<ExecutiveSummaryProps> = ({
  data,
  keyMetrics,
  timeRange
}) => {
  // Generate executive insights based on data patterns
  const generateInsights = (): InsightCard[] => {
    const insights: InsightCard[] = [];

    // Engagement trends
    if (keyMetrics.avgEngagement.trend === 'up' && keyMetrics.avgEngagement.change > 5) {
      insights.push({
        id: 'engagement-up',
        type: 'positive',
        title: 'Employee Engagement Rising',
        description: `Employee engagement has increased by ${formatPercentage(keyMetrics.avgEngagement.change)} compared to the previous period, indicating positive momentum in employee satisfaction.`,
        metric: 'Engagement',
        change: keyMetrics.avgEngagement.change,
        priority: 'high'
      });
    } else if (keyMetrics.avgEngagement.trend === 'down' && keyMetrics.avgEngagement.change < -3) {
      insights.push({
        id: 'engagement-down',
        type: 'negative',
        title: 'Engagement Decline Detected',
        description: `Employee engagement has decreased by ${formatPercentage(Math.abs(keyMetrics.avgEngagement.change))}. This requires immediate attention to identify and address underlying causes.`,
        metric: 'Engagement',
        change: keyMetrics.avgEngagement.change,
        priority: 'high'
      });
    }

    // Response rate analysis
    if (keyMetrics.responseRate.value < 0.6) {
      insights.push({
        id: 'low-response',
        type: 'negative',
        title: 'Low Response Rate Alert',
        description: `Current response rate is ${formatPercentage(keyMetrics.responseRate.value)}, below the recommended 60% threshold. Consider survey fatigue or communication strategies.`,
        metric: 'Response Rate',
        priority: 'high'
      });
    } else if (keyMetrics.responseRate.trend === 'up') {
      insights.push({
        id: 'response-improvement',
        type: 'positive',
        title: 'Response Rate Improvement',
        description: `Response rate has improved to ${formatPercentage(keyMetrics.responseRate.value)}, showing better employee engagement with surveys.`,
        metric: 'Response Rate',
        priority: 'medium'
      });
    }

    // Completion funnel insights
    if (data.completionFunnel) {
      const dropOffStage = data.completionFunnel.stages.find(stage =>
        stage.dropOffRate > 0.3
      );

      if (dropOffStage) {
        insights.push({
          id: 'completion-issue',
          type: 'action',
          title: 'Survey Completion Issue',
          description: `High drop-off rate (${formatPercentage(dropOffStage.dropOffRate)}) detected at "${dropOffStage.name}". Review survey length and question complexity.`,
          priority: 'medium'
        });
      }
    }

    // Sentiment analysis insights
    if (keyMetrics.avgSentiment.value < 0.3) {
      insights.push({
        id: 'negative-sentiment',
        type: 'negative',
        title: 'Negative Sentiment Alert',
        description: `Overall sentiment score is ${formatNumber(keyMetrics.avgSentiment.value, 1)}/1.0, indicating concerning employee sentiment patterns that need addressing.`,
        metric: 'Sentiment',
        priority: 'high'
      });
    } else if (keyMetrics.avgSentiment.value > 0.7) {
      insights.push({
        id: 'positive-sentiment',
        type: 'positive',
        title: 'Strong Positive Sentiment',
        description: `Excellent sentiment score of ${formatNumber(keyMetrics.avgSentiment.value, 1)}/1.0 reflects positive employee attitudes and workplace satisfaction.`,
        metric: 'Sentiment',
        priority: 'low'
      });
    }

    // Department performance variance
    if (data.departmentPerformance) {
      const performanceVariance = Math.max(...data.departmentPerformance.map(d => d.engagement)) -
                                 Math.min(...data.departmentPerformance.map(d => d.engagement));

      if (performanceVariance > 2.0) {
        insights.push({
          id: 'department-variance',
          type: 'action',
          title: 'Department Performance Variance',
          description: `Significant engagement variance (${formatNumber(performanceVariance, 1)} points) between departments suggests need for targeted interventions.`,
          priority: 'medium'
        });
      }
    }

    return insights.slice(0, 4); // Show top 4 insights
  };

  const insights = generateInsights();

  const getInsightIcon = (type: InsightCard['type']) => {
    switch (type) {
      case 'positive':
        return <CheckCircle className="h-5 w-5 text-green-600" />;
      case 'negative':
        return <AlertTriangle className="h-5 w-5 text-red-600" />;
      case 'action':
        return <Lightbulb className="h-5 w-5 text-orange-600" />;
      default:
        return <Activity className="h-5 w-5 text-blue-600" />;
    }
  };

  const getInsightBadgeColor = (priority: InsightCard['priority']) => {
    switch (priority) {
      case 'high':
        return 'bg-red-100 text-red-800';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800';
      case 'low':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatTimeRange = (timeRange: TimeRange) => {
    const start = new Date(timeRange.start).toLocaleDateString();
    const end = new Date(timeRange.end).toLocaleDateString();
    return `${start} - ${end}`;
  };

  return (
    <div className="space-y-6">
      {/* Summary Header */}
      <Card className="bg-gradient-to-r from-blue-600 to-purple-600 text-white">
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle className="text-2xl font-bold mb-2">
                Executive Summary
              </CardTitle>
              <p className="text-blue-100">
                Period: {formatTimeRange(timeRange)} •
                {formatNumber(keyMetrics.totalResponses.value)} total responses
              </p>
            </div>
            <div className="mt-4 md:mt-0">
              <div className="text-right">
                <div className="text-3xl font-bold">
                  {formatNumber(keyMetrics.avgEngagement.value, 1)}
                </div>
                <div className="text-blue-100">Overall Engagement Score</div>
              </div>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Key Insights Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {insights.map((insight) => (
          <Card key={insight.id} className="hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0">
                  {getInsightIcon(insight.type)}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="font-semibold text-gray-900">{insight.title}</h3>
                    <Badge className={getInsightBadgeColor(insight.priority)}>
                      {insight.priority} priority
                    </Badge>
                  </div>
                  <p className="text-gray-600 text-sm leading-relaxed">
                    {insight.description}
                  </p>
                  {insight.change && (
                    <div className="mt-3 flex items-center gap-2">
                      {insight.change > 0 ? (
                        <TrendingUp className="h-4 w-4 text-green-600" />
                      ) : (
                        <TrendingDown className="h-4 w-4 text-red-600" />
                      )}
                      <span className={`text-sm font-medium ${
                        insight.change > 0 ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {insight.change > 0 ? '+' : ''}{formatPercentage(insight.change)} change
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Detailed Metrics Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-blue-600" />
            Detailed Performance Metrics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Response Volume */}
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <div className="flex items-center justify-center mb-2">
                <Users className="h-6 w-6 text-blue-600" />
              </div>
              <div className="text-2xl font-bold text-gray-900 mb-1">
                {formatNumber(keyMetrics.totalResponses.value)}
              </div>
              <div className="text-sm text-gray-600 mb-2">Total Responses</div>
              <div className="flex items-center justify-center gap-1">
                {keyMetrics.totalResponses.trend === 'up' ? (
                  <TrendingUp className="h-3 w-3 text-green-600" />
                ) : keyMetrics.totalResponses.trend === 'down' ? (
                  <TrendingDown className="h-3 w-3 text-red-600" />
                ) : (
                  <Minus className="h-3 w-3 text-gray-400" />
                )}
                <span className={`text-xs ${
                  keyMetrics.totalResponses.trend === 'up' ? 'text-green-600' :
                  keyMetrics.totalResponses.trend === 'down' ? 'text-red-600' : 'text-gray-600'
                }`}>
                  {Math.abs(keyMetrics.totalResponses.change)}% vs prev
                </span>
              </div>
            </div>

            {/* Completion Performance */}
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <div className="flex items-center justify-center mb-2">
                <Target className="h-6 w-6 text-green-600" />
              </div>
              <div className="text-2xl font-bold text-gray-900 mb-1">
                {formatPercentage(keyMetrics.completionRate.value)}
              </div>
              <div className="text-sm text-gray-600 mb-2">Completion Rate</div>
              <div className="flex items-center justify-center gap-1">
                {keyMetrics.completionRate.trend === 'up' ? (
                  <TrendingUp className="h-3 w-3 text-green-600" />
                ) : keyMetrics.completionRate.trend === 'down' ? (
                  <TrendingDown className="h-3 w-3 text-red-600" />
                ) : (
                  <Minus className="h-3 w-3 text-gray-400" />
                )}
                <span className={`text-xs ${
                  keyMetrics.completionRate.trend === 'up' ? 'text-green-600' :
                  keyMetrics.completionRate.trend === 'down' ? 'text-red-600' : 'text-gray-600'
                }`}>
                  {Math.abs(keyMetrics.completionRate.change)}% vs prev
                </span>
              </div>
            </div>

            {/* Response Time */}
            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <div className="flex items-center justify-center mb-2">
                <Clock className="h-6 w-6 text-purple-600" />
              </div>
              <div className="text-2xl font-bold text-gray-900 mb-1">
                {data.averageResponseTime ? `${Math.round(data.averageResponseTime / 60)}m` : 'N/A'}
              </div>
              <div className="text-sm text-gray-600 mb-2">Avg Response Time</div>
              <div className="text-xs text-gray-600">
                Per survey completion
              </div>
            </div>

            {/* Participation Rate */}
            <div className="text-center p-4 bg-orange-50 rounded-lg">
              <div className="flex items-center justify-center mb-2">
                <Activity className="h-6 w-6 text-orange-600" />
              </div>
              <div className="text-2xl font-bold text-gray-900 mb-1">
                {formatPercentage(keyMetrics.responseRate.value)}
              </div>
              <div className="text-sm text-gray-600 mb-2">Participation Rate</div>
              <div className="flex items-center justify-center gap-1">
                {keyMetrics.responseRate.trend === 'up' ? (
                  <TrendingUp className="h-3 w-3 text-green-600" />
                ) : keyMetrics.responseRate.trend === 'down' ? (
                  <TrendingDown className="h-3 w-3 text-red-600" />
                ) : (
                  <Minus className="h-3 w-3 text-gray-400" />
                )}
                <span className={`text-xs ${
                  keyMetrics.responseRate.trend === 'up' ? 'text-green-600' :
                  keyMetrics.responseRate.trend === 'down' ? 'text-red-600' : 'text-gray-600'
                }`}>
                  {Math.abs(keyMetrics.responseRate.change)}% vs prev
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Recommendations */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-yellow-600" />
            Strategic Recommendations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {insights.filter(insight => insight.type === 'action' || insight.type === 'negative').length > 0 ? (
              insights
                .filter(insight => insight.type === 'action' || insight.type === 'negative')
                .map((insight, index) => (
                  <div key={insight.id} className="flex items-start gap-3 p-4 bg-gray-50 rounded-lg">
                    <div className="flex-shrink-0 w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold">
                      {index + 1}
                    </div>
                    <div>
                      <h4 className="font-medium text-gray-900 mb-1">{insight.title}</h4>
                      <p className="text-sm text-gray-600">{insight.description}</p>
                    </div>
                  </div>
                ))
            ) : (
              <div className="text-center py-6">
                <CheckCircle className="h-12 w-12 text-green-600 mx-auto mb-3" />
                <h4 className="font-medium text-gray-900 mb-1">All Systems Operating Well</h4>
                <p className="text-sm text-gray-600">
                  No critical issues detected. Continue monitoring key metrics for optimal performance.
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export { ExecutiveSummary };