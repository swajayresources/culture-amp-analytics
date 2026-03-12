import React, { useState, useRef, useEffect } from 'react';
import { Check, ChevronDown, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { SelectOption, BaseComponentProps } from '@/types';

export interface SelectProps extends BaseComponentProps {
  options: SelectOption[];
  value?: string | number | (string | number)[];
  defaultValue?: string | number | (string | number)[];
  placeholder?: string;
  multiple?: boolean;
  searchable?: boolean;
  disabled?: boolean;
  error?: string;
  label?: string;
  description?: string;
  clearable?: boolean;
  size?: 'sm' | 'md' | 'lg';
  maxDisplayed?: number;
  onChange?: (value: string | number | (string | number)[]) => void;
  onSearch?: (query: string) => void;
  loading?: boolean;
  emptyMessage?: string;
}

const Select = React.forwardRef<HTMLDivElement, SelectProps>(
  (
    {
      options,
      value,
      defaultValue,
      placeholder = 'Select an option...',
      multiple = false,
      searchable = false,
      disabled = false,
      error,
      label,
      description,
      clearable = false,
      size = 'md',
      maxDisplayed = 3,
      onChange,
      onSearch,
      loading = false,
      emptyMessage = 'No options found',
      className,
      id,
      ...props
    },
    ref
  ) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [internalValue, setInternalValue] = useState<string | number | (string | number)[]>(
      value ?? defaultValue ?? (multiple ? [] : '')
    );

    const selectRef = useRef<HTMLDivElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);
    const selectId = id || `select-${Math.random().toString(36).substr(2, 9)}`;

    // Sync internal value with prop value
    useEffect(() => {
      if (value !== undefined) {
        setInternalValue(value);
      }
    }, [value]);

    // Close dropdown when clicking outside
    useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
        if (selectRef.current && !selectRef.current.contains(event.target as Node)) {
          setIsOpen(false);
          setSearchQuery('');
        }
      };

      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Focus search input when dropdown opens
    useEffect(() => {
      if (isOpen && searchable && searchInputRef.current) {
        searchInputRef.current.focus();
      }
    }, [isOpen, searchable]);

    const filteredOptions = searchQuery
      ? options.filter(option =>
          option.label.toLowerCase().includes(searchQuery.toLowerCase())
        )
      : options;

    const selectedOptions = multiple
      ? options.filter(option => (internalValue as (string | number)[]).includes(option.value))
      : options.find(option => option.value === internalValue);

    const handleOptionSelect = (option: SelectOption) => {
      if (option.disabled) return;

      let newValue: string | number | (string | number)[];

      if (multiple) {
        const currentValues = internalValue as (string | number)[];
        const isSelected = currentValues.includes(option.value);

        newValue = isSelected
          ? currentValues.filter(v => v !== option.value)
          : [...currentValues, option.value];
      } else {
        newValue = option.value;
        setIsOpen(false);
        setSearchQuery('');
      }

      setInternalValue(newValue);
      onChange?.(newValue);
    };

    const handleClear = (e: React.MouseEvent) => {
      e.stopPropagation();
      const newValue = multiple ? [] : '';
      setInternalValue(newValue);
      onChange?.(newValue);
    };

    const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const query = e.target.value;
      setSearchQuery(query);
      onSearch?.(query);
    };

    const getDisplayValue = () => {
      if (multiple && Array.isArray(selectedOptions)) {
        if (selectedOptions.length === 0) return placeholder;
        if (selectedOptions.length <= maxDisplayed) {
          return selectedOptions.map(opt => opt.label).join(', ');
        }
        return `${selectedOptions.slice(0, maxDisplayed).map(opt => opt.label).join(', ')} +${selectedOptions.length - maxDisplayed}`;
      }

      return selectedOptions ? (selectedOptions as SelectOption).label : placeholder;
    };

    const sizeClasses = {
      sm: 'h-8 px-2 text-xs',
      md: 'h-10 px-3 text-sm',
      lg: 'h-12 px-4 text-base'
    };

    const hasValue = multiple
      ? Array.isArray(internalValue) && internalValue.length > 0
      : internalValue !== '' && internalValue !== undefined;

    return (
      <div className="w-full" {...props}>
        {label && (
          <label
            htmlFor={selectId}
            className="mb-1 block text-sm font-medium text-gray-700"
          >
            {label}
          </label>
        )}

        <div ref={selectRef} className="relative">
          <div
            ref={ref}
            id={selectId}
            className={cn(
              'flex w-full cursor-pointer items-center justify-between rounded-md border bg-white ring-offset-white focus-within:ring-2 focus-within:ring-blue-500 focus-within:ring-offset-2',
              sizeClasses[size],
              error ? 'border-red-500' : 'border-gray-300',
              disabled && 'cursor-not-allowed bg-gray-50 opacity-50',
              className
            )}
            onClick={() => !disabled && setIsOpen(!isOpen)}
          >
            <div className="flex-1 truncate">
              {hasValue ? (
                <span className="text-gray-900">{getDisplayValue()}</span>
              ) : (
                <span className="text-gray-500">{placeholder}</span>
              )}
            </div>

            <div className="flex items-center gap-1">
              {clearable && hasValue && !disabled && (
                <button
                  type="button"
                  className="flex h-4 w-4 items-center justify-center rounded hover:bg-gray-100"
                  onClick={handleClear}
                >
                  <X className="h-3 w-3" />
                </button>
              )}
              <ChevronDown
                className={cn(
                  'h-4 w-4 text-gray-400 transition-transform',
                  isOpen && 'rotate-180'
                )}
              />
            </div>
          </div>

          {isOpen && (
            <div className="absolute top-full z-50 mt-1 w-full rounded-md border border-gray-200 bg-white shadow-lg">
              {searchable && (
                <div className="border-b border-gray-200 p-2">
                  <input
                    ref={searchInputRef}
                    type="text"
                    className="w-full rounded border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="Search options..."
                    value={searchQuery}
                    onChange={handleSearchChange}
                  />
                </div>
              )}

              <div className="max-h-60 overflow-y-auto">
                {loading ? (
                  <div className="flex items-center justify-center p-4">
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-blue-600 border-t-transparent"></div>
                  </div>
                ) : filteredOptions.length === 0 ? (
                  <div className="p-4 text-center text-sm text-gray-500">
                    {emptyMessage}
                  </div>
                ) : (
                  filteredOptions.map((option) => {
                    const isSelected = multiple
                      ? (internalValue as (string | number)[]).includes(option.value)
                      : internalValue === option.value;

                    return (
                      <div
                        key={option.value}
                        className={cn(
                          'flex cursor-pointer items-center px-3 py-2 text-sm transition-colors',
                          option.disabled
                            ? 'cursor-not-allowed text-gray-400'
                            : 'hover:bg-gray-100',
                          isSelected && 'bg-blue-50 text-blue-700'
                        )}
                        onClick={() => handleOptionSelect(option)}
                      >
                        {multiple && (
                          <div
                            className={cn(
                              'mr-2 flex h-4 w-4 items-center justify-center rounded border',
                              isSelected
                                ? 'border-blue-600 bg-blue-600 text-white'
                                : 'border-gray-300'
                            )}
                          >
                            {isSelected && <Check className="h-3 w-3" />}
                          </div>
                        )}
                        <span className="flex-1">{option.label}</span>
                        {!multiple && isSelected && (
                          <Check className="h-4 w-4 text-blue-600" />
                        )}
                      </div>
                    );
                  })
                )}
              </div>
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

Select.displayName = 'Select';

export { Select };