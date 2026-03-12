import React, { useState, useMemo } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  Cell, ReferenceLine, ComposedChart, Line
} from 'recharts';
import { BarChart3, TrendingUp, Users, Target } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';

interface ResponseRateData {
  department: string;
  responseRate: number;
  totalInvited: number;
  totalResponses: number;
  target: number;
  previousPeriod?: number;
  trend?: 'up' | 'down' | 'stable';
  engagement?: number;
}

interface ResponseRatesChartProps {
  data: ResponseRateData[];
  height?: number;
  showTarget?: boolean;
  showTrend?: boolean;
  sortBy?: 'alphabetical' | 'performance' | 'size';
  onBarClick?: (data: ResponseRateData) => void;
  loading?: boolean;
}

const ResponseRatesChart: React.FC<ResponseRatesChartProps> = ({
  data,
  height = 350,
  showTarget = true,
  showTrend = false,
  sortBy = 'performance',
  onBarClick,
  loading = false
}) => {
  const [viewMode, setViewMode] = useState<'rate' | 'volume' | 'combined'>('rate');
  const [highlightPerformance, setHighlightPerformance] = useState(true);

  // Process and sort data
  const processedData = useMemo(() => {
    if (!data || data.length === 0) return [];

    let sortedData = [...data];

    switch (sortBy) {
      case 'alphabetical':
        sortedData.sort((a, b) => a.department.localeCompare(b.department));
        break;
      case 'performance':
        sortedData.sort((a, b) => b.responseRate - a.responseRate);
        break;
      case 'size':
        sortedData.sort((a, b) => b.totalInvited - a.totalInvited);
        break;
    }

    return sortedData.map(item => ({
      ...item,
      shortName: item.department.length > 15
        ? item.department.substring(0, 12) + '...'
        : item.department,
      performanceRating: getPerformanceRating(item.responseRate, item.target),
      completionRate: item.totalResponses / item.totalInvited
    }));
  }, [data, sortBy]);

  // Calculate statistics
  const statistics = useMemo(() => {
    if (!processedData.length) return null;

    const rates = processedData.map(d => d.responseRate);
    const totalInvited = processedData.reduce((sum, d) => sum + d.totalInvited, 0);
    const totalResponses = processedData.reduce((sum, d) => sum + d.totalResponses, 0);
    const avgRate = rates.reduce((sum, rate) => sum + rate, 0) / rates.length;
    const medianRate = rates.sort((a, b) => a - b)[Math.floor(rates.length / 2)];
    const minRate = Math.min(...rates);
    const maxRate = Math.max(...rates);

    const aboveTarget = processedData.filter(d => d.responseRate >= d.target).length;
    const targetAchievement = (aboveTarget / processedData.length) * 100;

    return {
      totalInvited,
      totalResponses,
      overallRate: (totalResponses / totalInvited) * 100,
      avgRate,
      medianRate,
      minRate,
      maxRate,
      targetAchievement,
      departmentCount: processedData.length
    };
  }, [processedData]);

  function getPerformanceRating(rate: number, target: number) {
    if (rate >= target + 10) return 'excellent';
    if (rate >= target) return 'good';
    if (rate >= target - 10) return 'fair';
    return 'poor';
  }

  function getBarColor(item: ResponseRateData) {
    if (!highlightPerformance) return '#3B82F6';

    const rating = getPerformanceRating(item.responseRate, item.target);
    switch (rating) {
      case 'excellent': return '#10B981';
      case 'good': return '#3B82F6';
      case 'fair': return '#F59E0B';
      case 'poor': return '#EF4444';
      default: return '#6B7280';
    }
  }

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload || !payload.length) return null;

    const data = payload[0].payload;

    return (
      <div className="bg-white p-4 border border-gray-200 rounded-lg shadow-lg min-w-64">
        <p className="font-medium text-gray-900 mb-3">{data.department}</p>

        <div className="space-y-2 mb-3">
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">Response Rate:</span>
            <span className="text-sm font-medium">{data.responseRate.toFixed(1)}%</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">Responses:</span>
            <span className="text-sm font-medium">{data.totalResponses.toLocaleString()}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">Invited:</span>
            <span className="text-sm font-medium">{data.totalInvited.toLocaleString()}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">Target:</span>
            <span className="text-sm font-medium">{data.target}%</span>
          </div>
        </div>

        {data.previousPeriod && (
          <div className="pt-2 border-t border-gray-200">
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500">vs. Previous:</span>
              <span className={`text-xs font-medium ${
                data.responseRate > data.previousPeriod ? 'text-green-600' :
                data.responseRate < data.previousPeriod ? 'text-red-600' : 'text-gray-600'
              }`}>
                {data.responseRate > data.previousPeriod ? '+' : ''}
                {(data.responseRate - data.previousPeriod).toFixed(1)}%
              </span>
            </div>
          </div>
        )}

        <div className="pt-2 border-t border-gray-200">
          <Badge
            variant="outline"
            className={`text-xs ${
              getPerformanceRating(data.responseRate, data.target) === 'excellent' ? 'text-green-600' :
              getPerformanceRating(data.responseRate, data.target) === 'good' ? 'text-blue-600' :
              getPerformanceRating(data.responseRate, data.target) === 'fair' ? 'text-yellow-600' : 'text-red-600'
            }`}
          >
            {getPerformanceRating(data.responseRate, data.target).toUpperCase()}
          </Badge>
        </div>
      </div>
    );
  };

  const viewModeOptions = [
    { label: 'Response Rate', value: 'rate' },
    { label: 'Volume', value: 'volume' },
    { label: 'Combined', value: 'combined' }
  ];

  if (loading) {
    return (
      <div className="relative">
        <div className="absolute inset-0 flex items-center justify-center bg-gray-50 rounded-lg z-10">
          <div className="text-center">
            <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
            <p className="text-sm text-gray-600">Loading response data...</p>
          </div>
        </div>
        <div className="h-96 opacity-30">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={[]} />
          </ResponsiveContainer>
        </div>
      </div>
    );
  }

  if (!processedData || processedData.length === 0) {
    return (
      <div className="flex items-center justify-center h-96 bg-gray-50 rounded-lg">
        <div className="text-center">
          <BarChart3 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Response Data</h3>
          <p className="text-gray-600">Response rate data will appear here once surveys are launched.</p>
        </div>
      </div>
    );
  }

  const renderChart = () => {
    const commonProps = {
      data: processedData,
      onClick: onBarClick,
      margin: { top: 20, right: 30, left: 20, bottom: 60 }
    };

    switch (viewMode) {
      case 'volume':
        return (
          <BarChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis
              dataKey="shortName"
              angle={-45}
              textAnchor="end"
              height={60}
              tick={{ fontSize: 12 }}
              interval={0}
            />
            <YAxis
              tick={{ fontSize: 12 }}
              label={{ value: 'Number of Responses', angle: -90, position: 'insideLeft' }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend />

            <Bar
              dataKey="totalResponses"
              name="Responses"
              fill="#3B82F6"
              radius={[4, 4, 0, 0]}
            />
            <Bar
              dataKey="totalInvited"
              name="Invited"
              fill="#E5E7EB"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        );

      case 'combined':
        return (
          <ComposedChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis
              dataKey="shortName"
              angle={-45}
              textAnchor="end"
              height={60}
              tick={{ fontSize: 12 }}
              interval={0}
            />
            <YAxis
              yAxisId="left"
              tick={{ fontSize: 12 }}
              label={{ value: 'Response Rate (%)', angle: -90, position: 'insideLeft' }}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              tick={{ fontSize: 12 }}
              label={{ value: 'Volume', angle: 90, position: 'insideRight' }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend />

            <Bar
              yAxisId="right"
              dataKey="totalInvited"
              name="Invited"
              fill="#E5E7EB"
              opacity={0.6}
              radius={[2, 2, 0, 0]}
            />

            <Line
              yAxisId="left"
              type="monotone"
              dataKey="responseRate"
              stroke="#3B82F6"
              strokeWidth={3}
              dot={{ fill: '#3B82F6', strokeWidth: 2, r: 5 }}
              activeDot={{ r: 7, fill: '#1D4ED8' }}
              name="Response Rate"
            />

            {showTarget && (
              <ReferenceLine
                yAxisId="left"
                y={70}
                stroke="#10B981"
                strokeDasharray="5 5"
                label={{ value: "Target", position: "topRight" }}
              />
            )}
          </ComposedChart>
        );

      default:
        return (
          <BarChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis
              dataKey="shortName"
              angle={-45}
              textAnchor="end"
              height={60}
              tick={{ fontSize: 12 }}
              interval={0}
            />
            <YAxis
              domain={[0, 100]}
              tick={{ fontSize: 12 }}
              label={{ value: 'Response Rate (%)', angle: -90, position: 'insideLeft' }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend />

            <Bar
              dataKey="responseRate"
              name="Response Rate"
              radius={[4, 4, 0, 0]}
            >
              {processedData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={getBarColor(entry)} />
              ))}
            </Bar>

            {showTarget && (
              <ReferenceLine
                y={70}
                stroke="#10B981"
                strokeDasharray="5 5"
                label={{ value: "Target (70%)", position: "topRight" }}
              />
            )}

            {showTrend && processedData.some(d => d.previousPeriod) && (
              <Line
                type="monotone"
                dataKey="previousPeriod"
                stroke="#6B7280"
                strokeWidth={2}
                strokeDasharray="3 3"
                dot={false}
                name="Previous Period"
              />
            )}
          </BarChart>
        );
    }
  };

  return (
    <div className="space-y-4">
      {/* Chart Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-4">
          {statistics && (
            <div className="flex items-center gap-6">
              <div className="text-sm">
                <span className="text-gray-600">Overall Rate:</span>
                <span className="font-medium text-gray-900 ml-1">
                  {statistics.overallRate.toFixed(1)}%
                </span>
              </div>
              <div className="text-sm">
                <span className="text-gray-600">Target Achievement:</span>
                <span className="font-medium text-gray-900 ml-1">
                  {statistics.targetAchievement.toFixed(0)}%
                </span>
                <span className="text-xs text-gray-500 ml-1">
                  ({processedData.filter(d => d.responseRate >= d.target).length}/{statistics.departmentCount})
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Select
            value={viewMode}
            onChange={(value) => setViewMode(value as any)}
            options={viewModeOptions}
            className="w-36"
          />

          <Button
            variant={highlightPerformance ? 'default' : 'outline'}
            size="sm"
            onClick={() => setHighlightPerformance(!highlightPerformance)}
          >
            Performance Colors
          </Button>
        </div>
      </div>

      {/* Performance Legend */}
      {highlightPerformance && viewMode === 'rate' && (
        <div className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg">
          <span className="text-sm font-medium text-gray-700">Performance:</span>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-green-500"></div>
              <span className="text-xs">Excellent</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-blue-500"></div>
              <span className="text-xs">Good</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-yellow-500"></div>
              <span className="text-xs">Fair</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-red-500"></div>
              <span className="text-xs">Poor</span>
            </div>
          </div>
        </div>
      )}

      {/* Main Chart */}
      <ResponsiveContainer width="100%" height={height}>
        {renderChart()}
      </ResponsiveContainer>

      {/* Summary Statistics */}
      {statistics && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg">
          <div className="text-center">
            <div className="text-lg font-bold text-gray-900">
              {statistics.avgRate.toFixed(1)}%
            </div>
            <div className="text-xs text-gray-600">Average Rate</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-gray-900">
              {statistics.medianRate.toFixed(1)}%
            </div>
            <div className="text-xs text-gray-600">Median Rate</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-gray-900">
              {statistics.totalResponses.toLocaleString()}
            </div>
            <div className="text-xs text-gray-600">Total Responses</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-gray-900">
              {statistics.maxRate.toFixed(1)}%
            </div>
            <div className="text-xs text-gray-600">Best Performance</div>
          </div>
        </div>
      )}
    </div>
  );
};

export { ResponseRatesChart };