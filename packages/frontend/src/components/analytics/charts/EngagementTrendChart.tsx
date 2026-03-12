import React, { useState, useMemo } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  ReferenceLine, Brush, Area, ComposedChart, Bar
} from 'recharts';
import { TrendingUp, Info, Download, Settings } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';

interface EngagementDataPoint {
  date: string;
  engagement: number;
  target?: number;
  previousYear?: number;
  department?: string;
  responses: number;
  confidence: number;
}

interface EngagementTrendChartProps {
  data: EngagementDataPoint[];
  height?: number;
  showComparison?: boolean;
  showTarget?: boolean;
  showBrush?: boolean;
  departments?: string[];
  onDataPointClick?: (data: EngagementDataPoint) => void;
  loading?: boolean;
}

const EngagementTrendChart: React.FC<EngagementTrendChartProps> = ({
  data,
  height = 400,
  showComparison = false,
  showTarget = true,
  showBrush = true,
  departments = [],
  onDataPointClick,
  loading = false
}) => {
  const [selectedDepartments, setSelectedDepartments] = useState<string[]>([]);
  const [viewType, setViewType] = useState<'line' | 'area' | 'combined'>('line');
  const [timeFrame, setTimeFrame] = useState<'7d' | '30d' | '90d' | '1y'>('90d');

  // Process data based on filters and selections
  const processedData = useMemo(() => {
    if (!data || data.length === 0) return [];

    // Filter by time frame
    const now = new Date();
    const timeFrameMs = {
      '7d': 7 * 24 * 60 * 60 * 1000,
      '30d': 30 * 24 * 60 * 60 * 1000,
      '90d': 90 * 24 * 60 * 60 * 1000,
      '1y': 365 * 24 * 60 * 60 * 1000
    };

    const cutoffDate = new Date(now.getTime() - timeFrameMs[timeFrame]);

    return data
      .filter(item => new Date(item.date) >= cutoffDate)
      .map(item => ({
        ...item,
        formattedDate: new Date(item.date).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric'
        }),
        // Add trend indicators
        trend: data.indexOf(item) > 0 ?
          (item.engagement - data[data.indexOf(item) - 1].engagement) : 0
      }));
  }, [data, timeFrame]);

  // Generate department-specific data for comparison
  const departmentData = useMemo(() => {
    if (!showComparison || selectedDepartments.length === 0) return [];

    return departments
      .filter(dept => selectedDepartments.includes(dept))
      .map(dept => ({
        name: dept,
        color: `hsl(${departments.indexOf(dept) * 360 / departments.length}, 70%, 50%)`,
        data: data.filter(item => item.department === dept)
      }));
  }, [data, departments, selectedDepartments, showComparison]);

  // Calculate key statistics
  const statistics = useMemo(() => {
    if (!processedData.length) return null;

    const values = processedData.map(d => d.engagement);
    const current = values[values.length - 1];
    const previous = values[values.length - 2] || current;
    const average = values.reduce((sum, val) => sum + val, 0) / values.length;
    const min = Math.min(...values);
    const max = Math.max(...values);
    const trend = current - previous;
    const volatility = Math.sqrt(
      values.reduce((sum, val) => sum + Math.pow(val - average, 2), 0) / values.length
    );

    return {
      current,
      trend,
      average,
      min,
      max,
      volatility,
      dataPoints: values.length
    };
  }, [processedData]);

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload || !payload.length) return null;

    const data = payload[0].payload;

    return (
      <div className="bg-white p-4 border border-gray-200 rounded-lg shadow-lg">
        <p className="font-medium text-gray-900 mb-2">{label}</p>
        {payload.map((entry: any, index: number) => (
          <div key={index} className="flex items-center gap-2 mb-1">
            <div
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: entry.color }}
            />
            <span className="text-sm text-gray-600">{entry.name}:</span>
            <span className="text-sm font-medium">{entry.value.toFixed(2)}</span>
          </div>
        ))}
        {data.responses && (
          <div className="text-xs text-gray-500 mt-2 pt-2 border-t border-gray-200">
            {data.responses} responses • {data.confidence}% confidence
          </div>
        )}
      </div>
    );
  };

  const viewTypeOptions = [
    { label: 'Line Chart', value: 'line' },
    { label: 'Area Chart', value: 'area' },
    { label: 'Combined', value: 'combined' }
  ];

  const timeFrameOptions = [
    { label: 'Last 7 days', value: '7d' },
    { label: 'Last 30 days', value: '30d' },
    { label: 'Last 90 days', value: '90d' },
    { label: 'Last year', value: '1y' }
  ];

  if (loading) {
    return (
      <div className="relative">
        <div className="absolute inset-0 flex items-center justify-center bg-gray-50 rounded-lg">
          <div className="text-center">
            <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
            <p className="text-sm text-gray-600">Loading engagement data...</p>
          </div>
        </div>
        <div className="h-96 opacity-30">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={[]} />
          </ResponsiveContainer>
        </div>
      </div>
    );
  }

  if (!processedData || processedData.length === 0) {
    return (
      <div className="flex items-center justify-center h-96 bg-gray-50 rounded-lg">
        <div className="text-center">
          <TrendingUp className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Data Available</h3>
          <p className="text-gray-600">Engagement data will appear here once surveys are completed.</p>
        </div>
      </div>
    );
  }

  const renderChart = () => {
    const commonProps = {
      data: processedData,
      onClick: onDataPointClick,
      margin: { top: 5, right: 30, left: 20, bottom: 20 }
    };

    switch (viewType) {
      case 'area':
        return (
          <ComposedChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis
              dataKey="formattedDate"
              tick={{ fontSize: 12 }}
              axisLine={{ stroke: '#e0e0e0' }}
            />
            <YAxis
              domain={['dataMin - 0.5', 'dataMax + 0.5']}
              tick={{ fontSize: 12 }}
              axisLine={{ stroke: '#e0e0e0' }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend />

            <defs>
              <linearGradient id="engagementGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.05} />
              </linearGradient>
            </defs>

            <Area
              type="monotone"
              dataKey="engagement"
              stroke="#3B82F6"
              strokeWidth={2}
              fill="url(#engagementGradient)"
              name="Engagement Score"
            />

            {showTarget && (
              <ReferenceLine
                y={7.5}
                stroke="#10B981"
                strokeDasharray="5 5"
                label={{ value: "Target", position: "topRight" }}
              />
            )}

            {data.some(d => d.previousYear) && (
              <Line
                type="monotone"
                dataKey="previousYear"
                stroke="#6B7280"
                strokeWidth={1}
                strokeDasharray="3 3"
                dot={false}
                name="Previous Year"
              />
            )}
          </ComposedChart>
        );

      case 'combined':
        return (
          <ComposedChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis
              dataKey="formattedDate"
              tick={{ fontSize: 12 }}
              axisLine={{ stroke: '#e0e0e0' }}
            />
            <YAxis
              yAxisId="left"
              domain={['dataMin - 0.5', 'dataMax + 0.5']}
              tick={{ fontSize: 12 }}
              axisLine={{ stroke: '#e0e0e0' }}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              tick={{ fontSize: 12 }}
              axisLine={{ stroke: '#e0e0e0' }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend />

            <Bar
              yAxisId="right"
              dataKey="responses"
              fill="#E5E7EB"
              name="Responses"
              opacity={0.6}
            />

            <Line
              yAxisId="left"
              type="monotone"
              dataKey="engagement"
              stroke="#3B82F6"
              strokeWidth={3}
              dot={{ fill: '#3B82F6', strokeWidth: 2, r: 4 }}
              activeDot={{ r: 6, fill: '#1D4ED8' }}
              name="Engagement Score"
            />

            {showTarget && (
              <ReferenceLine
                yAxisId="left"
                y={7.5}
                stroke="#10B981"
                strokeDasharray="5 5"
                label={{ value: "Target", position: "topRight" }}
              />
            )}
          </ComposedChart>
        );

      default:
        return (
          <LineChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis
              dataKey="formattedDate"
              tick={{ fontSize: 12 }}
              axisLine={{ stroke: '#e0e0e0' }}
            />
            <YAxis
              domain={['dataMin - 0.5', 'dataMax + 0.5']}
              tick={{ fontSize: 12 }}
              axisLine={{ stroke: '#e0e0e0' }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend />

            <Line
              type="monotone"
              dataKey="engagement"
              stroke="#3B82F6"
              strokeWidth={3}
              dot={{ fill: '#3B82F6', strokeWidth: 2, r: 4 }}
              activeDot={{ r: 6, fill: '#1D4ED8' }}
              name="Engagement Score"
            />

            {showTarget && (
              <ReferenceLine
                y={7.5}
                stroke="#10B981"
                strokeDasharray="5 5"
                label={{ value: "Target", position: "topRight" }}
              />
            )}

            {data.some(d => d.previousYear) && (
              <Line
                type="monotone"
                dataKey="previousYear"
                stroke="#6B7280"
                strokeWidth={2}
                strokeDasharray="3 3"
                dot={false}
                name="Previous Year"
              />
            )}

            {/* Department comparison lines */}
            {departmentData.map((dept) => (
              <Line
                key={dept.name}
                type="monotone"
                dataKey={`dept_${dept.name}`}
                stroke={dept.color}
                strokeWidth={2}
                dot={false}
                name={dept.name}
              />
            ))}
          </LineChart>
        );
    }
  };

  return (
    <div className="space-y-4">
      {/* Chart Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-4">
          {statistics && (
            <div className="flex items-center gap-4">
              <div className="text-sm">
                <span className="font-medium text-gray-900">
                  Current: {statistics.current.toFixed(1)}
                </span>
                <Badge
                  variant={statistics.trend > 0 ? 'default' : statistics.trend < 0 ? 'destructive' : 'outline'}
                  className="ml-2"
                >
                  {statistics.trend > 0 ? '+' : ''}{statistics.trend.toFixed(1)}
                </Badge>
              </div>
              <div className="text-sm text-gray-600">
                Avg: {statistics.average.toFixed(1)} • Range: {statistics.min.toFixed(1)}-{statistics.max.toFixed(1)}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Select
            value={timeFrame}
            onChange={(value) => setTimeFrame(value as any)}
            options={timeFrameOptions}
            className="w-32"
          />

          <Select
            value={viewType}
            onChange={(value) => setViewType(value as any)}
            options={viewTypeOptions}
            className="w-32"
          />

          <Button variant="outline" size="sm" icon={<Download className="h-4 w-4" />}>
            Export
          </Button>
        </div>
      </div>

      {/* Department Comparison Controls */}
      {showComparison && departments.length > 0 && (
        <div className="p-4 bg-gray-50 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <Info className="h-4 w-4 text-blue-600" />
            <span className="text-sm font-medium">Department Comparison</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {departments.map(dept => (
              <Badge
                key={dept}
                variant={selectedDepartments.includes(dept) ? 'default' : 'outline'}
                className="cursor-pointer"
                onClick={() => {
                  setSelectedDepartments(prev =>
                    prev.includes(dept)
                      ? prev.filter(d => d !== dept)
                      : [...prev, dept]
                  );
                }}
              >
                {dept}
              </Badge>
            ))}
          </div>
        </div>
      )}

      {/* Main Chart */}
      <div className="relative">
        <ResponsiveContainer width="100%" height={height}>
          {renderChart()}
        </ResponsiveContainer>

        {/* Brush for time selection */}
        {showBrush && processedData.length > 20 && (
          <div className="mt-4">
            <ResponsiveContainer width="100%" height={60}>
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
          </div>
        )}
      </div>

      {/* Chart Footer with Insights */}
      {statistics && (
        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg text-sm">
          <div className="flex items-center gap-4">
            <span className="text-gray-600">
              Volatility: {statistics.volatility.toFixed(2)}
            </span>
            <span className="text-gray-600">
              Data Points: {statistics.dataPoints}
            </span>
          </div>
          <div className="text-gray-600">
            Last Updated: {new Date().toLocaleTimeString()}
          </div>
        </div>
      )}
    </div>
  );
};

export { EngagementTrendChart };