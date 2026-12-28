import React from 'react';
import { ArrowDownUp } from 'lucide-react';
import type { ReportColumn } from './types';

interface ReportTableHeaderProps {
  columns: ReportColumn[];
}

export const GRID_TEMPLATE =
  'grid-cols-[1.2fr_0.8fr_1.3fr_1fr_1fr_1fr_1fr_0.7fr_0.8fr]';

export function ReportTableHeader({ columns }: ReportTableHeaderProps) {
  if (!columns.length) return null;

  return (
    <div className="flex flex-col gap-6">
      <div
        className={`grid w-full items-center gap-6 text-[14px] font-medium text-[#94A3B8] tracking-[-0.02em] leading-[16px] ${GRID_TEMPLATE}`}
      >
        {columns.map((column) => (
          <div
            key={column.key}
            className={`flex items-center gap-2 ${
              column.key === 'referenceNumber' || column.key === 'transaction' || column.key === 'paymentType'
                ? 'justify-center text-center'
                : column.key === 'amount' || column.key === 'balance'
                ? 'justify-center text-center'
                : column.key === 'status'
                ? 'justify-center text-center'
                : column.key === 'action'
                ? 'justify-end'
                : 'justify-start text-left'
            }`}
          >
            <span>{column.label}</span>
            {column.sortable && <ArrowDownUp size={14} className="text-[#94A3B8]" />}
          </div>
        ))}
      </div>
      <div className="h-px w-full border-b border-[#E9EDF7]" />
    </div>
  );
}


