"use client";

import React, { useState } from 'react';
import { useDashboardContext } from '../context/DashboardContext';
import type { FilterRange } from '../context/DashboardContext';
import { CustomDateInput } from '@/components/CustomDateInput';

const GlobalFilters: React.FC = () => {
  const { filterState, updateGlobalFilter } = useDashboardContext();
  const [showCustomDatePicker, setShowCustomDatePicker] = useState(false);
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');

  const filterOptions: Array<{ value: string; label: string }> = [
    { value: 'Today', label: 'Today' },
    { value: 'Yesterday', label: 'Yesterday' },
    { value: 'This week', label: 'This week' },
    { value: 'This month', label: 'This month' },
    { value: 'This year', label: 'This year' },
    { value: 'Custom', label: 'Custom' }
  ];

  const handleFilterChange = (filter: string) => {
    if (filter === 'Custom') {
      setShowCustomDatePicker(true);
    } else {
      setShowCustomDatePicker(false);
      updateGlobalFilter(filter as FilterRange);
    }
  };

  const handleCustomDateSubmit = () => {
    if (customStartDate && customEndDate) {
      // Validate date range
      const start = new Date(customStartDate);
      const end = new Date(customEndDate);

      if (start > end) {
        alert('Start date must be before end date');
        return;
      }

      updateGlobalFilter('Custom', {
        startDate: customStartDate,
        endDate: customEndDate
      });
      setShowCustomDatePicker(false);
    }
  };

  return (
    <div className="flex items-center gap-2 relative flex-wrap">
      {filterOptions.map((option) => (
        <button
          key={option.value}
          onClick={() => handleFilterChange(option.value)}
          className={`px-3 py-1 text-xs font-medium rounded-full transition-colors whitespace-nowrap ${filterState.globalFilter === option.value
              ? 'bg-[#EEF2FF] text-[#4F46E5] border border-[#E0E7FF]'
              : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}
        >
          {option.label}
        </button>
      ))}

      {/* Custom Date Picker Modal */}
      {showCustomDatePicker && (
        <div className="absolute top-10 right-0 bg-white border border-gray-200 rounded-lg p-4 z-10 w-[calc(100vw-2rem)] sm:w-auto sm:min-w-[300px]">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-900">Select Date Range</h3>
            <div className="space-y-2">
              <div>
                <label className="block text-xs text-gray-600 mb-1">Start Date</label>
                <CustomDateInput
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="w-full px-2 py-1 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-[#4F46E5]"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">End Date</label>
                <CustomDateInput
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="w-full px-2 py-1 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-[#4F46E5]"
                />
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                onClick={handleCustomDateSubmit}
                disabled={!customStartDate || !customEndDate}
                className="px-3 py-1 text-xs bg-[#4F46E5] text-white rounded hover:bg-[#4338CA] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Apply
              </button>
              <button
                onClick={() => setShowCustomDatePicker(false)}
                className="px-3 py-1 text-xs bg-gray-100 text-gray-600 rounded hover:bg-gray-200"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GlobalFilters;
