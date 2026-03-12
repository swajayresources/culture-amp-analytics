import React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import type { InputProps } from '@/types';

const inputVariants = cva(
  'flex w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm ring-offset-white file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-gray-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
  {
    variants: {
      size: {
        sm: 'h-8 px-2 text-xs',
        md: 'h-10 px-3',
        lg: 'h-12 px-4 text-base'
      },
      state: {
        default: 'border-gray-300 focus-visible:ring-blue-500',
        error: 'border-red-500 focus-visible:ring-red-500',
        success: 'border-green-500 focus-visible:ring-green-500'
      }
    },
    defaultVariants: {
      size: 'md',
      state: 'default'
    }
  }
);

export interface InputComponentProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'>,
    InputProps {
  size?: 'sm' | 'md' | 'lg';
  error?: string;
  success?: boolean;
  label?: string;
  description?: string;
  prefix?: React.ReactNode;
  suffix?: React.ReactNode;
}

const Input = React.forwardRef<HTMLInputElement, InputComponentProps>(
  (
    {
      className,
      type = 'text',
      size = 'md',
      error,
      success,
      label,
      description,
      prefix,
      suffix,
      id,
      ...props
    },
    ref
  ) => {
    const inputId = id || `input-${Math.random().toString(36).substr(2, 9)}`;
    const state = error ? 'error' : success ? 'success' : 'default';
    const hasPrefix = !!prefix;
    const hasSuffix = !!suffix;

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="mb-1 block text-sm font-medium text-gray-700"
          >
            {label}
            {props.required && <span className="ml-1 text-red-500">*</span>}
          </label>
        )}

        <div className="relative">
          {hasPrefix && (
            <div className="absolute left-0 top-0 flex h-full items-center pl-3 text-gray-500">
              {prefix}
            </div>
          )}

          <input
            type={type}
            className={cn(
              inputVariants({ size, state }),
              hasPrefix && 'pl-10',
              hasSuffix && 'pr-10',
              className
            )}
            ref={ref}
            id={inputId}
            {...props}
          />

          {hasSuffix && (
            <div className="absolute right-0 top-0 flex h-full items-center pr-3 text-gray-500">
              {suffix}
            </div>
          )}
        </div>

        {(error || description) && (
          <div className="mt-1">
            {error && (
              <p className="text-sm text-red-600">{error}</p>
            )}
            {description && !error && (
              <p className="text-sm text-gray-500">{description}</p>
            )}
          </div>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';

export { Input };