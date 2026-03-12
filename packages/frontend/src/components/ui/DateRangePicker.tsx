import React, { useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn, formatDate } from '@/lib/utils';
import { Button } from './Button';
import { Input } from './Input';

interface DateRange {
  start: Date;
  end: Date;
}

interface DateRangePickerProps {
  value?: DateRange;
  onChange?: (range: DateRange) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  minDate?: Date;
  maxDate?: Date;
  presets?: Array<{
    label: string;
    value: string;
    range: DateRange;
  }>;
}

const DateRangePicker: React.FC<DateRangePickerProps> = ({
  value,
  onChange,
  placeholder = 'Select date range',
  disabled = false,
  className,
  minDate,
  maxDate,
  presets = []
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [startDate, setStartDate] = useState<string>(
    value?.start ? formatDate(value.start, 'YYYY-MM-DD') : ''
  );
  const [endDate, setEndDate] = useState<string>(
    value?.end ? formatDate(value.end, 'YYYY-MM-DD') : ''
  );

  const handleApply = () => {
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);

      if (start <= end) {
        onChange?.({ start, end });
        setIsOpen(false);
      }
    }
  };

  const handlePresetSelect = (preset: { label: string; value: string; range: DateRange }) => {
    onChange?.(preset.range);
    setStartDate(formatDate(preset.range.start, 'YYYY-MM-DD'));
    setEndDate(formatDate(preset.range.end, 'YYYY-MM-DD'));
    setIsOpen(false);
  };

  const displayValue = value
    ? `${formatDate(value.start, 'MMM d, YYYY')} - ${formatDate(value.end, 'MMM d, YYYY')}`
    : placeholder;

  return (
    <div className={cn('relative', className)}>
      <Button
        variant="outline"
        onClick={() => setIsOpen(!isOpen)}
        disabled={disabled}
        className={cn(
          'justify-start text-left font-normal w-full',
          !value && 'text-muted-foreground'
        )}
        icon={<Calendar className="h-4 w-4" />}
      >
        {displayValue}
      </Button>

      {isOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />

          {/* Dropdown */}
          <div className="absolute top-full left-0 mt-2 p-4 bg-white border border-gray-200 rounded-lg shadow-lg z-50 w-80">
            {/* Presets */}
            {presets.length > 0 && (
              <div className="mb-4">
                <h4 className="text-sm font-medium text-gray-700 mb-2">Quick Select</h4>
                <div className="grid grid-cols-2 gap-2">
                  {presets.map((preset) => (
                    <Button
                      key={preset.value}
                      variant="outline"
                      size="sm"
                      onClick={() => handlePresetSelect(preset)}
                      className="justify-start"
                    >
                      {preset.label}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {presets.length > 0 && <div className="border-t border-gray-200 my-4" />}

            {/* Custom Date Range */}
            <div className="space-y-3">
              <h4 className="text-sm font-medium text-gray-700">Custom Range</h4>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Start Date
                  </label>
                  <Input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    min={minDate ? formatDate(minDate, 'YYYY-MM-DD') : undefined}
                    max={maxDate ? formatDate(maxDate, 'YYYY-MM-DD') : undefined}
                    className="w-full"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    End Date
                  </label>
                  <Input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    min={startDate || (minDate ? formatDate(minDate, 'YYYY-MM-DD') : undefined)}
                    max={maxDate ? formatDate(maxDate, 'YYYY-MM-DD') : undefined}
                    className="w-full"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={handleApply}
                  disabled={!startDate || !endDate || new Date(startDate) > new Date(endDate)}
                >
                  Apply
                </Button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export { DateRangePicker, type DateRange };