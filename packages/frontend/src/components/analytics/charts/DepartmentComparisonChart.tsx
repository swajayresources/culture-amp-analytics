import React, { useState, useMemo } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ComposedChart, Line, ScatterChart, Scatter, Cell
} from 'recharts';
import { Building2, TrendingUp, Target, Users, BarChart3 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';

interface DepartmentData {
  department: string;
  engagement: number;
  responseRate: number;
  sentiment: number;
  teamSize: number;
  managerEffectiveness: number;
  workLifeBalance: number;
  careerDevelopment: number;
  compensation: number;
  recognition: number;
  autonomy: number;
  trend: 'up' | 'down' | 'stable';
  previousPeriod?: number;
  target: number;
  quartile: 1 | 2 | 3 | 4;
}

interface DepartmentComparisonChartProps {
  data: DepartmentData[];
  height?: number;
  showBenchmarks?: boolean;
  showTrends?: boolean;
  comparisonMetric?: keyof DepartmentData;
  onDepartmentClick?: (department: DepartmentData) => void;
  loading?: boolean;
}

const DepartmentComparisonChart: React.FC<DepartmentComparisonChartProps> = ({
  data,
  height = 400,
  showBenchmarks = true,
  showTrends = false,
  comparisonMetric = 'engagement',
  onDepartmentClick,
  loading = false
}) => {
  const [viewMode, setViewMode] = useState<'bar' | 'radar' | 'scatter' | 'matrix'>('bar');
  const [selectedDepartments, setSelectedDepartments] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<'performance' | 'alphabetical' | 'size'>('performance');
  const [highlightQuartiles, setHighlightQuartiles] = useState(true);

  // Process and sort data
  const processedData = useMemo(() => {
    if (!data || data.length === 0) return [];

    let sortedData = [...data];

    switch (sortBy) {
      case 'alphabetical':
        sortedData.sort((a, b) => a.department.localeCompare(b.department));
        break;
      case 'performance':
        sortedData.sort((a, b) => b[comparisonMetric] as number - (a[comparisonMetric] as number));
        break;
      case 'size':
        sortedData.sort((a, b) => b.teamSize - a.teamSize);
        break;
    }

    return sortedData.map(item => ({
      ...item,
      shortName: item.department.length > 12
        ? item.department.substring(0, 9) + '...'
        : item.department,
      performanceIndex: calculatePerformanceIndex(item),
      relativePerformance: (item[comparisonMetric] as number / getMedianValue(data, comparisonMetric) * 100) - 100
    }));
  }, [data, sortBy, comparisonMetric]);

  // Calculate performance index
  const calculatePerformanceIndex = (dept: DepartmentData) => {
    const weights = {
      engagement: 0.3,
      sentiment: 0.2,
      responseRate: 0.15,
      managerEffectiveness: 0.15,
      workLifeBalance: 0.1,
      careerDevelopment: 0.1
    };

    return (
      dept.engagement * weights.engagement +
      dept.sentiment * weights.sentiment +
      dept.responseRate * weights.responseRate +
      dept.managerEffectiveness * weights.managerEffectiveness +
      dept.workLifeBalance * weights.workLifeBalance +
      dept.careerDevelopment * weights.careerDevelopment
    );
  };

  const getMedianValue = (data: DepartmentData[], metric: keyof DepartmentData) => {
    const values = data.map(d => d[metric] as number).sort((a, b) => a - b);
    return values[Math.floor(values.length / 2)];
  };

  // Calculate statistics
  const statistics = useMemo(() => {
    if (!processedData.length) return null;

    const values = processedData.map(d => d[comparisonMetric] as number);
    const avgValue = values.reduce((sum, val) => sum + val, 0) / values.length;
    const minValue = Math.min(...values);
    const maxValue = Math.max(...values);
    const stdDev = Math.sqrt(
      values.reduce((sum, val) => sum + Math.pow(val - avgValue, 2), 0) / values.length
    );

    const aboveTarget = processedData.filter(d => (d[comparisonMetric] as number) >= d.target).length;
    const topQuartile = processedData.filter(d => d.quartile === 1).length;
    const bottomQuartile = processedData.filter(d => d.quartile === 4).length;

    return {
      avgValue,
      minValue,
      maxValue,
      stdDev,
      aboveTarget,
      topQuartile,
      bottomQuartile,
      totalDepartments: processedData.length,
      variance: stdDev / avgValue * 100
    };
  }, [processedData, comparisonMetric]);

  // Prepare radar chart data
  const radarData = useMemo(() => {
    if (!processedData.length || selectedDepartments.length === 0) return [];

    const metrics = [
      'engagement', 'sentiment', 'responseRate', 'managerEffectiveness',
      'workLifeBalance', 'careerDevelopment', 'compensation', 'recognition'
    ];

    return metrics.map(metric => {
      const dataPoint: any = { metric };
      selectedDepartments.forEach(dept => {
        const deptData = processedData.find(d => d.department === dept);
        if (deptData) {
          dataPoint[dept] = deptData[metric as keyof DepartmentData];
        }
      });
      return dataPoint;
    });
  }, [processedData, selectedDepartments]);

  const getQuartileColor = (quartile: number) => {
    switch (quartile) {
      case 1: return '#10B981'; // Green - Top performer
      case 2: return '#3B82F6'; // Blue - Above average
      case 3: return '#F59E0B'; // Yellow - Below average
      case 4: return '#EF4444'; // Red - Bottom performer
      default: return '#6B7280';
    }
  };

  const getDepartmentColor = (dept: DepartmentData, index: number) => {
    if (highlightQuartiles) return getQuartileColor(dept.quartile);
    const colors = ['#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#F97316'];
    return colors[index % colors.length];
  };

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload || !payload.length) return null;

    const data = payload[0].payload;

    return (
      <div className="bg-white p-4 border border-gray-200 rounded-lg shadow-lg min-w-64">
        <p className="font-medium text-gray-900 mb-3">{data.department}</p>

        <div className="space-y-2 mb-3">
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">Engagement:</span>
            <span className="text-sm font-medium">{data.engagement.toFixed(1)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">Sentiment:</span>
            <span className="text-sm font-medium">{data.sentiment.toFixed(1)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">Response Rate:</span>
            <span className="text-sm font-medium">{data.responseRate.toFixed(1)}%</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">Team Size:</span>
            <span className="text-sm font-medium">{data.teamSize}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">Target:</span>
            <span className="text-sm font-medium">{data.target}</span>
          </div>
        </div>

        {data.previousPeriod && (
          <div className="pt-2 border-t border-gray-200 mb-2">
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500">vs. Previous:</span>
              <span className={`text-xs font-medium ${
                data[comparisonMetric] > data.previousPeriod ? 'text-green-600' :
                data[comparisonMetric] < data.previousPeriod ? 'text-red-600' : 'text-gray-600'
              }`}>
                {data[comparisonMetric] > data.previousPeriod ? '+' : ''}
                {(data[comparisonMetric] - data.previousPeriod).toFixed(1)}
              </span>
            </div>
          </div>
        )}

        <div className="pt-2 border-t border-gray-200">
          <Badge
            variant="outline"
            className={`text-xs`}
            style={{
              color: getQuartileColor(data.quartile),
              borderColor: getQuartileColor(data.quartile)
            }}
          >
            Q{data.quartile} PERFORMER
          </Badge>
        </div>
      </div>
    );
  };

  const viewModeOptions = [
    { label: 'Bar Chart', value: 'bar' },
    { label: 'Radar Chart', value: 'radar' },
    { label: 'Scatter Plot', value: 'scatter' },
    { label: 'Matrix View', value: 'matrix' }
  ];

  const sortOptions = [
    { label: 'Performance', value: 'performance' },
    { label: 'Alphabetical', value: 'alphabetical' },
    { label: 'Team Size', value: 'size' }
  ];

  const metricOptions = [
    { label: 'Engagement', value: 'engagement' },
    { label: 'Sentiment', value: 'sentiment' },
    { label: 'Response Rate', value: 'responseRate' },
    { label: 'Manager Effectiveness', value: 'managerEffectiveness' },
    { label: 'Work-Life Balance', value: 'workLifeBalance' },
    { label: 'Career Development', value: 'careerDevelopment' }
  ];

  if (loading) {
    return (
      <div className="relative">
        <div className="absolute inset-0 flex items-center justify-center bg-gray-50 rounded-lg">
          <div className="text-center">
            <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
            <p className="text-sm text-gray-600">Loading department data...</p>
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
          <Building2 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Department Data</h3>
          <p className="text-gray-600">Department comparison data will appear here once surveys are completed.</p>
        </div>
      </div>
    );
  }

  const renderChart = () => {
    const commonProps = {
      data: processedData,
      onClick: onDepartmentClick,
      margin: { top: 20, right: 30, left: 20, bottom: 60 }
    };

    switch (viewMode) {
      case 'radar':
        if (selectedDepartments.length === 0) {
          return (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <Target className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">Select departments below to compare</p>
              </div>
            </div>
          );
        }

        return (
          <RadarChart data={radarData} margin={{ top: 20, right: 80, bottom: 20, left: 80 }}>
            <PolarGrid />
            <PolarAngleAxis dataKey="metric" tick={{ fontSize: 12 }} />
            <PolarRadiusAxis angle={45} domain={[0, 10]} tick={{ fontSize: 10 }} />
            <Tooltip />
            <Legend />
            {selectedDepartments.map((dept, index) => {
              const color = `hsl(${index * 360 / selectedDepartments.length}, 70%, 50%)`;
              return (
                <Radar
                  key={dept}
                  name={dept}
                  dataKey={dept}
                  stroke={color}
                  fill={color}
                  fillOpacity={0.1}
                  strokeWidth={2}
                />
              );
            })}
          </RadarChart>
        );

      case 'scatter':
        return (
          <ScatterChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis
              dataKey="engagement"
              type="number"
              domain={['dataMin - 0.5', 'dataMax + 0.5']}
              name="Engagement"
              tick={{ fontSize: 12 }}
            />
            <YAxis
              dataKey="sentiment"
              type="number"
              domain={['dataMin - 0.5', 'dataMax + 0.5']}
              name="Sentiment"
              tick={{ fontSize: 12 }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Scatter name="Departments" fill="#3B82F6">
              {processedData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={getDepartmentColor(entry, index)} />
              ))}
            </Scatter>
          </ScatterChart>
        );

      case 'matrix':
        return (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left font-medium text-gray-900">Department</th>
                  <th className="px-3 py-2 text-center font-medium text-gray-900">Engagement</th>
                  <th className="px-3 py-2 text-center font-medium text-gray-900">Sentiment</th>
                  <th className="px-3 py-2 text-center font-medium text-gray-900">Response Rate</th>
                  <th className="px-3 py-2 text-center font-medium text-gray-900">Manager Effectiveness</th>
                  <th className="px-3 py-2 text-center font-medium text-gray-900">Work-Life Balance</th>
                  <th className="px-3 py-2 text-center font-medium text-gray-900">Career Dev</th>
                  <th className="px-3 py-2 text-center font-medium text-gray-900">Quartile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {processedData.map((dept, index) => (
                  <tr
                    key={index}
                    className={`hover:bg-gray-50 ${onDepartmentClick ? 'cursor-pointer' : ''}`}
                    onClick={() => onDepartmentClick?.(dept)}
                  >
                    <td className="px-3 py-2 font-medium text-gray-900">{dept.department}</td>
                    <td className="px-3 py-2 text-center">{dept.engagement.toFixed(1)}</td>
                    <td className="px-3 py-2 text-center">{dept.sentiment.toFixed(1)}</td>
                    <td className="px-3 py-2 text-center">{dept.responseRate.toFixed(1)}%</td>
                    <td className="px-3 py-2 text-center">{dept.managerEffectiveness.toFixed(1)}</td>
                    <td className="px-3 py-2 text-center">{dept.workLifeBalance.toFixed(1)}</td>
                    <td className="px-3 py-2 text-center">{dept.careerDevelopment.toFixed(1)}</td>
                    <td className="px-3 py-2 text-center">
                      <Badge
                        variant="outline"
                        style={{
                          color: getQuartileColor(dept.quartile),
                          borderColor: getQuartileColor(dept.quartile)
                        }}
                      >
                        Q{dept.quartile}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
              tick={{ fontSize: 12 }}
              label={{ value: 'Score', angle: -90, position: 'insideLeft' }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend />

            <Bar
              dataKey={comparisonMetric}
              name={metricOptions.find(m => m.value === comparisonMetric)?.label}
              radius={[4, 4, 0, 0]}
            >
              {processedData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={getDepartmentColor(entry, index)} />
              ))}
            </Bar>

            {showBenchmarks && (
              <Line
                type="monotone"
                dataKey="target"
                stroke="#10B981"
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={false}
                name="Target"
              />
            )}
          </BarChart>
        );
    }
  };

  return (
    <div className="space-y-4">
      {/* Chart Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-center gap-4">
          {statistics && (
            <div className="flex items-center gap-6">
              <div className="text-sm">
                <span className="text-gray-600">Average:</span>
                <span className="font-medium text-gray-900 ml-1">
                  {statistics.avgValue.toFixed(1)}
                </span>
              </div>
              <div className="text-sm">
                <span className="text-gray-600">Above Target:</span>
                <span className="font-medium text-gray-900 ml-1">
                  {statistics.aboveTarget}/{statistics.totalDepartments}
                </span>
              </div>
              <div className="text-sm">
                <span className="text-gray-600">Variance:</span>
                <span className="font-medium text-gray-900 ml-1">
                  {statistics.variance.toFixed(1)}%
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={comparisonMetric}
            onChange={(value) => setComparisonMetric?.(value as keyof DepartmentData)}
            options={metricOptions}
            className="w-40"
          />

          <Select
            value={viewMode}
            onChange={(value) => setViewMode(value as any)}
            options={viewModeOptions}
            className="w-32"
          />

          <Select
            value={sortBy}
            onChange={(value) => setSortBy(value as any)}
            options={sortOptions}
            className="w-32"
          />

          <Button
            variant={highlightQuartiles ? 'default' : 'outline'}
            size="sm"
            onClick={() => setHighlightQuartiles(!highlightQuartiles)}
          >
            Show Quartiles
          </Button>
        </div>
      </div>

      {/* Department Selection for Radar Chart */}
      {viewMode === 'radar' && (
        <div className="p-4 bg-gray-50 rounded-lg">
          <div className="flex items-center gap-2 mb-3">
            <Target className="h-4 w-4 text-blue-600" />
            <span className="text-sm font-medium">Select departments to compare (max 5):</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {processedData.map(dept => (
              <Badge
                key={dept.department}
                variant={selectedDepartments.includes(dept.department) ? 'default' : 'outline'}
                className="cursor-pointer"
                onClick={() => {
                  setSelectedDepartments(prev => {
                    if (prev.includes(dept.department)) {
                      return prev.filter(d => d !== dept.department);
                    } else if (prev.length < 5) {
                      return [...prev, dept.department];
                    }
                    return prev;
                  });
                }}
              >
                {dept.department}
              </Badge>
            ))}
          </div>
        </div>
      )}

      {/* Quartile Legend */}
      {highlightQuartiles && viewMode !== 'matrix' && (
        <div className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg">
          <span className="text-sm font-medium text-gray-700">Performance Quartiles:</span>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-green-500"></div>
              <span className="text-xs">Q1 (Top)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-blue-500"></div>
              <span className="text-xs">Q2 (Above Avg)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-yellow-500"></div>
              <span className="text-xs">Q3 (Below Avg)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-red-500"></div>
              <span className="text-xs">Q4 (Bottom)</span>
            </div>
          </div>
        </div>
      )}

      {/* Main Chart */}
      <ResponsiveContainer width="100%" height={height}>
        {renderChart()}
      </ResponsiveContainer>

      {/* Summary Statistics */}
      {statistics && viewMode !== 'matrix' && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg">
          <div className="text-center">
            <div className="text-lg font-bold text-gray-900">
              {statistics.topQuartile}
            </div>
            <div className="text-xs text-gray-600">Top Performers</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-gray-900">
              {statistics.avgValue.toFixed(1)}
            </div>
            <div className="text-xs text-gray-600">Average Score</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-gray-900">
              {statistics.maxValue.toFixed(1)}
            </div>
            <div className="text-xs text-gray-600">Best Performance</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-gray-900">
              {statistics.bottomQuartile}
            </div>
            <div className="text-xs text-gray-600">Needs Attention</div>
          </div>
        </div>
      )}
    </div>
  );
};

export { DepartmentComparisonChart };