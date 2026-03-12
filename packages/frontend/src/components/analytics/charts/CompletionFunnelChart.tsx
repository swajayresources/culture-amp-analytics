import React, { useState, useMemo } from 'react';
import {
  FunnelChart, Funnel, Tooltip, ResponsiveContainer, Cell,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend
} from 'recharts';
import { TrendingDown, Users, Target, AlertTriangle, Info } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';

interface FunnelStage {
  name: string;
  started: number;
  completed: number;
  dropOffRate: number;
  avgTimeSpent: number;
  commonExitReasons?: string[];
  difficulty: 'easy' | 'medium' | 'hard';
}

interface CompletionFunnelChartProps {
  data: FunnelStage[];
  height?: number;
  showDropoffAnalysis?: boolean;
  showTimeAnalysis?: boolean;
  onStageClick?: (stage: FunnelStage) => void;
  loading?: boolean;
  surveyTitle?: string;
}

const CompletionFunnelChart: React.FC<CompletionFunnelChartProps> = ({
  data,
  height = 400,
  showDropoffAnalysis = true,
  showTimeAnalysis = false,
  onStageClick,
  loading = false,
  surveyTitle = "Survey"
}) => {
  const [viewMode, setViewMode] = useState<'funnel' | 'dropoff' | 'time'>('funnel');
  const [highlightIssues, setHighlightIssues] = useState(true);

  // Process data for visualization
  const processedData = useMemo(() => {
    if (!data || data.length === 0) return [];

    return data.map((stage, index) => ({
      ...stage,
      completionRate: (stage.completed / stage.started) * 100,
      cumulativeDropoff: index > 0 ?
        ((data[0].started - stage.started) / data[0].started) * 100 : 0,
      isProblematic: stage.dropOffRate > 30,
      timePerStep: stage.avgTimeSpent,
      efficiency: stage.completed / stage.avgTimeSpent
    }));
  }, [data]);

  // Calculate key statistics
  const statistics = useMemo(() => {
    if (!processedData.length) return null;

    const overallCompletion = (processedData[processedData.length - 1].completed / processedData[0].started) * 100;
    const totalDropoffs = processedData[0].started - processedData[processedData.length - 1].completed;
    const avgTimeToComplete = processedData.reduce((sum, stage) => sum + stage.avgTimeSpent, 0);
    const problematicStages = processedData.filter(stage => stage.isProblematic).length;
    const biggestDropoff = Math.max(...processedData.map(s => s.dropOffRate));
    const bottleneck = processedData.find(s => s.dropOffRate === biggestDropoff);

    return {
      overallCompletion,
      totalDropoffs,
      avgTimeToComplete,
      problematicStages,
      biggestDropoff,
      bottleneck,
      totalStages: processedData.length
    };
  }, [processedData]);

  // Custom tooltip for funnel chart
  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload || !payload.length) return null;

    const data = payload[0].payload;

    return (
      <div className="bg-white p-4 border border-gray-200 rounded-lg shadow-lg min-w-64">
        <p className="font-medium text-gray-900 mb-3">{data.name}</p>

        <div className="space-y-2 mb-3">
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">Started:</span>
            <span className="text-sm font-medium">{data.started.toLocaleString()}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">Completed:</span>
            <span className="text-sm font-medium">{data.completed.toLocaleString()}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">Drop-off Rate:</span>
            <span className={`text-sm font-medium ${
              data.dropOffRate > 30 ? 'text-red-600' :
              data.dropOffRate > 20 ? 'text-yellow-600' : 'text-green-600'
            }`}>
              {data.dropOffRate.toFixed(1)}%
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">Avg Time:</span>
            <span className="text-sm font-medium">{Math.round(data.avgTimeSpent / 60)}m</span>
          </div>
        </div>

        {data.commonExitReasons && data.commonExitReasons.length > 0 && (
          <div className="pt-2 border-t border-gray-200">
            <p className="text-xs text-gray-500 mb-2">Common Exit Reasons:</p>
            <div className="space-y-1">
              {data.commonExitReasons.slice(0, 3).map((reason, idx) => (
                <p key={idx} className="text-xs text-gray-600">• {reason}</p>
              ))}
            </div>
          </div>
        )}

        <div className="pt-2 border-t border-gray-200">
          <Badge
            variant="outline"
            className={`text-xs ${
              data.difficulty === 'easy' ? 'text-green-600' :
              data.difficulty === 'medium' ? 'text-yellow-600' : 'text-red-600'
            }`}
          >
            {data.difficulty.toUpperCase()} DIFFICULTY
          </Badge>
        </div>
      </div>
    );
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return '#10B981';
      case 'medium': return '#F59E0B';
      case 'hard': return '#EF4444';
      default: return '#6B7280';
    }
  };

  const getStageColor = (stage: any, index: number) => {
    if (highlightIssues && stage.isProblematic) return '#EF4444';
    const baseColors = ['#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#F97316'];
    return baseColors[index % baseColors.length];
  };

  const viewModeOptions = [
    { label: 'Funnel View', value: 'funnel' },
    { label: 'Drop-off Analysis', value: 'dropoff' },
    { label: 'Time Analysis', value: 'time' }
  ];

  if (loading) {
    return (
      <div className="relative">
        <div className="absolute inset-0 flex items-center justify-center bg-gray-50 rounded-lg">
          <div className="text-center">
            <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
            <p className="text-sm text-gray-600">Loading funnel data...</p>
          </div>
        </div>
        <div className="h-96 opacity-30">
          <ResponsiveContainer width="100%" height="100%">
            <FunnelChart data={[]} />
          </ResponsiveContainer>
        </div>
      </div>
    );
  }

  if (!processedData || processedData.length === 0) {
    return (
      <div className="flex items-center justify-center h-96 bg-gray-50 rounded-lg">
        <div className="text-center">
          <TrendingDown className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Funnel Data</h3>
          <p className="text-gray-600">Survey completion data will appear here once responses are collected.</p>
        </div>
      </div>
    );
  }

  const renderChart = () => {
    const commonProps = {
      data: processedData,
      onClick: onStageClick,
      margin: { top: 20, right: 30, left: 20, bottom: 20 }
    };

    switch (viewMode) {
      case 'dropoff':
        return (
          <BarChart {...commonProps}>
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
              label={{ value: 'Drop-off Rate (%)', angle: -90, position: 'insideLeft' }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend />

            <Bar
              dataKey="dropOffRate"
              name="Drop-off Rate"
              radius={[4, 4, 0, 0]}
            >
              {processedData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={getStageColor(entry, index)} />
              ))}
            </Bar>
          </BarChart>
        );

      case 'time':
        return (
          <BarChart {...commonProps}>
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
              label={{ value: 'Time (minutes)', angle: -90, position: 'insideLeft' }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend />

            <Bar
              dataKey="avgTimeSpent"
              name="Avg Time Spent (seconds)"
              fill="#3B82F6"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        );

      default:
        return (
          <FunnelChart {...commonProps}>
            <Tooltip content={<CustomTooltip />} />
            <Funnel
              dataKey="completed"
              nameKey="name"
              isAnimationActive
              animationDuration={1000}
            >
              {processedData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={getStageColor(entry, index)} />
              ))}
            </Funnel>
          </FunnelChart>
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
                <span className="text-gray-600">Overall Completion:</span>
                <span className="font-medium text-gray-900 ml-1">
                  {statistics.overallCompletion.toFixed(1)}%
                </span>
              </div>
              <div className="text-sm">
                <span className="text-gray-600">Total Dropoffs:</span>
                <span className="font-medium text-gray-900 ml-1">
                  {statistics.totalDropoffs.toLocaleString()}
                </span>
              </div>
              {statistics.problematicStages > 0 && (
                <div className="flex items-center gap-1">
                  <AlertTriangle className="h-4 w-4 text-red-600" />
                  <span className="text-sm text-red-600">
                    {statistics.problematicStages} problem stage{statistics.problematicStages !== 1 ? 's' : ''}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Select
            value={viewMode}
            onChange={(value) => setViewMode(value as any)}
            options={viewModeOptions}
            className="w-40"
          />

          <Button
            variant={highlightIssues ? 'default' : 'outline'}
            size="sm"
            onClick={() => setHighlightIssues(!highlightIssues)}
          >
            Highlight Issues
          </Button>
        </div>
      </div>

      {/* Issue Alert */}
      {statistics && statistics.bottleneck && statistics.biggestDropoff > 30 && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="font-medium text-red-900">High Drop-off Detected</h4>
              <p className="text-sm text-red-700 mt-1">
                The "{statistics.bottleneck.name}" stage has a {statistics.biggestDropoff.toFixed(1)}%
                drop-off rate. Consider simplifying questions or reducing complexity.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Main Chart */}
      <ResponsiveContainer width="100%" height={height}>
        {renderChart()}
      </ResponsiveContainer>

      {/* Stage Analysis Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-gray-900">Stage</th>
              <th className="px-4 py-3 text-right font-medium text-gray-900">Started</th>
              <th className="px-4 py-3 text-right font-medium text-gray-900">Completed</th>
              <th className="px-4 py-3 text-right font-medium text-gray-900">Drop-off</th>
              <th className="px-4 py-3 text-right font-medium text-gray-900">Avg Time</th>
              <th className="px-4 py-3 text-center font-medium text-gray-900">Difficulty</th>
              <th className="px-4 py-3 text-center font-medium text-gray-900">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {processedData.map((stage, index) => (
              <tr
                key={index}
                className={`hover:bg-gray-50 ${onStageClick ? 'cursor-pointer' : ''}`}
                onClick={() => onStageClick?.(stage)}
              >
                <td className="px-4 py-3">
                  <div className="font-medium text-gray-900">{stage.name}</div>
                </td>
                <td className="px-4 py-3 text-right text-gray-600">
                  {stage.started.toLocaleString()}
                </td>
                <td className="px-4 py-3 text-right text-gray-600">
                  {stage.completed.toLocaleString()}
                </td>
                <td className="px-4 py-3 text-right">
                  <span className={`font-medium ${
                    stage.dropOffRate > 30 ? 'text-red-600' :
                    stage.dropOffRate > 20 ? 'text-yellow-600' : 'text-green-600'
                  }`}>
                    {stage.dropOffRate.toFixed(1)}%
                  </span>
                </td>
                <td className="px-4 py-3 text-right text-gray-600">
                  {Math.round(stage.avgTimeSpent / 60)}m
                </td>
                <td className="px-4 py-3 text-center">
                  <Badge
                    variant="outline"
                    className={`text-xs ${
                      stage.difficulty === 'easy' ? 'text-green-600' :
                      stage.difficulty === 'medium' ? 'text-yellow-600' : 'text-red-600'
                    }`}
                  >
                    {stage.difficulty}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-center">
                  {stage.isProblematic ? (
                    <AlertTriangle className="h-4 w-4 text-red-600 mx-auto" />
                  ) : (
                    <div className="w-2 h-2 bg-green-500 rounded-full mx-auto"></div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Summary Statistics */}
      {statistics && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg">
          <div className="text-center">
            <div className="text-lg font-bold text-gray-900">
              {Math.round(statistics.avgTimeToComplete / 60)}m
            </div>
            <div className="text-xs text-gray-600">Avg Completion Time</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-gray-900">
              {statistics.totalStages}
            </div>
            <div className="text-xs text-gray-600">Total Stages</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-gray-900">
              {((processedData[processedData.length - 1].completed / processedData[0].started) * 100).toFixed(1)}%
            </div>
            <div className="text-xs text-gray-600">Completion Rate</div>
          </div>
          <div className="text-center">
            <div className={`text-lg font-bold ${
              statistics.problematicStages > 0 ? 'text-red-600' : 'text-green-600'
            }`}>
              {statistics.problematicStages}
            </div>
            <div className="text-xs text-gray-600">Problem Areas</div>
          </div>
        </div>
      )}
    </div>
  );
};

export { CompletionFunnelChart };