'use client';

import React, { useRef, useEffect, useState } from 'react';
import { ArrowDownUp, Inbox, Eye, Printer, Send } from 'lucide-react';
import { ReportColumn } from './types';

export function AutoSizeTableCell({
  children,
  maxFontSize = 14,
  minFontSize = 11,
  className = '',
}: {
  children: React.ReactNode;
  maxFontSize?: number;
  minFontSize?: number;
  className?: string;
}) {
  const textRef = useRef<HTMLSpanElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [fontSize, setFontSize] = useState(maxFontSize);

  useEffect(() => {
    if (!textRef.current || !containerRef.current) return;

    const textElement = textRef.current;
    const container = containerRef.current;

    // Reset to max size
    textElement.style.fontSize = `${maxFontSize}px`;

    // Check if text overflows
    if (textElement.scrollWidth > container.offsetWidth && container.offsetWidth > 0) {
      // Calculate scale factor
      const scale = container.offsetWidth / textElement.scrollWidth;
      const newSize = Math.max(minFontSize, Math.floor(maxFontSize * scale * 0.95)); // 0.95 for safety margin
      setFontSize(newSize);
      textElement.style.fontSize = `${newSize}px`;
    } else {
      setFontSize(maxFontSize);
      textElement.style.fontSize = `${maxFontSize}px`;
    }
  }, [children, maxFontSize, minFontSize]);

  return (
    <div ref={containerRef} className="flex items-center justify-center overflow-hidden w-full">
      <span
        ref={textRef}
        className={`whitespace-nowrap ${className}`}
        style={{ fontSize: `${fontSize}px` }}
      >
        {children}
      </span>
    </div>
  );
}

export const GRID_TEMPLATE =
  'grid-cols-[1.2fr_1fr_1.3fr_0.8fr_0.8fr_1.2fr_1.2fr_0.6fr_0.8fr]';

interface ReportTableProps<T> {
  columns: ReportColumn<T>[];
  records: T[];
  emptyMessage?: string;
  loading?: boolean;
  error?: string | null;
  gridTemplate?: string;
  minWidth?: string;
  onSort?: (key: string, order: 'asc' | 'desc') => void;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onRowClick?: (record: T) => void;
  totals?: {
    render: () => React.ReactNode;
  };
  hideHeader?: boolean;
  rowPadding?: string;
}

function renderCellContent<T extends object>(column: ReportColumn<T>, record: T) {
  if (column.render) {
    return column.render(record);
  }

  const rec = record as Record<string, unknown>;

  if (column.key === 'party') {
    const partyName = rec.partyName || rec.party || rec.name || '';
    const partyPhone = rec.partyPhone || rec.phone || '';
    return (
      <div className="flex flex-col gap-[2px] font-semibold leading-6 text-[#1E293B]">
        <span>{String(partyName || '—')}</span>
        {partyPhone ? (
          <span className="text-[12px] text-[#9CA3AF] font-normal">{String(partyPhone)}</span>
        ) : null}
      </div>
    );
  }

  if (column.key === 'date') {
    const dateVal = rec.date;
    const timeVal = rec.time;
    if (timeVal) {
      return (
        <div className="flex flex-col gap-[2px] font-semibold leading-6 text-[#1E293B]">
          <span>{String(dateVal || '')}</span>
          <span className="text-[12px] text-[#9CA3AF] font-normal">{String(timeVal)}</span>
        </div>
      );
    }
    return <span>{String(dateVal || '')}</span>;
  }

  if (column.key === 'referenceNumber') {
    return (
      <span className="font-bold leading-6 text-[#1E293B]">
        {String(rec.referenceNumber || rec.invoiceNumber || '')}
      </span>
    );
  }

  if (column.key === 'transaction') {
    return (
      <span className="font-bold leading-6 text-[#1E293B]">
        {String(rec.transaction || '')}
      </span>
    );
  }

  if (column.key === 'paymentType') {
    return (
      <span className="font-bold leading-6 text-[#1E293B]">
        {String(rec.paymentType || '')}
      </span>
    );
  }

  if (column.key === 'status') {
    const status = String(rec.status || '');
    if (!status) return null;
    const isPaid = status === 'Paid';
    const isPartial = status === 'Partial';
    return (
      <div className="flex items-center justify-center">
        <div
          className={`flex h-6 w-fit items-center justify-center rounded-full border px-2 text-[12px] font-medium leading-6 ${
            isPaid
              ? 'border-[#10B981]/60 bg-[rgba(16,185,129,0.1)] text-[#10B981]'
              : isPartial
                ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]'
                : 'border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]'
          }`}
        >
          {status}
        </div>
      </div>
    );
  }

  if (column.key === 'amount') {
    const profitColor = typeof rec.profitColor === 'string' ? rec.profitColor : 'text-[#1E293B]';
    return (
      <AutoSizeTableCell maxFontSize={14} minFontSize={11} className={`font-bold leading-6 ${profitColor}`}>
        {String(rec.amount || '')}
      </AutoSizeTableCell>
    );
  }

  if (column.key === 'moneyIn') {
    return (
      <AutoSizeTableCell maxFontSize={14} minFontSize={11} className="font-bold leading-6 text-[#10B981]">
        {String(rec.moneyIn || '₹ 0.00')}
      </AutoSizeTableCell>
    );
  }

  if (column.key === 'moneyOut') {
    return (
      <AutoSizeTableCell maxFontSize={14} minFontSize={11} className="font-bold leading-6 text-[#4F46E5]">
        {String(rec.moneyOut || '₹ 0.00')}
      </AutoSizeTableCell>
    );
  }

  if (column.key === 'balance') {
    return (
      <AutoSizeTableCell maxFontSize={14} minFontSize={11} className={`font-bold leading-6 ${Number(String(String(rec.balance || '₹ 0.00') ?? 0).replace(/[^0-9.-]/g, "")) > 0 ? "text-[#DC2626]" : "text-[#94A3B8]"}`}>
        {String(rec.balance || '₹ 0.00')}
      </AutoSizeTableCell>
    );
  }

  if (column.key === 'action') {
    return (
      <div className="flex items-center justify-end text-black gap-2">
        <button className="p-1 text-gray-500 hover:text-black transition-colors" aria-label="View">
          <Eye size={18} />
        </button>
        <button className="p-1 text-gray-500 hover:text-black transition-colors" aria-label="Print">
          <Printer size={18} />
        </button>
        <button className="p-1 text-gray-500 hover:text-black transition-colors" aria-label="Share">
          <Send size={18} />
        </button>
      </div>
    );
  }

  return String(rec[column.key] ?? '');
}

