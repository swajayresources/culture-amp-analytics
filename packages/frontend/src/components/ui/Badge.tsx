import React from 'react';
import { cn } from '@/lib/utils';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'secondary' | 'destructive' | 'outline' | 'success' | 'warning';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
}

const Badge: React.FC<BadgeProps> = ({
  children,
  className,
  variant = 'default',
  size = 'md',
  ...props
}) => {
  return (
    <span
      className={cn(
        // Base styles
        'inline-flex items-center font-medium rounded-full border transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',

        // Size variants
        {
          'px-2 py-1 text-xs': size === 'sm',
          'px-2.5 py-0.5 text-xs': size === 'md',
          'px-3 py-1 text-sm': size === 'lg'
        },

        // Color variants
        {
          'border-transparent bg-primary text-primary-foreground hover:bg-primary/80':
            variant === 'default',
          'border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80':
            variant === 'secondary',
          'border-transparent bg-destructive text-destructive-foreground hover:bg-destructive/80':
            variant === 'destructive',
          'text-foreground border-border bg-background hover:bg-accent hover:text-accent-foreground':
            variant === 'outline',
          'border-transparent bg-green-100 text-green-800 hover:bg-green-200':
            variant === 'success',
          'border-transparent bg-yellow-100 text-yellow-800 hover:bg-yellow-200':
            variant === 'warning'
        },

        className
      )}
      {...props}
    >
      {children}
    </span>
  );
};

export { Badge };