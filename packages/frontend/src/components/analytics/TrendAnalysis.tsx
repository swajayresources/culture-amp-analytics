import React, { useState, useMemo } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  ComposedChart, Bar, Area, AreaChart, ReferenceLine, Brush
} from 'recharts';
import {
  TrendingUp, TrendingDown, Calendar, BarChart3, Activity,
  Target, AlertTriangle, Clock, Layers
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';

interface TrendDataPoint {
  date: string;
  timestamp: number;
  engagement: number;
  sentiment: number;
  responseRate: number;
  participation: number;
  satisfaction: number;
  wellbeing: number;
  managementEffectiveness: number;
  workLifeBalance: number;
  careerDevelopment: number;
  recognition: number;
  confidence: number;
  volatility: number;
  predictedEngagement?: number;
  seasonalityFactor?: number;
  events?: string[];
}

interface TrendPeriod {
  label: string;
  value: string;
  days: number;
}

interface TrendAnalysisProps {
  data: TrendDataPoint[];
  height?: number;
  showPredictions?: boolean;
  showSeasonality?: boolean;
  showEvents?: boolean;
  onDataPointClick?: (dataPoint: TrendDataPoint) => void;
  loading?: boolean;
}

const TrendAnalysis: React.FC<TrendAnalysisProps> = ({
  data,
  height = 500,
  showPredictions = true,
  showSeasonality = false,
  showEvents = true,
  onDataPointClick,
  loading = false
}) => {
  const [selectedMetrics, setSelectedMetrics] = useState<string[]>(['engagement', 'sentiment']);
  const [timePeriod, setTimePeriod] = useState<string>('90d');
  const [viewMode, setViewMode] = useState<'trend' | 'comparison' | 'decomposition' | 'forecast'>('trend');
  const [smoothing, setSmoothing] = useState<'none' | 'moving_average' | 'exponential'>('none');
  const [showVolatility, setShowVolatility] = useState(false);

  const availableMetrics = [
    { key: 'engagement', label: 'Engagement', color: '#3B82F6', icon: TrendingUp },
    { key: 'sentiment', label: 'Sentiment', color: '#10B981', icon: Activity },
    { key: 'responseRate', label: 'Response Rate', color: '#F59E0B', icon: BarChart3 },
    { key: 'satisfaction', label: 'Satisfaction', color: '#8B5CF6', icon: Target },
    { key: 'wellbeing', label: 'Wellbeing', color: '#F97316', icon: TrendingUp },
    { key: 'managementEffectiveness', label: 'Management', color: '#EF4444', icon: Activity },
    { key: 'workLifeBalance', label: 'Work-Life Balance', color: '#06B6D4', icon: TrendingUp },
    { key: 'careerDevelopment', label: 'Career Development', color: '#84CC16', icon: TrendingUp },
    { key: 'recognition', label: 'Recognition', color: '#F59E0B', icon: Target }
  ];

  const timePeriods: TrendPeriod[] = [
    { label: 'Last 30 days', value: '30d', days: 30 },
    { label: 'Last 90 days', value: '90d', days: 90 },
    { label: 'Last 6 months', value: '180d', days: 180 },
    { label: 'Last year', value: '365d', days: 365 },
    { label: 'All time', value: 'all', days: 9999 }
  ];

  // Process data based on time period and smoothing
  const processedData = useMemo(() => {
    if (!data || data.length === 0) return [];

    // Filter by time period
    const selectedPeriod = timePeriods.find(p => p.value === timePeriod);
    if (!selectedPeriod) return [];

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - selectedPeriod.days);

    let filteredData = data.filter(point => new Date(point.date) >= cutoffDate);

    // Apply smoothing
    if (smoothing !== 'none') {
      filteredData = applySmoothing(filteredData, smoothing);
    }

    // Add calculated fields
    return filteredData.map((point, index) => ({
      ...point,
      formattedDate: new Date(point.date).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric'
      }),
      week: `Week ${Math.ceil((index + 1) / 7)}`,
      // Calculate moving averages
      engagementMA: calculateMovingAverage(filteredData, index, 'engagement', 7),
      sentimentMA: calculateMovingAverage(filteredData, index, 'sentiment', 7),
      // Calculate trends
      engagementTrend: calculateTrend(filteredData, index, 'engagement'),
      sentimentTrend: calculateTrend(filteredData, index, 'sentiment'),
      // Calculate volatility
      volatilityIndex: point.volatility || calculateVolatility(filteredData, index)
    }));
  }, [data, timePeriod, smoothing]);

  const applySmoothing = (data: TrendDataPoint[], method: string) => {
    if (method === 'moving_average') {
      return data.map((point, index) => ({
        ...point,
        engagement: calculateMovingAverage(data, index, 'engagement', 7),
        sentiment: calculateMovingAverage(data, index, 'sentiment', 7),
        responseRate: calculateMovingAverage(data, index, 'responseRate', 7)
      }));
    } else if (method === 'exponential') {
      return applyExponentialSmoothing(data);
    }
    return data;
  };

  const calculateMovingAverage = (data: TrendDataPoint[], index: number, key: keyof TrendDataPoint, window: number): number => {
    const start = Math.max(0, index - Math.floor(window / 2));
    const end = Math.min(data.length, index + Math.ceil(window / 2));
    const subset = data.slice(start, end);
    const sum = subset.reduce((acc, point) => acc + (point[key] as number || 0), 0);
    return sum / subset.length;
  };

  const calculateTrend = (data: TrendDataPoint[], index: number, key: keyof TrendDataPoint): number => {
    if (index === 0) return 0;
    const current = data[index][key] as number;
    const previous = data[index - 1][key] as number;
    return ((current - previous) / previous) * 100;
  };

  const calculateVolatility = (data: TrendDataPoint[], index: number): number => {
    if (index < 7) return 0;
    const recent = data.slice(Math.max(0, index - 6), index + 1);
    const mean = recent.reduce((sum, p) => sum + p.engagement, 0) / recent.length;
    const variance = recent.reduce((sum, p) => sum + Math.pow(p.engagement - mean, 2), 0) / recent.length;
    return Math.sqrt(variance);
  };

  const applyExponentialSmoothing = (data: TrendDataPoint[]): TrendDataPoint[] => {
    const alpha = 0.3;
    return data.map((point, index) => {
      if (index === 0) return point;

      const prevSmoothed = data[index - 1];
      return {
        ...point,
        engagement: alpha * point.engagement + (1 - alpha) * prevSmoothed.engagement,
        sentiment: alpha * point.sentiment + (1 - alpha) * prevSmoothed.sentiment,
        responseRate: alpha * point.responseRate + (1 - alpha) * prevSmoothed.responseRate
      };
    });
  };

  // Calculate trend statistics
  const trendStatistics = useMemo(() => {
    if (!processedData.length) return null;

    const firstPoint = processedData[0];
    const lastPoint = processedData[processedData.length - 1];

    const engagementChange = ((lastPoint.engagement - firstPoint.engagement) / firstPoint.engagement) * 100;
    const sentimentChange = ((lastPoint.sentiment - firstPoint.sentiment) / firstPoint.sentiment) * 100;

    // Calculate correlation between metrics
    const correlation = calculateCorrelation(processedData, 'engagement', 'sentiment');

    // Identify significant events
    const significantChanges = processedData.filter((point, index) => {
      if (index === 0) return false;
      const prev = processedData[index - 1];
      const engagementDiff = Math.abs(point.engagement - prev.engagement);
      return engagementDiff > 0.5; // Significant if change > 0.5 points
    });

    // Calculate trend strength
    const trendStrength = calculateTrendStrength(processedData, 'engagement');

    return {
      engagementChange,
      sentimentChange,
      correlation,
      significantChanges: significantChanges.length,
      trendStrength,
      currentEngagement: lastPoint.engagement,
      currentSentiment: lastPoint.sentiment,
      avgVolatility: processedData.reduce((sum, p) => sum + (p.volatilityIndex || 0), 0) / processedData.length,
      dataPoints: processedData.length
    };
  }, [processedData]);

  const calculateCorrelation = (data: TrendDataPoint[], metric1: keyof TrendDataPoint, metric2: keyof TrendDataPoint): number => {
    const n = data.length;
    if (n < 2) return 0;

    const x = data.map(d => d[metric1] as number);
    const y = data.map(d => d[metric2] as number);

    const meanX = x.reduce((sum, val) => sum + val, 0) / n;
    const meanY = y.reduce((sum, val) => sum + val, 0) / n;

    let numerator = 0;
    let denomX = 0;
    let denomY = 0;

    for (let i = 0; i < n; i++) {
      const diffX = x[i] - meanX;
      const diffY = y[i] - meanY;
      numerator += diffX * diffY;
      denomX += diffX * diffX;
      denomY += diffY * diffY;
    }

    const denominator = Math.sqrt(denomX * denomY);
    return denominator === 0 ? 0 : numerator / denominator;
  };

  const calculateTrendStrength = (data: TrendDataPoint[], metric: keyof TrendDataPoint): number => {
    if (data.length < 2) return 0;

    const values = data.map(d => d[metric] as number);
    const indices = data.map((_, i) => i);

    // Simple linear regression to calculate R²
    const n = values.length;
    const sumX = indices.reduce((sum, val) => sum + val, 0);
    const sumY = values.reduce((sum, val) => sum + val, 0);
    const sumXY = indices.reduce((sum, x, i) => sum + x * values[i], 0);
    const sumXX = indices.reduce((sum, x) => sum + x * x, 0);
    const sumYY = values.reduce((sum, y) => sum + y * y, 0);

    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;

    const predicted = indices.map(x => slope * x + intercept);
    const ssRes = values.reduce((sum, y, i) => sum + Math.pow(y - predicted[i], 2), 0);
    const ssTotal = values.reduce((sum, y) => sum + Math.pow(y - sumY / n, 2), 0);

    return ssTotal === 0 ? 0 : 1 - (ssRes / ssTotal);
  };

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload || !payload.length) return null;

    const point = payload[0].payload;

    return (
      <div className="bg-white p-4 border border-gray-200 rounded-lg shadow-lg min-w-64">
        <p className="font-medium text-gray-900 mb-3">{label}</p>

        <div className="space-y-2 mb-3">
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex justify-between">
              <div className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: entry.color }}
                />
                <span className="text-sm text-gray-600">{entry.name}:</span>
              </div>
              <span className="text-sm font-medium">{entry.value?.toFixed(2)}</span>
            </div>
          ))}
        </div>

        {point.confidence && (
          <div className="pt-2 border-t border-gray-200 mb-2">
            <div className="flex justify-between">
              <span className="text-xs text-gray-500">Confidence:</span>
              <span className="text-xs font-medium">{point.confidence}%</span>
            </div>
          </div>
        )}

        {point.events && point.events.length > 0 && (
          <div className="pt-2 border-t border-gray-200">
            <p className="text-xs text-gray-500 mb-1">Events:</p>
            {point.events.slice(0, 2).map((event: string, idx: number) => (
              <p key={idx} className="text-xs text-gray-600">• {event}</p>
            ))}
          </div>
        )}

        {showVolatility && point.volatilityIndex && (
          <div className="pt-2 border-t border-gray-200">
            <div className="flex justify-between">
              <span className="text-xs text-gray-500">Volatility:</span>
              <span className={`text-xs font-medium ${
                point.volatilityIndex > 1 ? 'text-red-600' :
                point.volatilityIndex > 0.5 ? 'text-yellow-600' : 'text-green-600'
              }`}>
                {point.volatilityIndex.toFixed(2)}
              </span>
            </div>
          </div>
        )}
      </div>
    );
  };

  const viewModeOptions = [
    { label: 'Trend View', value: 'trend' },
    { label: 'Comparison', value: 'comparison' },
    { label: 'Decomposition', value: 'decomposition' },
    { label: 'Forecast', value: 'forecast' }
  ];

  const smoothingOptions = [
    { label: 'No Smoothing', value: 'none' },
    { label: 'Moving Average', value: 'moving_average' },
    { label: 'Exponential', value: 'exponential' }
  ];

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-center h-96 bg-gray-50 rounded-lg animate-pulse">
          <div className="text-center">
            <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
            <p className="text-sm text-gray-600">Loading trend data...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!processedData || processedData.length === 0) {
    return (
      <div className="flex items-center justify-center h-96 bg-gray-50 rounded-lg">
        <div className="text-center">
          <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Trend Data Available</h3>
          <p className="text-gray-600">Historical data will appear here once surveys are completed over time.</p>
        </div>
      </div>
    );
  }

  const renderChart = () => {
    const commonProps = {
      data: processedData,
      margin: { top: 20, right: 30, left: 20, bottom: 60 },
      onClick: onDataPointClick
    };

    switch (viewMode) {
      case 'comparison':
        return (
          <ComposedChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis
              dataKey="formattedDate"
              tick={{ fontSize: 12 }}
              angle={-45}
              textAnchor="end"
              height={60}
            />
            <YAxis
              yAxisId="left"
              tick={{ fontSize: 12 }}
              label={{ value: 'Primary Metrics', angle: -90, position: 'insideLeft' }}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              tick={{ fontSize: 12 }}
              label={{ value: 'Response Rate (%)', angle: 90, position: 'insideRight' }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend />

            {selectedMetrics.includes('responseRate') && (
              <Bar
                yAxisId="right"
                dataKey="responseRate"
                fill="#E5E7EB"
                opacity={0.6}
                name="Response Rate"
              />
            )}

            {selectedMetrics
              .filter(metric => metric !== 'responseRate')
              .map((metric) => {
                const metricConfig = availableMetrics.find(m => m.key === metric);
                return (
                  <Line
                    key={metric}
                    yAxisId="left"
                    type="monotone"
                    dataKey={metric}
                    stroke={metricConfig?.color || '#3B82F6'}
                    strokeWidth={2}
                    dot={{ fill: metricConfig?.color, strokeWidth: 2, r: 4 }}
                    activeDot={{ r: 6 }}
                    name={metricConfig?.label || metric}
                  />
                );
              })}
          </ComposedChart>
        );

      case 'decomposition':
        return (
          <div className="space-y-6">
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={processedData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="formattedDate" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip content={<CustomTooltip />} />
                <Line
                  type="monotone"
                  dataKey="engagement"
                  stroke="#3B82F6"
                  strokeWidth={2}
                  dot={false}
                  name="Raw Engagement"
                />
                <Line
                  type="monotone"
                  dataKey="engagementMA"
                  stroke="#10B981"
                  strokeWidth={2}
                  dot={false}
                  name="Trend"
                />
              </LineChart>
            </ResponsiveContainer>

            <ResponsiveContainer width="100%" height={150}>
              <AreaChart data={processedData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="formattedDate" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="volatilityIndex"
                  stroke="#F59E0B"
                  fill="#FEF3C7"
                  name="Volatility"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        );

      case 'forecast':
        return (
          <LineChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis
              dataKey="formattedDate"
              tick={{ fontSize: 12 }}
              angle={-45}
              textAnchor="end"
              height={60}
            />
            <YAxis
              tick={{ fontSize: 12 }}
              label={{ value: 'Score', angle: -90, position: 'insideLeft' }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend />

            <Line
              type="monotone"
              dataKey="engagement"
              stroke="#3B82F6"
              strokeWidth={2}
              dot={{ fill: '#3B82F6', strokeWidth: 2, r: 4 }}
              name="Historical Engagement"
            />

            {showPredictions && (
              <Line
                type="monotone"
                dataKey="predictedEngagement"
                stroke="#F59E0B"
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={false}
                name="Predicted Engagement"
              />
            )}

            {showSeasonality && (
              <Line
                type="monotone"
                dataKey="seasonalityFactor"
                stroke="#8B5CF6"
                strokeWidth={1}
                dot={false}
                name="Seasonal Pattern"
              />
            )}
          </LineChart>
        );

      default:
        return (
          <div className="space-y-4">
            <ResponsiveContainer width="100%" height={height - 100}>
              <LineChart {...commonProps}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis
                  dataKey="formattedDate"
                  tick={{ fontSize: 12 }}
                  angle={-45}
                  textAnchor="end"
                  height={60}
                />
                <YAxis
                  tick={{ fontSize: 12 }}
                  label={{ value: 'Score', angle: -90, position: 'insideLeft' }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend />

                {selectedMetrics.map((metric) => {
                  const metricConfig = availableMetrics.find(m => m.key === metric);
                  return (
                    <Line
                      key={metric}
                      type="monotone"
                      dataKey={metric}
                      stroke={metricConfig?.color || '#3B82F6'}
                      strokeWidth={2}
                      dot={{ fill: metricConfig?.color, strokeWidth: 2, r: 4 }}
                      activeDot={{ r: 6 }}
                      name={metricConfig?.label || metric}
                    />
                  );
                })}

                {/* Reference lines for targets */}
                <ReferenceLine y={7.5} stroke="#10B981" strokeDasharray="5 5" label="Target" />
              </LineChart>
            </ResponsiveContainer>

            {/* Brush for time navigation */}
            {processedData.length > 30 && (
              <ResponsiveContainer width="100%" height={80}>
                <LineChart data={processedData}>
                  <Line
                    type="monotone"
                    dataKey="engagement"
                    stroke="#3B82F6"
                    strokeWidth={1}
                    dot={false}
                  />
                  <Brush
                    dataKey="formattedDate"
                    height={30}
                    stroke="#3B82F6"
                    fill="#EBF4FF"
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          <Select
            value={timePeriod}
            onChange={setTimePeriod}
            options={timePeriods.map(p => ({ label: p.label, value: p.value }))}
            className="w-36"
          />

          <Select
            value={viewMode}
            onChange={(value) => setViewMode(value as any)}
            options={viewModeOptions}
            className="w-32"
          />

          <Select
            value={smoothing}
            onChange={(value) => setSmoothing(value as any)}
            options={smoothingOptions}
            className="w-36"
          />

          <Button
            variant={showVolatility ? 'default' : 'outline'}
            size="sm"
            onClick={() => setShowVolatility(!showVolatility)}
          >
            Volatility
          </Button>
        </div>

        {trendStatistics && (
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-1">
              {trendStatistics.engagementChange > 0 ? (
                <TrendingUp className="h-4 w-4 text-green-600" />
              ) : (
                <TrendingDown className="h-4 w-4 text-red-600" />
              )}
              <span className={trendStatistics.engagementChange > 0 ? 'text-green-600' : 'text-red-600'}>
                {Math.abs(trendStatistics.engagementChange).toFixed(1)}%
              </span>
            </div>
            <span className="text-gray-600">
              Correlation: {(trendStatistics.correlation * 100).toFixed(0)}%
            </span>
          </div>
        )}
      </div>

      {/* Metric Selection */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Layers className="h-5 w-5" />
            Metric Selection
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
            {availableMetrics.map((metric) => (
              <Button
                key={metric.key}
                variant={selectedMetrics.includes(metric.key) ? 'default' : 'outline'}
                size="sm"
                onClick={() => {
                  setSelectedMetrics(prev =>
                    prev.includes(metric.key)
                      ? prev.filter(m => m !== metric.key)
                      : [...prev, metric.key]
                  );
                }}
                className="justify-start gap-2"
                style={{
                  borderColor: selectedMetrics.includes(metric.key) ? metric.color : undefined,
                  backgroundColor: selectedMetrics.includes(metric.key) ? metric.color : undefined
                }}
              >
                <metric.icon className="h-4 w-4" />
                {metric.label}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Main Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Trend Analysis - {viewModeOptions.find(v => v.value === viewMode)?.label}
            </div>
            {trendStatistics && (
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-blue-600">
                  {trendStatistics.dataPoints} data points
                </Badge>
                {trendStatistics.significantChanges > 0 && (
                  <Badge variant="outline" className="text-yellow-600">
                    {trendStatistics.significantChanges} significant changes
                  </Badge>
                )}
              </div>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={height}>
            {renderChart()}
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Statistics Summary */}
      {trendStatistics && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Trend Statistics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-900">
                  {trendStatistics.currentEngagement.toFixed(1)}
                </div>
                <div className="text-sm text-gray-600 mb-2">Current Engagement</div>
                <div className={`text-xs flex items-center justify-center gap-1 ${
                  trendStatistics.engagementChange > 0 ? 'text-green-600' : 'text-red-600'
                }`}>
                  {trendStatistics.engagementChange > 0 ? (
                    <TrendingUp className="h-3 w-3" />
                  ) : (
                    <TrendingDown className="h-3 w-3" />
                  )}
                  {Math.abs(trendStatistics.engagementChange).toFixed(1)}% vs start
                </div>
              </div>

              <div className="text-center">
                <div className="text-2xl font-bold text-gray-900">
                  {(trendStatistics.correlation * 100).toFixed(0)}%
                </div>
                <div className="text-sm text-gray-600">Engagement-Sentiment Correlation</div>
              </div>

              <div className="text-center">
                <div className="text-2xl font-bold text-gray-900">
                  {(trendStatistics.trendStrength * 100).toFixed(0)}%
                </div>
                <div className="text-sm text-gray-600">Trend Strength (R²)</div>
              </div>

              <div className="text-center">
                <div className="text-2xl font-bold text-gray-900">
                  {trendStatistics.avgVolatility.toFixed(2)}
                </div>
                <div className="text-sm text-gray-600">Average Volatility</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export { TrendAnalysis };