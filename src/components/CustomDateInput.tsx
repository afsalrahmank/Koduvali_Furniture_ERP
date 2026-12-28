'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';

type CustomDateInputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'>;

const parseDateValue = (value?: string): Date | null => {
  if (!value) return null;
  if (value.includes('-')) {
    const [year, month, day] = value.split('-').map(Number);
    if (!year || !month || !day) return null;
    return new Date(year, month - 1, day);
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const toDateValue = (valueDate: Date): string => {
  const year = valueDate.getFullYear();
  const month = String(valueDate.getMonth() + 1).padStart(2, '0');
  const day = String(valueDate.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const toDisplayDate = (valueDate: Date): string => {
  return valueDate.toLocaleDateString('en-CA');
};

export const CustomDateInput: React.FC<CustomDateInputProps> = ({
  value,
  onChange,
  className,
  disabled,
  min,
  max,
  required,
  id,
  name,
  'aria-label': ariaLabel,
  ...rest
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState<Date>(new Date());
  const wrapperRef = useRef<HTMLDivElement>(null);

  const valueAsString = value == null ? '' : String(value);
  const parsedSelectedDate = useMemo(() => parseDateValue(valueAsString), [valueAsString]);

  useEffect(() => {
    if (parsedSelectedDate) {
      setViewMonth(new Date(parsedSelectedDate.getFullYear(), parsedSelectedDate.getMonth(), 1));
    }
  }, [parsedSelectedDate]);

  useEffect(() => {
    const onDocMouseDown = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocMouseDown);
    return () => document.removeEventListener('mousedown', onDocMouseDown);
  }, []);

  const currentYear = viewMonth.getFullYear();
  const currentMonth = viewMonth.getMonth();
  const firstDay = new Date(currentYear, currentMonth, 1);
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const startOffset = firstDay.getDay();

  const minDate = min ? parseDateValue(String(min)) : null;
  const maxDate = max ? parseDateValue(String(max)) : null;

  const dayCells: Array<number | null> = [
    ...Array.from({ length: startOffset }).map(() => null),
    ...Array.from({ length: daysInMonth }).map((_, index) => index + 1),
  ];
  while (dayCells.length % 7 !== 0) dayCells.push(null);

  const weekdayLabels = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

  const emitChange = (nextValue: string) => {
    if (!onChange) return;
    const syntheticEvent = {
      target: { value: nextValue, name },
      currentTarget: { value: nextValue, name },
    } as unknown as React.ChangeEvent<HTMLInputElement>;
    onChange(syntheticEvent);
  };

  const isDateDisabled = (day: number): boolean => {
    const check = new Date(currentYear, currentMonth, day);
    if (minDate && check < new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate())) {
      return true;
    }
    if (maxDate && check > new Date(maxDate.getFullYear(), maxDate.getMonth(), maxDate.getDate())) {
      return true;
    }
    return false;
  };

  const handleSelectDate = (day: number) => {
    if (isDateDisabled(day)) return;
    const picked = new Date(currentYear, currentMonth, day);
    const nextValue = toDateValue(picked);
    emitChange(nextValue);
    setIsOpen(false);
  };

  const handleClearDate = () => {
    emitChange('');
    setIsOpen(false);
  };

  const displayValue = parsedSelectedDate ? toDisplayDate(parsedSelectedDate) : '';

  return (
    <div ref={wrapperRef} className="relative" data-date-picker="true">
      <button
        type="button"
        id={id}
        aria-label={ariaLabel || name || 'Select date'}
        disabled={disabled}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        className={className || ''}
      >
        {displayValue || 'Select date'}
      </button>

      <input type="hidden" name={name} value={valueAsString} required={required} />

      {isOpen && !disabled && (
        <div className="absolute left-0 top-[calc(100%+6px)] z-50 w-[280px] rounded-[12px] border border-[#E5E7EB] bg-white p-3 shadow-xl">
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              className="h-7 w-7 rounded-full hover:bg-[rgba(217,217,217,0.25)]"
              onClick={() => setViewMonth(new Date(currentYear, currentMonth - 1, 1))}
            >
              ‹
            </button>
            <div className="text-sm font-semibold text-[#0F172A]">
              {viewMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </div>
            <button
              type="button"
              className="h-7 w-7 rounded-full hover:bg-[rgba(217,217,217,0.25)]"
              onClick={() => setViewMonth(new Date(currentYear, currentMonth + 1, 1))}
            >
              ›
            </button>
          </div>

          {valueAsString && (
            <button
              type="button"
              onClick={handleClearDate}
              className="mb-2 text-xs font-semibold text-[#4F46E5] hover:text-[#4338CA]"
            >
              Clear date
            </button>
          )}

          <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-[#7A7A7A]">
            {weekdayLabels.map((weekday) => (
              <div key={weekday}>{weekday}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {dayCells.map((day, index) => {
              const isSelected =
                day &&
                parsedSelectedDate &&
                parsedSelectedDate.getFullYear() === currentYear &&
                parsedSelectedDate.getMonth() === currentMonth &&
                parsedSelectedDate.getDate() === day;
              const isDisabledDay = day ? isDateDisabled(day) : true;

              return (
                <button
                  key={`day-${index}`}
                  type="button"
                  disabled={!day || isDisabledDay}
                  onClick={() => day && handleSelectDate(day)}
                  className={`h-8 rounded-[9px] text-sm font-medium transition-colors ${
                    !day
                      ? 'cursor-default text-transparent'
                      : isSelected
                        ? 'bg-[#4F46E5] text-white'
                        : isDisabledDay
                          ? 'cursor-not-allowed text-[#C7C7C7]'
                          : 'text-[#1E293B] hover:bg-[rgba(79,70,229,0.12)]'
                  }`}
                >
                  {day || '•'}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <span className="hidden">{rest.placeholder}</span>
    </div>
  );
};