export function ReportTable<T extends object>({
  columns,
  records,
  emptyMessage = "No records found",
  loading,
  error,
  gridTemplate,
  minWidth,
  onSort,
  sortBy,
  sortOrder,
  onRowClick,
  totals,
  hideHeader,
  rowPadding,
}: ReportTableProps<T>) {
  const gridStyle = gridTemplate?.startsWith('grid-cols-')
    ? undefined
    : { gridTemplateColumns: gridTemplate || `repeat(${columns.length}, minmax(0, 1fr))` };

  const gridClass = gridTemplate?.startsWith('grid-cols-') ? gridTemplate : '';

  const handleSort = (column: ReportColumn<T>) => {
    if (!column.sortable || !onSort) return;
    const key = column.sortKey || column.key;
    const newOrder = sortBy === key && sortOrder === 'asc' ? 'desc' : 'asc';
    onSort(key, newOrder);
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-6 w-full">
        <div className={`grid w-full items-center gap-6 px-4 ${gridClass}`} style={gridStyle}>
          {columns.map((col, idx) => (
            <div key={idx} className="h-4 bg-gray-100 rounded shimmer-effect" />
          ))}
        </div>
        <div className="h-px w-full border-b border-[#E9EDF7]" />
        <div className="flex flex-col gap-6">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className={`grid w-full items-center gap-6 px-4 pb-4 border-b border-[#F3F4F6] ${gridClass}`} style={gridStyle}>
              {columns.map((_, idx) => (
                <div key={idx} className="h-6 bg-gray-50 rounded shimmer-effect" />
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-20 bg-white rounded-2xl border border-red-50 text-center">
        <p className="text-sm text-red-500 font-bold font-['Inter']">{error}</p>
      </div>
    );
  }

  if (!Array.isArray(records) || records.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-20 bg-white rounded-2xl border border-dashed border-gray-200">
        <Inbox size={48} className="text-gray-200" />
        <p className="text-[13px] font-bold text-[#94A3B8] uppercase tracking-[0.2em] font-['DM_Sans']">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full overflow-x-auto">
      <div className={`flex flex-col w-full ${minWidth || 'min-w-[760px]'}`}>
        {/* Header - Aligned with InvoiceTable style */}
        {!hideHeader && (
          <>
            <div className={`grid w-full items-center gap-6 text-[14px] font-medium text-[#94A3B8] tracking-[-0.02em] leading-[16px] mb-6 ${rowPadding || ''} ${gridClass}`} style={gridStyle}>
              {columns.map((column) => {
                const alignClass =
                  column.align === 'right' ? 'justify-end text-right' :
                    column.align === 'center' ? 'justify-center text-center' :
                      'justify-start text-left';

                const columnSortKey = column.sortKey || column.key;
                const isActive = sortBy === columnSortKey;

                return (
                  <div
                    key={column.key}
                    className={`flex items-center ${alignClass} ${column.sortable ? 'cursor-pointer select-none group' : ''}`}
                    onClick={() => handleSort(column)}
                  >
                    <div className={`flex items-center gap-2 transition-colors ${isActive ? 'text-[#0F172A]' : 'hover:text-[#64748B]'}`}>
                      <span>{column.label}</span>
                      {column.sortable && (
                        <ArrowDownUp
                          size={14}
                          className={`transition-colors ${isActive ? 'text-[#4F46E5]' : 'text-[#94A3B8]'}`}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Divider */}
            <div className="h-px w-full border-b border-[#E9EDF7] mb-6" />
          </>
        )}

        {/* Body */}
        <div className="flex flex-col">
          <div className="flex flex-col gap-6">
            {records.map((record, rowIndex) => (
              <div
                key={(record as { id?: string | number }).id || rowIndex}
                className={`grid w-full items-center gap-6 text-[14px] pb-4 border-b border-[#F3F4F6] transition-all ${rowPadding || ''} ${gridClass} ${onRowClick ? 'cursor-pointer hover:bg-gray-50/50' : ''}`}
                style={gridStyle}
                onClick={() => onRowClick?.(record)}
              >
                {columns.map((column) => {
                  const alignClass =
                    column.align === 'right' ? 'justify-end text-right' :
                      column.align === 'center' ? 'justify-center text-center' :
                        'justify-start text-left';

                  return (
                    <div key={column.key} className={`flex items-center ${alignClass} font-bold text-[#1E293B] leading-6`}>
                      {renderCellContent(column, record)}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

        {/* Optional Totals Row - Matching the premium dark style for reports */}
        {totals && (
          <div className="mt-4">
            {totals.render()}
          </div>
        )}
      </div>
    </div>
  </div>
);
}

