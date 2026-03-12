import React from 'react';
import { BaseChart } from './BaseChart';
import { CHART_COLORS } from '@/lib/constants';
import type { ChartData, ChartOptions } from 'chart.js';
import type { BaseComponentProps } from '@/types';

interface LineChartProps extends BaseComponentProps {
  data: {
    labels: string[];
    datasets: Array<{
      label: string;
      data: number[];
      color?: string;
      fill?: boolean;
      tension?: number;
    }>;
  };
  options?: ChartOptions<'line'>;
  height?: number;
  loading?: boolean;
  error?: string;
  showPoints?: boolean;
  smooth?: boolean;
  onDataPointClick?: (datasetIndex: number, dataIndex: number, value: number) => void;
}

const LineChart: React.FC<LineChartProps> = ({
  data,
  options = {},
  height = 300,
  loading = false,
  error,
  showPoints = true,
  smooth = true,
  onDataPointClick,
  ...props
}) => {
  // Transform data for Chart.js
  const chartData: ChartData<'line'> = {
    labels: data.labels,
    datasets: data.datasets.map((dataset, index) => ({
      label: dataset.label,
      data: dataset.data,
      borderColor: dataset.color || CHART_COLORS.primary[index % CHART_COLORS.primary.length],
      backgroundColor: dataset.fill
        ? `${dataset.color || CHART_COLORS.primary[index % CHART_COLORS.primary.length]}20`
        : 'transparent',
      pointBackgroundColor: dataset.color || CHART_COLORS.primary[index % CHART_COLORS.primary.length],
      pointBorderColor: '#ffffff',
      pointBorderWidth: 2,
      pointRadius: showPoints ? 4 : 0,
      pointHoverRadius: showPoints ? 6 : 0,
      borderWidth: 2,
      fill: dataset.fill || false,
      tension: smooth ? (dataset.tension || 0.4) : 0
    }))
  };

  const defaultOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'index',
      intersect: false,
    },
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
            const value = context.parsed.y;
            return `${label}: ${typeof value === 'number' ? value.toLocaleString() : value}`;
          }
        }
      },
      legend: {
        display: true,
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
        grid: {
          display: false
        },
        ticks: {
          color: '#6B7280',
          font: {
            size: 11
          }
        }
      },
      y: {
        display: true,
        grid: {
          color: '#F3F4F6'
        },
        ticks: {
          color: '#6B7280',
          font: {
            size: 11
          },
          callback: function(value) {
            return typeof value === 'number' ? value.toLocaleString() : value;
          }
        }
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
    if (onDataPointClick && elements.length > 0) {
      const element = elements[0];
      const datasetIndex = element.datasetIndex;
      const dataIndex = element.index;
      const value = chartData.datasets[datasetIndex].data[dataIndex] as number;
      onDataPointClick(datasetIndex, dataIndex, value);
    }
  };

  return (
    <BaseChart
      type="line"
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

export { LineChart };