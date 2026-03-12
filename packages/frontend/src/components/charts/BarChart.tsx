import React from 'react';
import { BaseChart } from './BaseChart';
import { CHART_COLORS } from '@/lib/constants';
import type { ChartData, ChartOptions } from 'chart.js';
import type { BaseComponentProps } from '@/types';

interface BarChartProps extends BaseComponentProps {
  data: {
    labels: string[];
    datasets: Array<{
      label: string;
      data: number[];
      color?: string | string[];
    }>;
  };
  options?: ChartOptions<'bar'>;
  height?: number;
  loading?: boolean;
  error?: string;
  horizontal?: boolean;
  stacked?: boolean;
  onBarClick?: (datasetIndex: number, dataIndex: number, value: number) => void;
}

const BarChart: React.FC<BarChartProps> = ({
  data,
  options = {},
  height = 300,
  loading = false,
  error,
  horizontal = false,
  stacked = false,
  onBarClick,
  ...props
}) => {
  // Transform data for Chart.js
  const chartData: ChartData<'bar'> = {
    labels: data.labels,
    datasets: data.datasets.map((dataset, index) => ({
      label: dataset.label,
      data: dataset.data,
      backgroundColor: Array.isArray(dataset.color)
        ? dataset.color
        : dataset.color || CHART_COLORS.primary[index % CHART_COLORS.primary.length] + '80',
      borderColor: Array.isArray(dataset.color)
        ? dataset.color
        : dataset.color || CHART_COLORS.primary[index % CHART_COLORS.primary.length],
      borderWidth: 1,
      borderRadius: 4,
      borderSkipped: false
    }))
  };

  const defaultOptions: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    indexAxis: horizontal ? 'y' : 'x',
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
          title: (tooltipItems) => {
            return tooltipItems[0]?.label || '';
          },
          label: (context) => {
            const label = context.dataset.label || '';
            const value = context.parsed[horizontal ? 'x' : 'y'];
            return `${label}: ${typeof value === 'number' ? value.toLocaleString() : value}`;
          }
        }
      },
      legend: {
        display: data.datasets.length > 1,
        position: 'bottom',
        labels: {
          usePointStyle: true,
          padding: 20,
          font: {
            size: 12
          }
        }
      }
    },
    scales: {
      x: {
        display: true,
        stacked,
        grid: {
          display: horizontal,
          color: '#F3F4F6'
        },
        ticks: {
          color: '#6B7280',
          font: {
            size: 11
          },
          callback: function(value) {
            if (horizontal && typeof value === 'number') {
              return value.toLocaleString();
            }
            return value;
          }
        }
      },
      y: {
        display: true,
        stacked,
        grid: {
          display: !horizontal,
          color: '#F3F4F6'
        },
        ticks: {
          color: '#6B7280',
          font: {
            size: 11
          },
          callback: function(value) {
            if (!horizontal && typeof value === 'number') {
              return value.toLocaleString();
            }
            return value;
          }
        }
      }
    },
    elements: {
      bar: {
        borderRadius: 4
      }
    }
  };

  const mergedOptions = {
    ...defaultOptions,
    ...options,
    plugins: {
      ...defaultOptions.plugins,
      ...options.plugins
    },
    scales: {
      ...defaultOptions.scales,
      ...options.scales
    }
  };

  const handleChartClick = (event: any, elements: any[]) => {
    if (onBarClick && elements.length > 0) {
      const element = elements[0];
      const datasetIndex = element.datasetIndex;
      const dataIndex = element.index;
      const value = chartData.datasets[datasetIndex].data[dataIndex] as number;
      onBarClick(datasetIndex, dataIndex, value);
    }
  };

  return (
    <BaseChart
      type="bar"
      data={chartData}
      options={mergedOptions}
      height={height}
      loading={loading}
      error={error}
      onChartClick={handleChartClick}
      {...props}
    />
  );
};

export { BarChart };