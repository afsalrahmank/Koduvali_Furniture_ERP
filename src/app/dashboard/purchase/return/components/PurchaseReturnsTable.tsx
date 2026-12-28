'use client';

import React, { useState, useMemo } from 'react';
import { Settings2, Eye, Trash2, Printer, Loader2, SquareArrowOutUpRight } from 'lucide-react';
import { PurchaseReturnRecord } from '../types/purchaseReturnTypes';
import { PurchaseReturnFilters } from './PurchaseReturnFilters';
import type { PurchaseReturnFilters as PurchaseReturnFiltersType } from './PurchaseReturnFilters';

interface PurchaseReturnsTableProps {
  returns: PurchaseReturnRecord[];
  onEdit: (id: string) => void;
  onDelete: (record: PurchaseReturnRecord) => void;
  onPrint: (id: string) => void;
  printingId?: string | null;
  onExportClick: () => void;
}


export default function PurchaseReturnsTable({
  returns,
  onEdit,
  onDelete,
  onPrint,
  printingId,
  onExportClick,
}: PurchaseReturnsTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [activeFilters, setActiveFilters] = useState<PurchaseReturnFiltersType>({});
  const [tempFilters, setTempFilters] = useState<PurchaseReturnFiltersType>({});

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  const filteredReturns = useMemo(() => {
    return returns.filter((record) => {
      // 1. Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesSearch =
          (record.returnNumber && record.returnNumber.toLowerCase().includes(query)) ||
          (record.invoiceNumber && record.invoiceNumber.toLowerCase().includes(query)) ||
          (record.vendorName && record.vendorName.toLowerCase().includes(query)) ||
          (record.vendorPhone && record.vendorPhone.includes(query));

        if (!matchesSearch) return false;
      }

      // 2. Status filter
      if (activeFilters.status) {
        if (record.type !== activeFilters.status) return false;
      }

      // 3. Date range filter
      if (activeFilters.startDate || activeFilters.endDate) {
        const recordDate = new Date(record.date);

        if (activeFilters.startDate) {
          const start = new Date(activeFilters.startDate);
          start.setHours(0, 0, 0, 0);
          if (recordDate < start) return false;
        }

        if (activeFilters.endDate) {
          const end = new Date(activeFilters.endDate);
          end.setHours(23, 59, 59, 999);
          if (recordDate > end) return false;
        }
      }

      return true;
    });
  }, [returns, searchQuery, activeFilters]);

  const handleFilterChange = (key: keyof PurchaseReturnFiltersType, value: string) => {
    setTempFilters((prev: PurchaseReturnFiltersType) => ({
      ...prev,
      [key]: value || undefined,
    }));
  };

  const handleApplyFilters = () => {
    setActiveFilters({ ...tempFilters });
  };

  const handleClearFilters = () => {
    setTempFilters({});
    setActiveFilters({});
  };

  return (
    <div className="flex flex-col gap-[26px]">
      {/* Search and Filter Bar - Frame 113: width 1026px, height 37px */}
      <div className="flex flex-row items-center gap-4 px-[30px]">
        {/* Search Input - Extends till filter icon */}
        <div className="relative flex-1" style={{ height: '37px' }}>
          <input
            type="text"
            placeholder="Search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-[37px] pl-[42px] pr-5 bg-[rgba(148,163,184,0.1)] rounded-xl text-sm leading-5 text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20"
          />
          {/* Search Icon - positioned at left 20px, top 13px */}
          <div className="absolute left-[20px] top-[13px] pointer-events-none">
            <svg width="11" height="11" viewBox="0 0 11 11" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="5" cy="5" r="4" stroke="#64748B" strokeWidth="1.4" fill="none" />
              <line x1="7.5" y1="7.5" x2="10" y2="10" stroke="#2B3674" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        {/* Filter Button - Frame 117: width 94px, height 36px */}
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`flex justify-center items-center px-4 py-2 gap-3 border-[0.6px] rounded-[41px] transition-colors cursor-pointer whitespace-nowrap flex-shrink-0
            ${showFilters
              ? 'bg-[rgba(79,70,229,0.08)] border-[#4F46E5]'
              : 'bg-[rgba(79,70,229,0.05)] border-[#4F46E5] hover:bg-[rgba(79,70,229,0.08)]'}`}
          style={{ width: '94px', height: '36px' }}
        >
          <Settings2 size={16} color="#4F46E5" />
          <span className="text-[#4F46E5] font-semibold text-sm leading-5 -tracking-[0.28px]">
            Filter
          </span>
        </button>
        <button
          onClick={onExportClick}
          className="flex justify-center items-center px-4 py-2 gap-3 bg-[rgba(79,70,229,0.05)] border-[0.6px] border-[#4F46E5] rounded-[41px] hover:bg-[rgba(79,70,229,0.08)] transition-colors cursor-pointer whitespace-nowrap flex-shrink-0"
          style={{ width: '108px', height: '36px' }}
        >
          <SquareArrowOutUpRight size={18} strokeWidth={2.4} color="#4F46E5" />
          <span className="text-[#4F46E5] font-semibold text-sm leading-5 -tracking-[0.28px]">
            Export
          </span>
        </button>
      </div>

      {/* Expanded Filters Panel */}
      {showFilters && (
        <div className="px-[30px] pt-1 pb-4 border-b border-[#E9EDF7]">
          <PurchaseReturnFilters
            filters={tempFilters}
            onFilterChange={handleFilterChange}
            onApply={handleApplyFilters}
            onClear={handleClearFilters}
          />
        </div>
      )}

      {/* Table - Frame 114: gap 19px, width 1078px */}
      <div className="flex flex-col gap-[19px]">
        {/* Table Header - Header: gap 6px, width 1078px, height 30px */}
        <div className="flex flex-col gap-[6px]">
          {/* Titles - Updated column headers with proper alignment */}
          <div className="grid grid-cols-[140px_120px_180px_160px_140px_140px_100px] gap-3 items-start px-[30px]">
            <div className="flex items-center gap-1">
              <span className="text-[#94A3B8] font-medium text-sm leading-6 -tracking-[0.28px] whitespace-nowrap">
                Date & Time
              </span>
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="cursor-pointer flex-shrink-0"
              >
                <path
                  d="M6 9L12 15L18 9"
                  stroke="#94A3B8"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <span className="text-[#94A3B8] font-medium text-sm leading-6 -tracking-[0.28px] whitespace-nowrap">
              Return ID
            </span>
            <div className="flex items-center gap-1">
              <span className="text-[#94A3B8] font-medium text-sm leading-6 -tracking-[0.28px] whitespace-nowrap">
                Vendor Details
              </span>
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="cursor-pointer flex-shrink-0"
              >
                <path
                  d="M6 9L12 15L18 9"
                  stroke="#94A3B8"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <span className="text-[#94A3B8] font-medium text-sm leading-6 -tracking-[0.28px] whitespace-nowrap">
              Original Invoice #
            </span>
            <span className="text-[#94A3B8] font-medium text-sm leading-6 -tracking-[0.28px] whitespace-nowrap">
              Return Amount
            </span>
            <span className="text-[#94A3B8] font-medium text-sm leading-6 -tracking-[0.28px] whitespace-nowrap">
              Status
            </span>
            <span className="text-[#94A3B8] font-medium text-sm leading-6 -tracking-[0.28px] whitespace-nowrap text-right pr-2">
              Action
            </span>
          </div>
          {/* Separator */}
          <div className="w-full h-0 border border-[#E9EDF7]"></div>
        </div>

        {/* Table Rows - Updated to match design */}
        <div className="flex flex-col gap-6 max-h-[290px] overflow-y-auto pr-2">
          {filteredReturns.length === 0 ? (
            <div className="text-center py-10 text-gray-400">No returns match your search/filters</div>
          ) : (
            filteredReturns.map((returnRecord) => {
              // Parse date to separate date and time
              const dateParts = returnRecord.date.split(' ');
              const date = dateParts.slice(0, 3).join(' '); // "10 Nov 2025"
              const time = dateParts.slice(3).join(' '); // "05:35 PM"

              return (
                <div
                  key={returnRecord.id}
                  className="grid grid-cols-[140px_120px_180px_160px_140px_140px_100px] gap-3 items-start py-1 px-[30px]"
                >
                  {/* Date & Time */}
                  <div className="flex flex-col">
                    <span className="text-[#1E293B] font-semibold text-sm leading-6 -tracking-[0.28px]">
                      {date}
                    </span>
                    <span className="text-[#94A3B8] font-medium text-xs leading-[18px] -tracking-[0.24px]">
                      {time}
                    </span>
                  </div>

                  {/* Return ID */}
                  <span className="text-[#1E293B] font-bold text-sm leading-6 -tracking-[0.28px]">
                    {returnRecord.returnNumber}
                  </span>


                  {/* Vendor Details */}
                  <div className="flex flex-col">
                    <span className="text-[#1E293B] font-semibold text-sm leading-6 -tracking-[0.28px]">
                      {returnRecord.vendorName}
                    </span>
                    <span className="text-[#94A3B8] font-medium text-xs leading-[18px] -tracking-[0.24px]">
                      {returnRecord.vendorPhone}
                    </span>
                  </div>

                  {/* Original Purchase Invoice # */}
                  <span className="text-[#1E293B] font-bold text-sm leading-6 -tracking-[0.28px]">
                    {returnRecord.invoiceNumber}
                  </span>

                  {/* Return Amount */}
                  <span className="text-[#1E293B] font-bold text-sm leading-6 -tracking-[0.28px]">
                    Rs. {formatCurrency(returnRecord.amount)}
                  </span>

                  {/* Status - with badge and invoice number below */}
                  <div className="flex flex-col gap-1 items-start">
                    {/* Status Badge */}
                    <div
                      className={`flex justify-center items-center px-[10px] py-0 gap-[10px] h-6 rounded-[33px] border ${returnRecord.type === 'replacement'
                        ? 'bg-[rgba(16,185,129,0.1)] border-[#10B981]'
                        : 'bg-[rgba(79,70,229,0.05)] border-[#4F46E5]'
                        }`}
                      style={returnRecord.type === 'replacement' ? { width: '93px' } : { width: '59px' }}
                    >
                      <span
                        className={`font-medium text-xs leading-6 -tracking-[0.24px] whitespace-nowrap ${returnRecord.type === 'replacement'
                          ? 'text-[#10B981]'
                          : 'text-[#4F46E5]'
                          }`}
                      >
                        {returnRecord.type === 'replacement' ? 'Replacement' : 'Refund'}
                      </span>
                    </div>
                    {/* Invoice number below status */}
                    <span className="text-[#94A3B8] font-medium text-[13px] leading-[19px] -tracking-[0.26px]">
                      {returnRecord.replacementInvoice || returnRecord.invoiceNumber}
                    </span>
                  </div>

                  {/* Action */}
                  <div className="flex flex-row justify-end items-center gap-3 pr-2">
                    <button
                      onClick={() => onPrint(returnRecord.id)}
                      className="w-[18px] h-[18px] hover:opacity-70 transition-opacity cursor-pointer flex items-center justify-center flex-shrink-0 disabled:cursor-not-allowed"
                      aria-label="Print return"
                      disabled={printingId === returnRecord.id}
                    >
                      {printingId === returnRecord.id ? (
                        <Loader2 size={18} color="#171717" className="animate-spin" />
                      ) : (
                        <Printer size={18} color="#171717" />
                      )}
                    </button>
                    <button
                      onClick={() => onEdit(returnRecord.id)}
                      className="w-[18px] h-[18px] hover:opacity-70 transition-opacity cursor-pointer flex items-center justify-center flex-shrink-0"
                      aria-label="View return"
                    >
                      <Eye size={18} color="#171717" />
                    </button>
                    <button
                      onClick={() => onDelete(returnRecord)}
                      className="w-[18px] h-[18px] hover:opacity-70 transition-opacity cursor-pointer flex items-center justify-center flex-shrink-0"
                      aria-label="Delete return"
                    >
                      <Trash2 size={18} color="#171717" />
                    </button>

                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

