import React from 'react';
import { TrendingUp, TrendingDown, Minus, LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card } from './Card';
import type { KPICard as KPICardType } from '@/types';

interface KPICardProps extends Omit<KPICardType, 'icon'> {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  icon?: LucideIcon | React.ReactNode;
  loading?: boolean;
}

const KPICard: React.FC<KPICardProps> = ({
  title,
  value,
  change,
  icon: Icon,
  color = 'blue',
  description,
  className,
  size = 'md',
  loading = false
}) => {
  const colorClasses = {
    blue: {
      bg: 'bg-blue-50',
      icon: 'text-blue-600',
      accent: 'text-blue-600'
    },
    green: {
      bg: 'bg-green-50',
      icon: 'text-green-600',
      accent: 'text-green-600'
    },
    red: {
      bg: 'bg-red-50',
      icon: 'text-red-600',
      accent: 'text-red-600'
    },
    yellow: {
      bg: 'bg-yellow-50',
      icon: 'text-yellow-600',
      accent: 'text-yellow-600'
    },
    purple: {
      bg: 'bg-purple-50',
      icon: 'text-purple-600',
      accent: 'text-purple-600'
    },
    gray: {
      bg: 'bg-gray-50',
      icon: 'text-gray-600',
      accent: 'text-gray-600'
    }
  };

  const sizeClasses = {
    sm: {
      padding: 'p-4',
      title: 'text-xs',
      value: 'text-lg',
      icon: 'h-4 w-4',
      iconContainer: 'h-8 w-8'
    },
    md: {
      padding: 'p-6',
      title: 'text-sm',
      value: 'text-2xl',
      icon: 'h-5 w-5',
      iconContainer: 'h-10 w-10'
    },
    lg: {
      padding: 'p-8',
      title: 'text-base',
      value: 'text-3xl',
      icon: 'h-6 w-6',
      iconContainer: 'h-12 w-12'
    }
  };

  const getTrendIcon = () => {
    if (!change) return null;

    switch (change.trend) {
      case 'up':
        return <TrendingUp className="h-3 w-3" />;
      case 'down':
        return <TrendingDown className="h-3 w-3" />;
      default:
        return <Minus className="h-3 w-3" />;
    }
  };

  const getTrendColor = () => {
    if (!change) return '';

    switch (change.trend) {
      case 'up':
        return 'text-green-600';
      case 'down':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  const formatValue = (val: string | number): string => {
    if (typeof val === 'number') {
      if (val >= 1000000) {
        return (val / 1000000).toFixed(1) + 'M';
      }
      if (val >= 1000) {
        return (val / 1000).toFixed(1) + 'K';
      }
      return val.toLocaleString();
    }
    return String(val);
  };

  if (loading) {
    return (
      <Card className={cn(sizeClasses[size].padding, className)}>
        <div className="animate-pulse">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="h-4 bg-gray-200 rounded w-24 mb-2"></div>
              <div className="h-8 bg-gray-200 rounded w-16 mb-2"></div>
              <div className="h-3 bg-gray-200 rounded w-20"></div>
            </div>
            <div className={cn(
              'rounded-full bg-gray-200',
              sizeClasses[size].iconContainer
            )}></div>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className={cn(sizeClasses[size].padding, className)} hover>
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className={cn(
            'font-medium text-gray-600 truncate',
            sizeClasses[size].title
          )}>
            {title}
          </p>

          <p className={cn(
            'font-bold text-gray-900 mt-1',
            sizeClasses[size].value
          )}>
            {formatValue(value)}
          </p>

          {change && (
            <div className="flex items-center gap-1 mt-2">
              <span className={cn(
                'flex items-center gap-1 text-xs font-medium',
                getTrendColor()
              )}>
                {getTrendIcon()}
                {Math.abs(change.value)}%
              </span>
              <span className="text-xs text-gray-500">
                vs {change.period}
              </span>
            </div>
          )}

          {description && !change && (
            <p className="text-xs text-gray-500 mt-2 truncate">
              {description}
            </p>
          )}
        </div>

        {Icon && (
          <div className={cn(
            'flex items-center justify-center rounded-full flex-shrink-0',
            colorClasses[color].bg,
            sizeClasses[size].iconContainer
          )}>
            {typeof Icon === 'function' ? (
              <Icon className={cn(
                colorClasses[color].icon,
                sizeClasses[size].icon
              )} />
            ) : (
              <div className={cn(
                colorClasses[color].icon,
                sizeClasses[size].icon
              )}>
                {Icon}
              </div>
            )}
          </div>
        )}
      </div>

      {description && change && (
        <p className="text-xs text-gray-500 mt-3 truncate">
          {description}
        </p>
      )}
    </Card>
  );
};

export { KPICard };