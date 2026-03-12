import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';

interface KPIWidgetProps {
  title: string;
  value: string | number;
  change?: number;
  trend?: 'up' | 'down' | 'stable';
  icon?: React.ReactNode;
  color?: 'blue' | 'green' | 'purple' | 'orange' | 'red' | 'teal' | 'gray';
  onClick?: () => void;
  loading?: boolean;
  subtitle?: string;
  formatter?: (value: number) => string;
}

const KPIWidget: React.FC<KPIWidgetProps> = ({
  title,
  value,
  change,
  trend = 'stable',
  icon,
  color = 'blue',
  onClick,
  loading = false,
  subtitle,
  formatter
}) => {
  const colorClasses = {
    blue: {
      bg: 'bg-blue-50',
      icon: 'text-blue-600',
      trend: 'text-blue-600'
    },
    green: {
      bg: 'bg-green-50',
      icon: 'text-green-600',
      trend: 'text-green-600'
    },
    purple: {
      bg: 'bg-purple-50',
      icon: 'text-purple-600',
      trend: 'text-purple-600'
    },
    orange: {
      bg: 'bg-orange-50',
      icon: 'text-orange-600',
      trend: 'text-orange-600'
    },
    red: {
      bg: 'bg-red-50',
      icon: 'text-red-600',
      trend: 'text-red-600'
    },
    teal: {
      bg: 'bg-teal-50',
      icon: 'text-teal-600',
      trend: 'text-teal-600'
    },
    gray: {
      bg: 'bg-gray-50',
      icon: 'text-gray-600',
      trend: 'text-gray-600'
    }
  };

  const getTrendIcon = () => {
    switch (trend) {
      case 'up':
        return <TrendingUp className="h-4 w-4 text-green-600" />;
      case 'down':
        return <TrendingDown className="h-4 w-4 text-red-600" />;
      default:
        return <Minus className="h-4 w-4 text-gray-400" />;
    }
  };

  const getTrendColor = () => {
    switch (trend) {
      case 'up':
        return 'text-green-600';
      case 'down':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  if (loading) {
    return (
      <Card className="animate-pulse">
        <CardContent className="p-6">
          <div className="flex items-center">
            <div className={`p-3 rounded-lg ${colorClasses[color].bg} mr-4`}>
              <div className="h-6 w-6 bg-gray-300 rounded"></div>
            </div>
            <div className="flex-1">
              <div className="h-4 bg-gray-300 rounded w-3/4 mb-2"></div>
              <div className="h-6 bg-gray-300 rounded w-1/2 mb-2"></div>
              <div className="h-3 bg-gray-300 rounded w-1/3"></div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card
      className={`transition-all duration-200 ${
        onClick ? 'cursor-pointer hover:shadow-lg hover:scale-105' : ''
      }`}
      onClick={onClick}
    >
      <CardContent className="p-6">
        <div className="flex items-center">
          {icon && (
            <div className={`p-3 rounded-lg ${colorClasses[color].bg} mr-4 flex-shrink-0`}>
              <div className={colorClasses[color].icon}>
                {icon}
              </div>
            </div>
          )}

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-1">
              <p className="text-sm font-medium text-gray-600 truncate">
                {title}
              </p>
              {change !== undefined && (
                <div className="flex items-center gap-1 flex-shrink-0 ml-2">
                  {getTrendIcon()}
                </div>
              )}
            </div>

            <div className="flex items-baseline justify-between">
              <div>
                <p className="text-2xl font-bold text-gray-900 mb-1">
                  {typeof value === 'number' && formatter ? formatter(value) : value}
                </p>
                {subtitle && (
                  <p className="text-xs text-gray-500">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            {change !== undefined && (
              <div className="flex items-center gap-1 mt-2">
                <span className={`text-sm font-medium ${getTrendColor()}`}>
                  {trend === 'up' ? '+' : trend === 'down' ? '-' : '±'}
                  {Math.abs(change)}%
                </span>
                <span className="text-xs text-gray-500">
                  vs. previous period
                </span>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export { KPIWidget };