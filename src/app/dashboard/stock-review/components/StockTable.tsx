'use client';

import React, { useRef, useEffect, useState } from 'react';
import { ArrowDownUp } from 'lucide-react';
import { type StockReviewItem } from '../services/stockReviewApi';
import MobileListCard from "@/components/MobileListCard";
import Shimmer from './Shimmer';

interface StockTableProps {
  records: StockReviewItem[];
  loading?: boolean;
  emptyMessage?: string;
  onSort?: (key: string, order: 'ASC' | 'DESC') => void;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
  onRowClick?: (record: StockReviewItem) => void;
}

function HeaderCell({
  label,
  sortable = false,
  sortKey,
  activeSortBy,
  activeSortOrder,
  onSort,
}: {
  label: string;
  sortable?: boolean;
  sortKey?: string;
  activeSortBy?: string;
  activeSortOrder?: 'ASC' | 'DESC';
  onSort?: (key: string, order: 'ASC' | 'DESC') => void;
}) {
  const isActive = sortable && activeSortBy === sortKey && !!sortKey;

  const handleClick = () => {
    if (!sortable || !onSort || !sortKey) return;
    const newOrder = isActive && activeSortOrder === 'ASC' ? 'DESC' : 'ASC';
    onSort(sortKey, newOrder);
  };

  return (
    <div
      className={`flex w-full items-center justify-start gap-1 text-left ${sortable ? 'cursor-pointer select-none' : ''}`}
      onClick={handleClick}
    >
      <span className={`break-words leading-[1.15] ${isActive ? 'text-black' : ''}`}>{label}</span>
      {sortable && (
        <ArrowDownUp
          size={14}
          className={`flex-shrink-0 transition-colors ${isActive ? 'text-[#4F46E5]' : 'text-[#94A3B8]'}`}
          aria-hidden="true"
        />
      )}
    </div>
  );
}

