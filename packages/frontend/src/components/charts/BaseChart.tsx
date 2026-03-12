import React, { useRef, useEffect } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  Filler,
  ChartOptions,
  ChartData
} from 'chart.js';
import { Chart } from 'react-chartjs-2';
import { cn } from '@/lib/utils';
import { CHART_CONFIG } from '@/lib/constants';
import type { BaseComponentProps } from '@/types';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  Filler
);

interface BaseChartProps extends BaseComponentProps {
  type: 'line' | 'bar' | 'doughnut' | 'pie' | 'area';
  data: ChartData<any>;
  options?: ChartOptions<any>;
  height?: number;
  loading?: boolean;
  error?: string;
  onChartClick?: (event: any, elements: any[]) => void;
}

const BaseChart: React.FC<BaseChartProps> = ({
  type,
  data,
  options = {},
  height = 300,
  loading = false,
  error,
  onChartClick,
  className,
  ...props
}) => {
  const chartRef = useRef<ChartJS>(null);

  // Default options merged with custom options
  const chartOptions: ChartOptions<any> = {
    ...CHART_CONFIG,
    ...options,
    onClick: onChartClick ? (event, elements) => {
      onChartClick(event, elements);
    } : undefined,
    plugins: {
      ...CHART_CONFIG.plugins,
      ...options.plugins
    },
    scales: {
      ...CHART_CONFIG.scales,
      ...options.scales
    }
  };

  // Handle responsive behavior
  useEffect(() => {
    const handleResize = () => {
      if (chartRef.current) {
        chartRef.current.resize();
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  if (loading) {
    return (
      <div
        className={cn('flex items-center justify-center bg-gray-50 rounded-lg', className)}
        style={{ height }}
        {...props}
      >
        <div className="flex flex-col items-center gap-2">
          <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm text-gray-500">Loading chart...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className={cn('flex items-center justify-center bg-red-50 rounded-lg border border-red-200', className)}
        style={{ height }}
        {...props}
      >
        <div className="text-center">
          <div className="text-red-600 mb-2">
            <svg className="w-8 h-8 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <p className="text-sm text-red-700 font-medium">Failed to load chart</p>
          <p className="text-xs text-red-600 mt-1">{error}</p>
        </div>
      </div>
    );
  }

  if (!data.datasets || data.datasets.length === 0) {
    return (
      <div
        className={cn('flex items-center justify-center bg-gray-50 rounded-lg', className)}
        style={{ height }}
        {...props}
      >
        <div className="text-center">
          <div className="text-gray-400 mb-2">
            <svg className="w-8 h-8 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </div>
          <p className="text-sm text-gray-500">No data available</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('relative', className)} {...props}>
      <Chart
        ref={chartRef}
        type={type}
        data={data}
        options={chartOptions}
        height={height}
      />
    </div>
  );
};

export { BaseChart };