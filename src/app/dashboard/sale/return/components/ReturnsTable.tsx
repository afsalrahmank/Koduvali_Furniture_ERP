'use client';

import React from 'react';
import { Settings2, SquarePen, Trash2, Loader2, Printer, SquareArrowOutUpRight } from 'lucide-react';
import { SaleReturnRecord } from '../types/returnTypes';

interface ReturnsTableProps {
  returns: SaleReturnRecord[];
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onConfirm: (uuid: string) => void;
  onPrint: (id: string) => void;
  isConfirming: string | null;
  onExportClick: () => void;
}

export default function ReturnsTable({
  returns,
  onEdit,
  onDelete,
  onConfirm,
  onPrint,
  isConfirming,
  onExportClick,
}: ReturnsTableProps) {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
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
          className="flex justify-center items-center px-4 py-2 gap-3 bg-[rgba(79,70,229,0.05)] border-[0.6px] border-[#4F46E5] rounded-[41px] hover:bg-[rgba(79,70,229,0.08)] transition-colors cursor-pointer whitespace-nowrap flex-shrink-0"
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
          <SquareArrowOutUpRight size={16} strokeWidth={2.4} color="#4F46E5" />
          <span className="text-[#4F46E5] font-semibold text-sm leading-5 -tracking-[0.28px]">
            Export
          </span>
        </button>
      </div>

      {/* Table - Frame 114: gap 19px, width 1078px */}
      <div className="flex flex-col gap-[19px]">
        {/* Table Header - Header: gap 6px, width 1078px, height 30px */}
        <div className="flex flex-col gap-[6px]">
          {/* Titles - Updated column headers with proper alignment */}
          <div className="grid grid-cols-[1fr_1fr_1fr_1fr_1fr_1fr_140px] gap-3 items-center px-[30px]">
            <div className="flex flex-row items-center gap-[7px]">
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
            <div className="flex items-start">
              <span className="text-[#94A3B8] font-medium text-sm leading-6 -tracking-[0.28px] whitespace-nowrap">
                Return ID
              </span>
            </div>
            <div className="flex flex-row items-center gap-[7px]">
              <span className="text-[#94A3B8] font-medium text-sm leading-6 -tracking-[0.28px] whitespace-nowrap">
                Customer Details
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
            <div className="flex items-start">
              <span className="text-[#94A3B8] font-medium text-sm leading-6 -tracking-[0.28px] whitespace-nowrap">
                Original invoice #
              </span>
            </div>
            <div className="flex items-start">
              <span className="text-[#94A3B8] font-medium text-sm leading-6 -tracking-[0.28px] whitespace-nowrap">
                Return Amount
              </span>
            </div>
            <div className="flex items-start">
              <span className="text-[#94A3B8] font-medium text-sm leading-6 -tracking-[0.28px] whitespace-nowrap">
                Status
              </span>
            </div>
            <div className="flex items-center justify-end pr-2">
              <span className="text-[#94A3B8] font-medium text-sm leading-6 -tracking-[0.28px] whitespace-nowrap">
                Action
              </span>
            </div>
          </div>
          {/* Separator */}
          <div className="w-full h-0 border border-[#E9EDF7]"></div>
        </div>

        {/* Table Rows - Updated to match design */}
        <div className="flex flex-col gap-6 max-h-[400px] overflow-y-auto pr-2">
          {returns.map((returnRecord) => {
            // Parse date to separate date and time
            // Format is: "20 Dec 2025 2:03 PM"
            const dateParts = returnRecord.date.split(' ');
            const date = dateParts.slice(0, 3).join(' '); // "20 Dec 2025"
            const time = dateParts.slice(3).join(' '); // "2:03 PM" or "12:00 AM"

            return (
              <div
                key={returnRecord.id}
                className="grid grid-cols-[1fr_1fr_1fr_1fr_1fr_1fr_140px] gap-3 items-start py-1 px-[30px]"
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
                <div className="flex items-start">
                  <span className="text-[#1E293B] font-bold text-sm leading-6 -tracking-[0.28px]">
                    {returnRecord.id}
                  </span>
                </div>

                {/* Customer Details */}
                <div className="flex flex-col">
                  <span className="text-[#1E293B] font-semibold text-sm leading-6 -tracking-[0.28px]">
                    {returnRecord.customerName}
                  </span>
                  <span className="text-[#94A3B8] font-medium text-xs leading-[18px] -tracking-[0.24px]">
                    {returnRecord.customerPhone}
                  </span>
                </div>

                {/* Original invoice # */}
                <div className="flex items-start">
                  <span className="text-[#1E293B] font-bold text-sm leading-6 -tracking-[0.28px]">
                    {returnRecord.invoiceNumber}
                  </span>
                </div>

                {/* Return Amount */}
                <div className="flex items-start">
                  <span className="text-[#1E293B] font-bold text-sm leading-6 -tracking-[0.28px]">
                    Rs. {formatCurrency(returnRecord.amount)}
                  </span>
                </div>

                {/* Status - with badge and invoice number below */}
                <div className="flex flex-col gap-1 items-start">
                  {/* Status Badge */}
                  <div
                    className={`flex justify-center items-center px-[10px] py-0 gap-[10px] h-6 rounded-[33px] border ${returnRecord.status === 'confirmed'
                      ? 'bg-[rgba(16,185,129,0.1)] border-[#10B981]'
                      : 'bg-[rgba(255,193,7,0.1)] border-[#FFC107]'
                      }`}
                    style={{ minWidth: '70px' }}
                  >
                    <span
                      className={`font-medium text-xs leading-6 -tracking-[0.24px] whitespace-nowrap ${returnRecord.status === 'confirmed'
                        ? 'text-[#10B981]'
                        : 'text-[#FFC107]'
                        }`}
                    >
                      {returnRecord.status.charAt(0).toUpperCase() + returnRecord.status.slice(1)}
                    </span>
                  </div>
                  {/* Return type below status */}
                  <span className="text-[#94A3B8] font-medium text-[13px] leading-[19px] -tracking-[0.26px]">
                    {returnRecord.type === 'replacement' ? 'Replacement' : 'Refund'}
                  </span>
                </div>

                {/* Action */}
                <div className="flex flex-row justify-end items-center gap-3 pr-2">
                  {returnRecord.status === 'draft' && (
                    <button
                      onClick={() => onConfirm(returnRecord.uuid)}
                      disabled={!!isConfirming}
                      style={{
                        height: "32px",
                        background: "#10B981",
                        borderRadius: "27px",
                        padding: "0 20px",
                        border: "none",
                        fontFamily: "DM Sans",
                        fontWeight: 600,
                        fontSize: "13px",
                        color: "#F6F7FB",
                        cursor: isConfirming ? "not-allowed" : "pointer",
                        opacity: isConfirming ? 0.7 : 1,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        whiteSpace: "nowrap",
                        gap: "6px",
                      }}
                      title="Confirm sales return"
                    >
                      {isConfirming === returnRecord.uuid ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        "Confirm"
                      )}
                    </button>
                  )}
                  <button
                    onClick={() => onEdit(returnRecord.id)}
                    className="w-[18px] h-[18px] hover:opacity-70 transition-opacity cursor-pointer flex items-center justify-center flex-shrink-0"
                    aria-label="Edit return"
                  >
                    <SquarePen size={18} color="#171717" />
                  </button>
                  <button
                    onClick={() => onPrint(returnRecord.id)}
                    className="w-[18px] h-[18px] hover:opacity-70 transition-opacity cursor-pointer flex items-center justify-center flex-shrink-0"
                    aria-label="Print return"
                  >
                    <Printer size={18} color="#171717" />
                  </button>
                  <button
                    onClick={() => onDelete(returnRecord.id)}
                    className="w-[18px] h-[18px] hover:opacity-70 transition-opacity cursor-pointer flex items-center justify-center flex-shrink-0"
                    aria-label="Delete return"
                  >
                    <Trash2 size={18} color="#171717" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

