import React, { useState, useMemo } from 'react';
import {
  PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, RadialBarChart, RadialBar,
  ComposedChart, Area, Line
} from 'recharts';
import { Activity, TrendingUp, Smile, Frown, Meh, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';

interface SentimentData {
  category: 'positive' | 'neutral' | 'negative';
  count: number;
  percentage: number;
  trend?: number;
  keywords?: string[];
  avgScore?: number;
  departmentBreakdown?: {
    department: string;
    count: number;
    percentage: number;
  }[];
}

interface TimeSeriesSentiment {
  date: string;
  positive: number;
  neutral: number;
  negative: number;
  overallScore: number;
}

interface SentimentAnalysisChartProps {
  data: SentimentData[];
  timeSeriesData?: TimeSeriesSentiment[];
  height?: number;
  showDetails?: boolean;
  showTrend?: boolean;
  viewType?: 'pie' | 'bar' | 'radial' | 'trend';
  onSegmentClick?: (data: SentimentData) => void;
  loading?: boolean;
}

const SentimentAnalysisChart: React.FC<SentimentAnalysisChartProps> = ({
  data,
  timeSeriesData = [],
  height = 300,
  showDetails = true,
  showTrend = false,
  viewType = 'pie',
  onSegmentClick,
  loading = false
}) => {
  const [selectedView, setSelectedView] = useState<'overview' | 'departments' | 'trend'>('overview');
  const [showKeywords, setShowKeywords] = useState(false);

  // Color scheme for sentiment categories
  const SENTIMENT_COLORS = {
    positive: '#10B981',
    neutral: '#F59E0B',
    negative: '#EF4444'
  };

  // Process data for different visualizations
  const processedData = useMemo(() => {
    if (!data || data.length === 0) return [];

    return data.map(item => ({
      ...item,
      name: item.category.charAt(0).toUpperCase() + item.category.slice(1),
      color: SENTIMENT_COLORS[item.category],
      icon: item.category === 'positive' ? '😊' :
            item.category === 'negative' ? '😟' : '😐'
    }));
  }, [data]);

  // Calculate overall sentiment score and trends
  const sentimentMetrics = useMemo(() => {
    if (!processedData.length) return null;

    const totalResponses = processedData.reduce((sum, item) => sum + item.count, 0);
    const weightedScore = processedData.reduce((sum, item) => {
      const weight = item.category === 'positive' ? 1 :
                    item.category === 'neutral' ? 0.5 : 0;
      return sum + (item.count * weight);
    }, 0);

    const overallScore = totalResponses > 0 ? (weightedScore / totalResponses) : 0;
    const positiveRatio = processedData.find(d => d.category === 'positive')?.percentage || 0;
    const negativeRatio = processedData.find(d => d.category === 'negative')?.percentage || 0;
    const sentimentBalance = positiveRatio - negativeRatio;

    // Determine sentiment health
    const health = overallScore >= 0.7 ? 'excellent' :
                  overallScore >= 0.5 ? 'good' :
                  overallScore >= 0.3 ? 'fair' : 'poor';

    return {
      overallScore,
      positiveRatio,
      negativeRatio,
      sentimentBalance,
      health,
      totalResponses,
      dominantSentiment: processedData.reduce((max, item) =>
        item.count > max.count ? item : max
      )
    };
  }, [processedData]);

  // Custom tooltip for pie chart
  const CustomPieTooltip = ({ active, payload }: any) => {
    if (!active || !payload || !payload.length) return null;

    const data = payload[0].payload;

    return (
      <div className="bg-white p-4 border border-gray-200 rounded-lg shadow-lg">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-lg">{data.icon}</span>
          <span className="font-medium text-gray-900">{data.name} Sentiment</span>
        </div>
        <div className="space-y-1">
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">Count:</span>
            <span className="text-sm font-medium">{data.count.toLocaleString()}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">Percentage:</span>
            <span className="text-sm font-medium">{data.percentage.toFixed(1)}%</span>
          </div>
          {data.avgScore && (
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Avg Score:</span>
              <span className="text-sm font-medium">{data.avgScore.toFixed(2)}</span>
            </div>
          )}
          {data.trend && (
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Trend:</span>
              <span className={`text-sm font-medium ${
                data.trend > 0 ? 'text-green-600' : data.trend < 0 ? 'text-red-600' : 'text-gray-600'
              }`}>
                {data.trend > 0 ? '+' : ''}{data.trend.toFixed(1)}%
              </span>
            </div>
          )}
        </div>
        {data.keywords && data.keywords.length > 0 && showKeywords && (
          <div className="mt-3 pt-2 border-t border-gray-200">
            <div className="text-xs text-gray-500 mb-1">Top Keywords:</div>
            <div className="flex flex-wrap gap-1">
              {data.keywords.slice(0, 5).map((keyword, index) => (
                <Badge key={index} variant="outline" className="text-xs">
                  {keyword}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  // Custom label for pie chart
  const renderCustomLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percentage }: any) => {
    const RADIAN = Math.PI / 180;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    if (percentage < 5) return null; // Don't show label for small slices

    return (
      <text
        x={x}
        y={y}
        fill="white"
        textAnchor={x > cx ? 'start' : 'end'}
        dominantBaseline="central"
        fontSize="12"
        fontWeight="bold"
      >
        {`${percentage.toFixed(0)}%`}
      </text>
    );
  };

  const viewOptions = [
    { label: 'Pie Chart', value: 'pie' },
    { label: 'Bar Chart', value: 'bar' },
    { label: 'Radial Chart', value: 'radial' },
    { label: 'Trend Analysis', value: 'trend' }
  ];

  if (loading) {
    return (
      <div className="relative">
        <div className="absolute inset-0 flex items-center justify-center bg-gray-50 rounded-lg z-10">
          <div className="text-center">
            <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
            <p className="text-sm text-gray-600">Analyzing sentiment...</p>
          </div>
        </div>
        <div className="h-64 opacity-30">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={[]} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  }

  if (!processedData || processedData.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 bg-gray-50 rounded-lg">
        <div className="text-center">
          <Activity className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Sentiment Data</h3>
          <p className="text-gray-600">Sentiment analysis will appear here once responses include text feedback.</p>
        </div>
      </div>
    );
  }

  const renderChart = () => {
    switch (viewType) {
      case 'bar':
        return (
          <BarChart data={processedData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 12 }}
            />
            <YAxis
              tick={{ fontSize: 12 }}
              label={{ value: 'Response Count', angle: -90, position: 'insideLeft' }}
            />
            <Tooltip content={<CustomPieTooltip />} />
            <Bar dataKey="count" radius={[4, 4, 0, 0]} onClick={onSegmentClick}>
              {processedData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        );

      case 'radial':
        return (
          <RadialBarChart
            data={processedData}
            cx="50%"
            cy="50%"
            innerRadius="20%"
            outerRadius="80%"
            startAngle={90}
            endAngle={-270}
          >
            <RadialBar
              dataKey="percentage"
              cornerRadius={10}
              fill="#8884d8"
              onClick={onSegmentClick}
            >
              {processedData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </RadialBar>
            <Tooltip content={<CustomPieTooltip />} />
            <Legend
              iconSize={12}
              layout="vertical"
              align="right"
              verticalAlign="middle"
            />
          </RadialBarChart>
        );

      case 'trend':
        if (!timeSeriesData.length) {
          return (
            <div className="flex items-center justify-center h-64 text-gray-500">
              No trend data available
            </div>
          );
        }
        return (
          <ComposedChart data={timeSeriesData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 12 }}
              tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric'
              })}
            />
            <YAxis
              yAxisId="left"
              tick={{ fontSize: 12 }}
              label={{ value: 'Response Count', angle: -90, position: 'insideLeft' }}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              tick={{ fontSize: 12 }}
              label={{ value: 'Overall Score', angle: 90, position: 'insideRight' }}
            />
            <Tooltip />
            <Legend />

            <Area
              yAxisId="left"
              type="monotone"
              dataKey="positive"
              stackId="1"
              stroke={SENTIMENT_COLORS.positive}
              fill={SENTIMENT_COLORS.positive}
              fillOpacity={0.6}
              name="Positive"
            />
            <Area
              yAxisId="left"
              type="monotone"
              dataKey="neutral"
              stackId="1"
              stroke={SENTIMENT_COLORS.neutral}
              fill={SENTIMENT_COLORS.neutral}
              fillOpacity={0.6}
              name="Neutral"
            />
            <Area
              yAxisId="left"
              type="monotone"
              dataKey="negative"
              stackId="1"
              stroke={SENTIMENT_COLORS.negative}
              fill={SENTIMENT_COLORS.negative}
              fillOpacity={0.6}
              name="Negative"
            />

            <Line
              yAxisId="right"
              type="monotone"
              dataKey="overallScore"
              stroke="#3B82F6"
              strokeWidth={3}
              dot={{ fill: '#3B82F6', strokeWidth: 2, r: 4 }}
              name="Overall Score"
            />
          </ComposedChart>
        );

      default: // pie
        return (
          <PieChart margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
            <Pie
              data={processedData}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={renderCustomLabel}
              outerRadius={Math.min(height * 0.35, 120)}
              fill="#8884d8"
              dataKey="count"
              onClick={onSegmentClick}
            >
              {processedData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} stroke="white" strokeWidth={2} />
              ))}
            </Pie>
            <Tooltip content={<CustomPieTooltip />} />
            {showDetails && (
              <Legend
                iconSize={12}
                layout="horizontal"
                align="center"
                verticalAlign="bottom"
                wrapperStyle={{ paddingTop: '20px' }}
                formatter={(value, entry: any) => (
                  <span style={{ color: entry.color }}>
                    {entry.payload.icon} {value} ({entry.payload.percentage.toFixed(1)}%)
                  </span>
                )}
              />
            )}
          </PieChart>
        );
    }
  };

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-4">
          {sentimentMetrics && (
            <div className="flex items-center gap-2">
              <Badge
                variant={sentimentMetrics.health === 'excellent' ? 'default' :
                        sentimentMetrics.health === 'good' ? 'default' :
                        sentimentMetrics.health === 'fair' ? 'outline' : 'destructive'}
                className={
                  sentimentMetrics.health === 'excellent' ? 'bg-green-100 text-green-800' :
                  sentimentMetrics.health === 'good' ? 'bg-blue-100 text-blue-800' :
                  sentimentMetrics.health === 'fair' ? 'bg-yellow-100 text-yellow-800' : ''
                }
              >
                {sentimentMetrics.health.toUpperCase()}
              </Badge>
              <span className="text-sm text-gray-600">
                Score: {(sentimentMetrics.overallScore * 100).toFixed(0)}%
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Select
            value={viewType}
            onChange={(value) => {/* Handle view type change */}}
            options={viewOptions}
            className="w-36"
          />

          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowKeywords(!showKeywords)}
            icon={showKeywords ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          >
            Keywords
          </Button>
        </div>
      </div>

      {/* Main Chart */}
      <ResponsiveContainer width="100%" height={height}>
        {renderChart()}
      </ResponsiveContainer>

      {/* Sentiment Metrics Summary */}
      {sentimentMetrics && showDetails && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-gray-50 rounded-lg">
          <div className="text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Smile className="h-5 w-5 text-green-600" />
              <span className="font-medium text-gray-900">Positive</span>
            </div>
            <div className="text-2xl font-bold text-green-600">
              {sentimentMetrics.positiveRatio.toFixed(1)}%
            </div>
            <div className="text-xs text-gray-500">
              {processedData.find(d => d.category === 'positive')?.count.toLocaleString()} responses
            </div>
          </div>

          <div className="text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Meh className="h-5 w-5 text-yellow-600" />
              <span className="font-medium text-gray-900">Neutral</span>
            </div>
            <div className="text-2xl font-bold text-yellow-600">
              {processedData.find(d => d.category === 'neutral')?.percentage.toFixed(1)}%
            </div>
            <div className="text-xs text-gray-500">
              {processedData.find(d => d.category === 'neutral')?.count.toLocaleString()} responses
            </div>
          </div>

          <div className="text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Frown className="h-5 w-5 text-red-600" />
              <span className="font-medium text-gray-900">Negative</span>
            </div>
            <div className="text-2xl font-bold text-red-600">
              {sentimentMetrics.negativeRatio.toFixed(1)}%
            </div>
            <div className="text-xs text-gray-500">
              {processedData.find(d => d.category === 'negative')?.count.toLocaleString()} responses
            </div>
          </div>
        </div>
      )}

      {/* Keywords Section */}
      {showKeywords && processedData.some(d => d.keywords && d.keywords.length > 0) && (
        <div className="space-y-3">
          {processedData
            .filter(d => d.keywords && d.keywords.length > 0)
            .map((sentiment) => (
              <div key={sentiment.category} className="p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: sentiment.color }}
                  />
                  <span className="font-medium text-gray-900">
                    {sentiment.name} Keywords
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {sentiment.keywords?.slice(0, 10).map((keyword, index) => (
                    <Badge key={index} variant="outline" className="text-xs">
                      {keyword}
                    </Badge>
                  ))}
                </div>
              </div>
            ))}
        </div>
      )}
    </div>
  );
};

export { SentimentAnalysisChart };