// AutoSizeTableCell component for dynamic text scaling
function AutoSizeTableCell({ children, maxFontSize = 14, minFontSize = 11, className = '' }: { children: React.ReactNode; maxFontSize?: number; minFontSize?: number; className?: string }) {
  const textRef = useRef<HTMLSpanElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [fontSize, setFontSize] = useState(maxFontSize);

  useEffect(() => {
    if (!textRef.current || !containerRef.current) return;

    const textElement = textRef.current;
    const container = containerRef.current;
    const containerWidth = container.offsetWidth;

    if (containerWidth <= 0) return;

    // Reset to max size to measure full width
    textElement.style.fontSize = `${maxFontSize}px`;
    const scrollWidth = textElement.scrollWidth;

    // Check if text overflows
    if (scrollWidth > containerWidth) {
      // Calculate scale factor
      const scale = containerWidth / scrollWidth;
      const newSize = Math.max(minFontSize, Math.floor(maxFontSize * scale * 0.95));
      setFontSize(newSize);
      textElement.style.fontSize = `${newSize}px`;
    } else {
      setFontSize(maxFontSize);
      textElement.style.fontSize = `${maxFontSize}px`;
    }
  }, [children, maxFontSize, minFontSize]);

  return (
    <div ref={containerRef} className="flex items-center justify-start overflow-hidden w-full min-w-0">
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

// Grid template for 11 columns
export const GRID_TEMPLATE =
  'grid-cols-[1.2fr_1fr_1.2fr_0.7fr_0.7fr_0.7fr_1fr_1fr_1fr_1.1fr_1.2fr]';

export function StockTable({
  records,
  loading,
  emptyMessage,
  onSort,
  sortBy,
  sortOrder,
  onRowClick,
}: StockTableProps) {
  if (loading) {
    return (
      <div className="flex flex-col gap-6">
        <div className={`grid w-full items-start gap-4 ${GRID_TEMPLATE}`}>
          <Shimmer height={16} />
          <Shimmer height={16} />
          <Shimmer height={16} />
          <Shimmer height={16} />
          <Shimmer height={16} />
          <Shimmer height={16} />
          <Shimmer height={16} />
          <Shimmer height={16} />
          <Shimmer height={16} />
          <Shimmer height={16} />
          <Shimmer height={16} />
        </div>
        <div className="h-px w-full border-b border-[#E9EDF7]" />
        {[...Array(5)].map((_, i) => (
          <div key={i} className="border-b border-[#F3F4F6] pb-4">
            <div className={`grid w-full items-start gap-4 ${GRID_TEMPLATE}`}>
              <div className="flex flex-col gap-2"><Shimmer height={14} /><Shimmer height={10} width="60%" /></div>
              <Shimmer height={14} />
              <div className="flex flex-col gap-2"><Shimmer height={14} /><Shimmer height={10} width="60%" /></div>
              <Shimmer height={14} />
              <Shimmer height={14} />
              <Shimmer height={14} />
              <Shimmer height={14} />
              <Shimmer height={14} />
              <Shimmer height={14} />
              <Shimmer height={14} />
              <Shimmer height={14} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (records.length === 0 && emptyMessage) {
    return (
      <div className="rounded-[16px] border border-dashed border-[#E5E7EB] py-10 text-center text-sm text-[#9CA3AF]">
        {emptyMessage}
      </div>
    );
  }

  const formatCurrency = (val: number) => `₹ ${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2 }).format(val)}`;

  return (
    <>
    {/* Phones */}
    <div className="md:hidden">
      {records.map((record) => (
        <MobileListCard
          key={record.productId}
          onClick={onRowClick ? () => onRowClick(record) : undefined}
          title={record.itemName}
          subtitle={[record.productCode, record.supplierName].filter(Boolean).join(" · ")}
          amount={formatCurrency(record.salePrice)}
          details={[
            { label: "In hand", value: record.currentStock, danger: record.currentStock <= record.minQty },
            { label: "Minimum", value: record.minQty },
            { label: "Purchase rate", value: formatCurrency(record.purchaseRate ?? record.purchasePrice) },
            { label: "Stock value", value: formatCurrency(record.stockValue) },
          ]}
        />
      ))}
    </div>

    {/* Tablets and desktop */}
    <div className="hidden md:flex flex-col gap-6 overflow-x-auto">
      {/* Header */}
      <div
        className={`grid w-full items-start gap-4 text-[14px] font-medium text-[#94A3B8] tracking-[-0.02em] leading-[16px] ${GRID_TEMPLATE}`}
      >
        <HeaderCell
          label="Product Details"
          sortable
          sortKey="itemName"
          activeSortBy={sortBy}
          activeSortOrder={sortOrder}
          onSort={onSort}
        />
        <HeaderCell
          label="Barcode"
          sortable
          sortKey="barcode"
          activeSortBy={sortBy}
          activeSortOrder={sortOrder}
          onSort={onSort}
        />
        <HeaderCell label="Vendor Details" />
        <HeaderCell
          label="Quantity In Hand"
          sortable
          sortKey="currentStock"
          activeSortBy={sortBy}
          activeSortOrder={sortOrder}
          onSort={onSort}
        />
        <HeaderCell label="Minimum Qty In Hand" />
        <HeaderCell label="Profit Amount" />
        <HeaderCell label="Rate" />
        <HeaderCell label="P. Rate" />
        <HeaderCell label="Sale Rate" />
        <HeaderCell
          label="Stock Value"
          sortable
          sortKey="stockValue"
          activeSortBy={sortBy}
          activeSortOrder={sortOrder}
          onSort={onSort}
        />
        <HeaderCell label="Stock Sale Value" />
      </div>

      {/* Divider */}
      <div className="h-px w-full border-b border-[#E9EDF7]" />

      {/* Body */}
      <div className="flex flex-col gap-6">
        {records.map((record) => (
          <div
            key={record.productId}
            className={`border-b border-[#F3F4F6] pb-4 ${onRowClick ? 'cursor-pointer hover:bg-gray-50/50 transition-colors' : ''}`}
            onClick={() => onRowClick?.(record)}
          >
            <div className={`grid w-full items-start gap-4 text-[14px] ${GRID_TEMPLATE}`}>
              <div className="flex flex-col gap-0 font-semibold text-[#1E293B] min-w-0">
                <AutoSizeTableCell minFontSize={9} className="leading-[1.2]">{record.itemName}</AutoSizeTableCell>
                <AutoSizeTableCell maxFontSize={10} minFontSize={7} className="text-[#9CA3AF] leading-[1.2]">{record.productCode}</AutoSizeTableCell>
              </div>

              <AutoSizeTableCell minFontSize={7} className="font-bold leading-6 text-[#1E293B]">
                {record.barcode}
              </AutoSizeTableCell>

              <div className="flex flex-col gap-0 font-semibold text-[#1E293B] min-w-0">
                <AutoSizeTableCell minFontSize={9} className="leading-[1.2]">{record.supplierName}</AutoSizeTableCell>
                <AutoSizeTableCell maxFontSize={10} minFontSize={7} className="text-[#9CA3AF] leading-[1.2]">{record.supplierCode}</AutoSizeTableCell>
              </div>

              <AutoSizeTableCell minFontSize={9} className="font-bold leading-6 text-[#1E293B]">
                {record.currentStock}
              </AutoSizeTableCell>

              <AutoSizeTableCell className="font-bold leading-6 text-[#1E293B]">
                {record.minQty}
              </AutoSizeTableCell>

              <AutoSizeTableCell className="font-bold leading-6 text-[#1E293B]">
                {(record.salePrice - record.purchasePrice).toFixed(2)}
              </AutoSizeTableCell>

              <AutoSizeTableCell maxFontSize={14} minFontSize={11} className="font-bold leading-6 text-[#1E293B]">
                {formatCurrency(record.purchasePrice)}
              </AutoSizeTableCell>

              <AutoSizeTableCell maxFontSize={14} minFontSize={11} className="font-bold leading-6 text-[#1E293B]">
                {formatCurrency(record.purchaseRate ?? record.purchasePrice)}
              </AutoSizeTableCell>

              <AutoSizeTableCell maxFontSize={14} minFontSize={11} className="font-bold leading-6 text-[#1E293B]">
                {formatCurrency(record.salePrice)}
              </AutoSizeTableCell>

              <AutoSizeTableCell maxFontSize={14} minFontSize={11} className="font-bold leading-6 text-[#1E293B]">
                {formatCurrency(record.stockValue)}
              </AutoSizeTableCell>

              <AutoSizeTableCell maxFontSize={14} minFontSize={11} className="font-bold leading-6 text-[#1E293B]">
                {formatCurrency(record.stockSaleValue)}
              </AutoSizeTableCell>
            </div>
          </div>
        ))}
      </div>
    </div>
    </>
  );
}

