import React from 'react';
import { Eye, Printer, Send } from 'lucide-react';
import type { ReportRecord } from './types';
import { GRID_TEMPLATE } from './ReportTableHeader';

interface ReportTableRowProps {
  record: ReportRecord;
}

export function ReportTableRow({ record }: ReportTableRowProps) {
  return (
    <div className="border-b border-[#F3F4F6] pb-4">
      <div className={`grid w-full items-center gap-6 text-[14px] ${GRID_TEMPLATE}`}>
        <div className="flex flex-col gap-[2px] font-semibold leading-6 text-[#1E293B]">
          <span>{record.date}</span>
          <span className="text-[12px] text-[#9CA3AF]">{record.time}</span>
        </div>
        <div className="flex items-center justify-center font-bold leading-6 text-[#1E293B]">
          {record.referenceNumber}
        </div>
        <div className="flex flex-col gap-[2px] font-semibold leading-6 text-[#1E293B]">
          <span>{record.partyName}</span>
          <span className="text-[12px] text-[#9CA3AF]">{record.partyPhone}</span>
        </div>
        <div className="flex items-center justify-center font-bold leading-6 text-[#1E293B]">
          {record.transaction}
        </div>
        <div className="flex items-center justify-center font-bold leading-6 text-[#1E293B]">
          {record.paymentType}
        </div>
        <div className="flex items-center justify-center font-bold leading-6 text-[#1E293B]">
          {record.amount}
        </div>
        <div className={`flex items-center justify-center font-bold leading-6 ${Number(String(record.balance ?? 0).replace(/[^0-9.-]/g, "")) > 0 ? "text-[#DC2626]" : "text-[#94A3B8]"}`}>
          {record.balance}
        </div>
        <div
          className={`mx-auto flex h-6 w-[54px] items-center justify-center rounded-full border px-2 text-[12px] font-medium leading-6 ${
            record.status === 'Paid'
              ? 'border-[#10B981]/60 bg-[rgba(16,185,129,0.1)] text-[#10B981]'
              : record.status === 'Partial'
              ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]'
              : 'border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]'
          }`}
        >
          {record.status}
        </div>
        <div className="flex items-center justify-end gap-4 text-black">
          <button className="p-1 hover:text-[#111827]" aria-label="View">
            <Eye size={18} />
          </button>
          <button className="p-1 hover:text-[#111827]" aria-label="Print">
            <Printer size={18} />
          </button>
          <button className="p-1 hover:text-[#111827]" aria-label="Share">
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}


