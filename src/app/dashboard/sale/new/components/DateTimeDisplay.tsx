'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar } from 'lucide-react';

interface DateTimeDisplayProps {
  date?: string; // Optional: ISO date string or formatted date from invoice
  time?: string; // Optional: ISO time string or formatted time from invoice
  onDateChange?: (date: string) => void;
  onTimeChange?: (time: string) => void;
  liveTimeUntilEdited?: boolean;
  disabled?: boolean;
}

export const DateTimeDisplay: React.FC<DateTimeDisplayProps> = ({
  date,
  time,
  onDateChange,
  onTimeChange,
  liveTimeUntilEdited = false,
  disabled = false,
}) => {
  const [selectedDateValue, setSelectedDateValue] = useState('');
  const [selectedTimeValue, setSelectedTimeValue] = useState('');
  const [currentTime, setCurrentTime] = useState('');
  const [isTimeManuallyEdited, setIsTimeManuallyEdited] = useState(false);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState<Date>(new Date());
  const pickerRef = useRef<HTMLDivElement>(null);
  const timeInputRef = useRef<HTMLInputElement>(null);

  const parseDateValue = (value?: string): Date | null => {
    if (!value) return null;
    const cleanValue = value.includes('T') ? value.split('T')[0] : value;
    if (cleanValue.includes('-')) {
      const [year, month, day] = cleanValue.split('-').map(Number);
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

  const formatDisplayDate = (valueDate: Date): string => {
    return valueDate.toLocaleDateString('en-US', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  };

  const toTimeValue = (valueDate: Date): string => {
    const hours = String(valueDate.getHours()).padStart(2, '0');
    const minutes = String(valueDate.getMinutes()).padStart(2, '0');
    const seconds = String(valueDate.getSeconds()).padStart(2, '0');
    return `${hours}:${minutes}:${seconds}`;
  };

  const parseTimeValue = (value?: string): string => {
    if (!value) return '';

    const parsedDate = new Date(value);
    if (!Number.isNaN(parsedDate.getTime())) {
      return toTimeValue(parsedDate);
    }

    const match = value.trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?$/i);
    if (!match) return '';

    let hours = parseInt(match[1], 10);
    const minutes = parseInt(match[2], 10);
    const seconds = parseInt(match[3] || '0', 10);
    const meridian = match[4]?.toUpperCase();

    if (meridian === 'PM' && hours < 12) hours += 12;
    if (meridian === 'AM' && hours === 12) hours = 0;

    if (hours > 23 || minutes > 59 || seconds > 59) return '';

    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  };

  const formatDisplayTime = (timeValue: string): string => {
    if (!timeValue) return '';
    const [hourStr, minuteStr, secondStr = '00'] = timeValue.split(':');
    const hours = Number(hourStr);
    const minutes = Number(minuteStr);
    const seconds = Number(secondStr);
    if ([hours, minutes, seconds].some((value) => Number.isNaN(value))) return '';

    const timeDate = new Date();
    timeDate.setHours(hours, minutes, seconds, 0);
    return timeDate.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });
  };

  const getNowTimeValue = (): string => {
    const now = new Date();
    return toTimeValue(now);
  };

  const selectedDateObject = useMemo(() => parseDateValue(selectedDateValue), [selectedDateValue]);

  useEffect(() => {
    if (date === '') {
      setSelectedDateValue('');
      return;
    }

    const parsed = parseDateValue(date) || new Date();
    setSelectedDateValue(toDateValue(parsed));
    setViewMonth(new Date(parsed.getFullYear(), parsed.getMonth(), 1));
  }, [date]);

  useEffect(() => {
    if (liveTimeUntilEdited && !isTimeManuallyEdited) {
      const tick = () => {
        const nowTimeValue = getNowTimeValue();
        setSelectedTimeValue(nowTimeValue);
        setCurrentTime(formatDisplayTime(nowTimeValue));
      };

      tick();
      const intervalId = setInterval(tick, 1000);
      return () => clearInterval(intervalId);
    }

    const parsedTime = parseTimeValue(time);
    if (parsedTime) {
      setSelectedTimeValue(parsedTime);
      setCurrentTime(formatDisplayTime(parsedTime));
      return;
    }

    setSelectedTimeValue('');
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        })
      );
    };

    updateTime();
    const intervalId = setInterval(updateTime, 1000);
    return () => clearInterval(intervalId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [time, liveTimeUntilEdited, isTimeManuallyEdited]);

  const handleTimeInputChange = (nextTimeValue: string) => {
    setIsTimeManuallyEdited(true);
    setSelectedTimeValue(nextTimeValue);
    setCurrentTime(formatDisplayTime(nextTimeValue));
    onTimeChange?.(nextTimeValue);
  };

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
        setIsPickerOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const currentYear = viewMonth.getFullYear();
  const currentMonth = viewMonth.getMonth();
  const firstDay = new Date(currentYear, currentMonth, 1);
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const startOffset = firstDay.getDay();
  const dayCells: Array<number | null> = [
    ...Array.from({ length: startOffset }).map(() => null),
    ...Array.from({ length: daysInMonth }).map((_, index) => index + 1),
  ];

  while (dayCells.length % 7 !== 0) {
    dayCells.push(null);
  }

  const weekdayLabels = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

  const openPicker = () => {
    if (disabled || !onDateChange) return;
    setIsPickerOpen((prev) => !prev);
  };

  const selectDate = (dayNumber: number) => {
    const picked = new Date(currentYear, currentMonth, dayNumber);
    const nextValue = toDateValue(picked);
    setSelectedDateValue(nextValue);
    onDateChange?.(nextValue);
    setIsPickerOpen(false);
  };

  const clearDate = () => {
    setSelectedDateValue('');
    onDateChange?.('');
    setIsPickerOpen(false);
  };

  const isSelectedDay = (dayNumber: number) => {
    const selected = parseDateValue(selectedDateValue);
    if (!selected) return false;
    return (
      selected.getFullYear() === currentYear &&
      selected.getMonth() === currentMonth &&
      selected.getDate() === dayNumber
    );
  };

  return (
    <div className="flex justify-end items-center w-[350px]" ref={pickerRef}>
      <div className="relative">
        <div className={`bg-[rgba(217,217,217,0.16)] rounded-[14px] w-[350px] h-12 px-6 flex items-center justify-between ${!disabled && onDateChange ? 'cursor-pointer' : ''}`}>
          <button
            type="button"
            className="h-full flex items-center gap-2 whitespace-nowrap text-[#64748B] font-semibold text-base leading-[21px] bg-transparent border-none outline-none"
            onClick={openPicker}
            disabled={disabled || !onDateChange}
          >
            {!disabled && onDateChange && <Calendar className="w-4 h-4 flex-shrink-0 text-[#4F46E5]" />}
            {selectedDateObject ? formatDisplayDate(selectedDateObject) : 'Select date'}
          </button>
          <div className="border-l border-[rgba(148,163,184,0.5)] w-0 h-10 mx-4" />
          <div className="flex-1 h-full flex items-center justify-end">
            {onTimeChange && !disabled ? (
              <input
                ref={timeInputRef}
                type="time"
                step={1}
                value={selectedTimeValue}
                onChange={(event) => handleTimeInputChange(event.target.value)}
                onClick={() => {
                  const input = timeInputRef.current as HTMLInputElement & {
                    showPicker?: () => void;
                  };
                  input?.showPicker?.();
                }}
                className="w-full h-full bg-transparent text-[#64748B] text-right font-semibold text-base leading-[21px] outline-none cursor-pointer appearance-none [-moz-appearance:textfield] [&::-webkit-calendar-picker-indicator]:opacity-0"
              />
            ) : (
              <span className="text-[#64748B] font-semibold text-base leading-[21px]">
                {currentTime}
              </span>
            )}
          </div>
        </div>

        {isPickerOpen && !disabled && onDateChange && (
          <div className="absolute right-0 top-[54px] z-50 w-[350px] rounded-[14px] border border-[#E5E7EB] bg-white p-3 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <button
                type="button"
                className="h-8 w-8 rounded-full text-[#1E293B] hover:bg-[rgba(217,217,217,0.25)]"
                onClick={() => setViewMonth(new Date(currentYear, currentMonth - 1, 1))}
              >
                ‹
              </button>
              <div className="text-sm font-semibold text-[#0F172A]">
                {viewMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </div>
              <button
                type="button"
                className="h-8 w-8 rounded-full text-[#1E293B] hover:bg-[rgba(217,217,217,0.25)]"
                onClick={() => setViewMonth(new Date(currentYear, currentMonth + 1, 1))}
              >
                ›
              </button>
            </div>

            {selectedDateValue && (
              <button
                type="button"
                onClick={clearDate}
                className="mb-2 text-xs font-semibold text-[#4F46E5] hover:text-[#4338CA]"
              >
                Clear date
              </button>
            )}

            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-[#7A7A7A] mb-1">
              {weekdayLabels.map((label) => (
                <div key={label}>{label}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {dayCells.map((dayNumber, index) => (
                <button
                  key={`day-cell-${index}`}
                  type="button"
                  disabled={!dayNumber}
                  onClick={() => dayNumber && selectDate(dayNumber)}
                  className={`h-9 rounded-[10px] text-sm font-medium transition-colors ${dayNumber
                      ? isSelectedDay(dayNumber)
                        ? 'bg-[#4F46E5] text-white'
                        : 'text-[#1E293B] hover:bg-[rgba(79,70,229,0.12)]'
                      : 'cursor-default text-transparent'
                    }`}
                >
                  {dayNumber || '•'}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};


