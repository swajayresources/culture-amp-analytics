import React from 'react';
import { BaseChart } from './BaseChart';
import { CHART_COLORS } from '@/lib/constants';
import type { ChartData, ChartOptions } from 'chart.js';
import type { BaseComponentProps } from '@/types';

interface DoughnutChartProps extends BaseComponentProps {
  data: {
    labels: string[];
    values: number[];
    colors?: string[];
  };
  options?: ChartOptions<'doughnut'>;
  height?: number;
  loading?: boolean;
  error?: string;
  showLegend?: boolean;
  showLabels?: boolean;
  cutout?: string | number;
  onSegmentClick?: (segmentIndex: number, value: number, label: string) => void;
}

const DoughnutChart: React.FC<DoughnutChartProps> = ({
  data,
  options = {},
  height = 300,
  loading = false,
  error,
  showLegend = true,
  showLabels = false,
  cutout = '70%',
  onSegmentClick,
  ...props
}) => {
  // Generate colors if not provided
  const colors = data.colors || data.labels.map((_, index) =>
    CHART_COLORS.departments[index % CHART_COLORS.departments.length]
  );

  // Transform data for Chart.js
  const chartData: ChartData<'doughnut'> = {
    labels: data.labels,
    datasets: [{
      data: data.values,
      backgroundColor: colors,
      borderColor: colors.map(color => color),
      borderWidth: 2,
      hoverBorderWidth: 3,
      hoverOffset: 4
    }]
  };

  const defaultOptions: ChartOptions<'doughnut'> = {
    responsive: true,
    maintainAspectRatio: false,
    cutout,
    plugins: {
      tooltip: {
        backgroundColor: '#1F2937',
        titleColor: '#F9FAFB',
        bodyColor: '#F9FAFB',
        borderColor: '#374151',
        borderWidth: 1,
        cornerRadius: 8,
        displayColors: true,
        padding: 12,
        callbacks: {
          label: (context) => {
            const label = context.label || '';
            const value = context.parsed;
            const total = context.dataset.data.reduce((sum: number, val: number) => sum + val, 0);
            const percentage = ((value / total) * 100).toFixed(1);
            return `${label}: ${value.toLocaleString()} (${percentage}%)`;
          }
        }
      },
      legend: {
        display: showLegend,
        position: 'bottom',
        labels: {
          usePointStyle: true,
          padding: 20,
          font: {
            size: 12
          },
          generateLabels: (chart) => {
            const data = chart.data;
            if (data.labels && data.datasets.length > 0) {
              const dataset = data.datasets[0];
              return data.labels.map((label, index) => ({
                text: label as string,
                fillStyle: dataset.backgroundColor?.[index] as string || '#000',
                strokeStyle: dataset.borderColor?.[index] as string || '#000',
                lineWidth: dataset.borderWidth as number || 0,
                pointStyle: 'circle',
                index
              }));
            }
            return [];
          }
        }
      },
      datalabels: showLabels ? {
        display: true,
        color: '#ffffff',
        font: {
          weight: 'bold',
          size: 12
        },
        formatter: (value, context) => {
          const total = context.dataset.data.reduce((sum: number, val: number) => sum + val, 0);
          const percentage = ((value / total) * 100).toFixed(1);
          return percentage + '%';
        }
      } : {
        display: false
      }
    }
  };

  const mergedOptions = {
    ...defaultOptions,
    ...options,
    plugins: {
      ...defaultOptions.plugins,
      ...options.plugins
    }
  };

  const handleChartClick = (event: any, elements: any[]) => {
    if (onSegmentClick && elements.length > 0) {
      const element = elements[0];
      const segmentIndex = element.index;
      const value = chartData.datasets[0].data[segmentIndex] as number;
      const label = data.labels[segmentIndex];
      onSegmentClick(segmentIndex, value, label);
    }
  };

  // Calculate center text data
  const total = data.values.reduce((sum, val) => sum + val, 0);
  const centerText = {
    total: total.toLocaleString(),
    label: 'Total'
  };

  return (
    <div className="relative" {...props}>
      <BaseChart
        type="doughnut"
        data={chartData}
        options={mergedOptions}
        height={height}
        loading={loading}
        error={error}
        onChartClick={handleChartClick}
      />

      {/* Center text for doughnut chart */}
      {!loading && !error && total > 0 && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="text-center">
            <div className="text-2xl font-bold text-gray-900">{centerText.total}</div>
            <div className="text-sm text-gray-500">{centerText.label}</div>
          </div>
        </div>
      )}
    </div>
  );
};

export { DoughnutChart };