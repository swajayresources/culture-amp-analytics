import React, { useState, useMemo } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell, TreemapChart, Treemap
} from 'recharts';
import {
  Users, Filter, Building2, MapPin, Calendar, GraduationCap,
  Clock, UserCheck, Layers, TrendingUp, Target
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';

interface EmployeeSegment {
  id: string;
  name: string;
  count: number;
  percentage: number;
  avgEngagement: number;
  avgSentiment: number;
  responseRate: number;
  trend: 'up' | 'down' | 'stable';
  riskLevel: 'low' | 'medium' | 'high';
  keyInsights: string[];
}

interface SegmentationFilter {
  type: 'department' | 'location' | 'tenure' | 'role' | 'age' | 'manager';
  value: string;
  label: string;
}

interface SegmentationViewProps {
  segments: EmployeeSegment[];
  totalEmployees: number;
  availableFilters: SegmentationFilter[];
  onSegmentClick?: (segment: EmployeeSegment) => void;
  onFilterChange?: (filters: SegmentationFilter[]) => void;
  loading?: boolean;
}

const SegmentationView: React.FC<SegmentationViewProps> = ({
  segments,
  totalEmployees,
  availableFilters,
  onSegmentClick,
  onFilterChange,
  loading = false
}) => {
  const [viewMode, setViewMode] = useState<'overview' | 'engagement' | 'risk' | 'detailed'>('overview');
  const [selectedFilters, setSelectedFilters] = useState<SegmentationFilter[]>([]);
  const [sortBy, setSortBy] = useState<'size' | 'engagement' | 'risk'>('size');
  const [showOnlyHighRisk, setShowOnlyHighRisk] = useState(false);

  // Process segment data based on filters and view mode
  const processedSegments = useMemo(() => {
    if (!segments) return [];

    let filtered = [...segments];

    // Apply risk filter if enabled
    if (showOnlyHighRisk) {
      filtered = filtered.filter(segment => segment.riskLevel === 'high');
    }

    // Sort segments
    switch (sortBy) {
      case 'size':
        filtered.sort((a, b) => b.count - a.count);
        break;
      case 'engagement':
        filtered.sort((a, b) => a.avgEngagement - b.avgEngagement);
        break;
      case 'risk':
        const riskOrder = { 'high': 3, 'medium': 2, 'low': 1 };
        filtered.sort((a, b) => riskOrder[b.riskLevel] - riskOrder[a.riskLevel]);
        break;
    }

    return filtered.map(segment => ({
      ...segment,
      engagementScore: segment.avgEngagement * 10, // Scale for better visualization
      riskScore: segment.riskLevel === 'high' ? 3 : segment.riskLevel === 'medium' ? 2 : 1
    }));
  }, [segments, showOnlyHighRisk, sortBy]);

  // Calculate overview statistics
  const statistics = useMemo(() => {
    if (!processedSegments.length) return null;

    const totalSegmentEmployees = processedSegments.reduce((sum, seg) => sum + seg.count, 0);
    const avgEngagement = processedSegments.reduce((sum, seg) => sum + seg.avgEngagement * seg.count, 0) / totalSegmentEmployees;
    const avgSentiment = processedSegments.reduce((sum, seg) => sum + seg.avgSentiment * seg.count, 0) / totalSegmentEmployees;
    const avgResponseRate = processedSegments.reduce((sum, seg) => sum + seg.responseRate * seg.count, 0) / totalSegmentEmployees;

    const highRiskSegments = processedSegments.filter(seg => seg.riskLevel === 'high');
    const highRiskEmployees = highRiskSegments.reduce((sum, seg) => sum + seg.count, 0);

    const improvingSegments = processedSegments.filter(seg => seg.trend === 'up').length;
    const decliningSegments = processedSegments.filter(seg => seg.trend === 'down').length;

    const largestSegment = processedSegments.reduce((max, seg) => seg.count > max.count ? seg : max, processedSegments[0]);
    const smallestSegment = processedSegments.reduce((min, seg) => seg.count < min.count ? seg : min, processedSegments[0]);

    return {
      totalSegments: processedSegments.length,
      avgEngagement,
      avgSentiment,
      avgResponseRate,
      highRiskEmployees,
      highRiskPercentage: (highRiskEmployees / totalSegmentEmployees) * 100,
      improvingSegments,
      decliningSegments,
      largestSegment,
      smallestSegment,
      coverage: (totalSegmentEmployees / totalEmployees) * 100
    };
  }, [processedSegments, totalEmployees]);

  // Prepare data for different visualizations
  const pieData = useMemo(() => {
    return processedSegments.map(segment => ({
      name: segment.name,
      value: segment.count,
      percentage: segment.percentage,
      fill: getRiskColor(segment.riskLevel)
    }));
  }, [processedSegments]);

  const treemapData = useMemo(() => {
    return processedSegments.map(segment => ({
      name: segment.name,
      size: segment.count,
      engagement: segment.avgEngagement,
      risk: segment.riskLevel,
      fill: getRiskColor(segment.riskLevel)
    }));
  }, [processedSegments]);

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'high': return '#EF4444';
      case 'medium': return '#F59E0B';
      case 'low': return '#10B981';
      default: return '#6B7280';
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up':
        return <TrendingUp className="h-4 w-4 text-green-600" />;
      case 'down':
        return <TrendingUp className="h-4 w-4 text-red-600 rotate-180" />;
      default:
        return <Target className="h-4 w-4 text-gray-400" />;
    }
  };

  const getFilterIcon = (filterType: string) => {
    switch (filterType) {
      case 'department': return <Building2 className="h-4 w-4" />;
      case 'location': return <MapPin className="h-4 w-4" />;
      case 'tenure': return <Calendar className="h-4 w-4" />;
      case 'role': return <UserCheck className="h-4 w-4" />;
      case 'age': return <Users className="h-4 w-4" />;
      case 'manager': return <GraduationCap className="h-4 w-4" />;
      default: return <Filter className="h-4 w-4" />;
    }
  };

  // Custom tooltip
  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload || !payload.length) return null;

    const data = payload[0].payload;

    return (
      <div className="bg-white p-4 border border-gray-200 rounded-lg shadow-lg min-w-64">
        <p className="font-medium text-gray-900 mb-3">{data.name}</p>

        <div className="space-y-2 mb-3">
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">Employee Count:</span>
            <span className="text-sm font-medium">{data.count.toLocaleString()}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">Percentage:</span>
            <span className="text-sm font-medium">{data.percentage.toFixed(1)}%</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">Avg Engagement:</span>
            <span className="text-sm font-medium">{data.avgEngagement.toFixed(1)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">Response Rate:</span>
            <span className="text-sm font-medium">{data.responseRate.toFixed(1)}%</span>
          </div>
        </div>

        <div className="pt-2 border-t border-gray-200">
          <div className="flex items-center justify-between">
            <Badge
              variant="outline"
              className={`text-xs`}
              style={{
                color: getRiskColor(data.riskLevel),
                borderColor: getRiskColor(data.riskLevel)
              }}
            >
              {data.riskLevel.toUpperCase()} RISK
            </Badge>
            {getTrendIcon(data.trend)}
          </div>
        </div>
      </div>
    );
  };

  const handleFilterToggle = (filter: SegmentationFilter) => {
    const newFilters = selectedFilters.some(f => f.value === filter.value)
      ? selectedFilters.filter(f => f.value !== filter.value)
      : [...selectedFilters, filter];

    setSelectedFilters(newFilters);
    onFilterChange?.(newFilters);
  };

  const viewModeOptions = [
    { label: 'Overview', value: 'overview' },
    { label: 'Engagement Focus', value: 'engagement' },
    { label: 'Risk Analysis', value: 'risk' },
    { label: 'Detailed View', value: 'detailed' }
  ];

  const sortOptions = [
    { label: 'By Size', value: 'size' },
    { label: 'By Engagement', value: 'engagement' },
    { label: 'By Risk', value: 'risk' }
  ];

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-center h-96 bg-gray-50 rounded-lg animate-pulse">
          <div className="text-center">
            <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
            <p className="text-sm text-gray-600">Loading segmentation data...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!processedSegments || processedSegments.length === 0) {
    return (
      <div className="flex items-center justify-center h-96 bg-gray-50 rounded-lg">
        <div className="text-center">
          <Layers className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Segmentation Data</h3>
          <p className="text-gray-600">Employee segments will appear here once data is processed.</p>
        </div>
      </div>
    );
  }

  const renderMainVisualization = () => {
    switch (viewMode) {
      case 'engagement':
        return (
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={processedSegments} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis
                dataKey="name"
                angle={-45}
                textAnchor="end"
                height={80}
                tick={{ fontSize: 12 }}
                interval={0}
              />
              <YAxis
                tick={{ fontSize: 12 }}
                label={{ value: 'Engagement Score', angle: -90, position: 'insideLeft' }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend />
              <Bar dataKey="avgEngagement" name="Avg Engagement" fill="#3B82F6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        );

      case 'risk':
        return (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percentage }) => `${name}: ${percentage.toFixed(1)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>

            <div className="space-y-3">
              <h4 className="font-medium text-gray-900">Risk Level Distribution</h4>
              {processedSegments
                .filter((_, i) => i < 5)
                .map((segment) => (
                  <div key={segment.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-4 h-4 rounded"
                        style={{ backgroundColor: getRiskColor(segment.riskLevel) }}
                      />
                      <span className="text-sm font-medium">{segment.name}</span>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium">{segment.count.toLocaleString()}</div>
                      <div className="text-xs text-gray-600">{segment.percentage.toFixed(1)}%</div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        );

      case 'detailed':
        return (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left font-medium text-gray-900">Segment</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-900">Count</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-900">%</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-900">Engagement</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-900">Sentiment</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-900">Response Rate</th>
                  <th className="px-4 py-3 text-center font-medium text-gray-900">Trend</th>
                  <th className="px-4 py-3 text-center font-medium text-gray-900">Risk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {processedSegments.map((segment) => (
                  <tr
                    key={segment.id}
                    className={`hover:bg-gray-50 ${onSegmentClick ? 'cursor-pointer' : ''}`}
                    onClick={() => onSegmentClick?.(segment)}
                  >
                    <td className="px-4 py-3 font-medium text-gray-900">{segment.name}</td>
                    <td className="px-4 py-3 text-right text-gray-600">{segment.count.toLocaleString()}</td>
                    <td className="px-4 py-3 text-right text-gray-600">{segment.percentage.toFixed(1)}%</td>
                    <td className="px-4 py-3 text-right text-gray-600">{segment.avgEngagement.toFixed(1)}</td>
                    <td className="px-4 py-3 text-right text-gray-600">{segment.avgSentiment.toFixed(1)}</td>
                    <td className="px-4 py-3 text-right text-gray-600">{segment.responseRate.toFixed(1)}%</td>
                    <td className="px-4 py-3 text-center">{getTrendIcon(segment.trend)}</td>
                    <td className="px-4 py-3 text-center">
                      <Badge
                        variant="outline"
                        style={{
                          color: getRiskColor(segment.riskLevel),
                          borderColor: getRiskColor(segment.riskLevel)
                        }}
                      >
                        {segment.riskLevel}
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
          <ResponsiveContainer width="100%" height={400}>
            <Treemap
              data={treemapData}
              dataKey="size"
              aspectRatio={4 / 3}
              stroke="#fff"
              fill="#8884d8"
              content={<CustomTreemapContent />}
            />
          </ResponsiveContainer>
        );
    }
  };

  const CustomTreemapContent = (props: any) => {
    const { root, depth, x, y, width, height, index, payload, colors, rank, name } = props;

    return (
      <g>
        <rect
          x={x}
          y={y}
          width={width}
          height={height}
          style={{
            fill: payload.fill || colors[Math.floor(index / root.children.length * colors.length)],
            stroke: '#fff',
            strokeWidth: 2 / (depth + 1e-10),
            strokeOpacity: 1 / (depth + 1e-10),
          }}
        />
        {depth === 1 && width > 80 && height > 30 && (
          <>
            <text
              x={x + width / 2}
              y={y + height / 2}
              textAnchor="middle"
              fill="#fff"
              fontSize={12}
              fontWeight="bold"
            >
              {name}
            </text>
            <text
              x={x + width / 2}
              y={y + height / 2 + 15}
              textAnchor="middle"
              fill="#fff"
              fontSize={10}
            >
              {payload.size?.toLocaleString()}
            </text>
          </>
        )}
      </g>
    );
  };

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          <Select
            value={viewMode}
            onChange={(value) => setViewMode(value as any)}
            options={viewModeOptions}
            className="w-40"
          />

          <Select
            value={sortBy}
            onChange={(value) => setSortBy(value as any)}
            options={sortOptions}
            className="w-32"
          />

          <Button
            variant={showOnlyHighRisk ? 'default' : 'outline'}
            size="sm"
            onClick={() => setShowOnlyHighRisk(!showOnlyHighRisk)}
          >
            High Risk Only
          </Button>
        </div>

        {statistics && (
          <div className="flex items-center gap-4 text-sm">
            <span className="text-gray-600">
              <strong>{statistics.totalSegments}</strong> segments
            </span>
            <span className="text-gray-600">
              <strong>{statistics.coverage.toFixed(1)}%</strong> coverage
            </span>
            <span className="text-red-600">
              <strong>{statistics.highRiskPercentage.toFixed(1)}%</strong> high risk
            </span>
          </div>
        )}
      </div>

      {/* Filter Selection */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Segmentation Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {availableFilters.map((filter) => (
              <Button
                key={filter.value}
                variant={selectedFilters.some(f => f.value === filter.value) ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleFilterToggle(filter)}
                className="justify-start gap-2"
              >
                {getFilterIcon(filter.type)}
                {filter.label}
              </Button>
            ))}
          </div>

          {selectedFilters.length > 0 && (
            <div className="mt-4 pt-4 border-t border-gray-200">
              <div className="flex flex-wrap gap-2">
                <span className="text-sm text-gray-600">Active filters:</span>
                {selectedFilters.map((filter) => (
                  <Badge
                    key={filter.value}
                    variant="default"
                    className="cursor-pointer"
                    onClick={() => handleFilterToggle(filter)}
                  >
                    {filter.label} ×
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Main Visualization */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Layers className="h-5 w-5" />
              Employee Segmentation - {viewModeOptions.find(v => v.value === viewMode)?.label}
            </div>
            {statistics && (
              <div className="flex items-center gap-2">
                {statistics.improvingSegments > 0 && (
                  <Badge variant="outline" className="text-green-600">
                    {statistics.improvingSegments} improving
                  </Badge>
                )}
                {statistics.decliningSegments > 0 && (
                  <Badge variant="outline" className="text-red-600">
                    {statistics.decliningSegments} declining
                  </Badge>
                )}
              </div>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {renderMainVisualization()}
        </CardContent>
      </Card>

      {/* Segment Insights */}
      {viewMode !== 'detailed' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {processedSegments.slice(0, 3).map((segment) => (
            <Card
              key={segment.id}
              className={`cursor-pointer hover:shadow-md transition-shadow ${
                segment.riskLevel === 'high' ? 'border-red-200' : ''
              }`}
              onClick={() => onSegmentClick?.(segment)}
            >
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-medium text-gray-900">{segment.name}</h4>
                  <Badge
                    variant="outline"
                    style={{
                      color: getRiskColor(segment.riskLevel),
                      borderColor: getRiskColor(segment.riskLevel)
                    }}
                  >
                    {segment.riskLevel}
                  </Badge>
                </div>

                <div className="space-y-2 mb-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Size:</span>
                    <span className="font-medium">{segment.count.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Engagement:</span>
                    <span className="font-medium">{segment.avgEngagement.toFixed(1)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Response Rate:</span>
                    <span className="font-medium">{segment.responseRate.toFixed(1)}%</span>
                  </div>
                </div>

                {segment.keyInsights && segment.keyInsights.length > 0 && (
                  <div>
                    <div className="text-xs text-gray-500 mb-2">Key Insights:</div>
                    <ul className="text-xs text-gray-600 space-y-1">
                      {segment.keyInsights.slice(0, 2).map((insight, idx) => (
                        <li key={idx}>• {insight}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export { SegmentationView };