'use client';

import React from 'react';
import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ArrowDownUp, Eye, Printer, Pencil } from 'lucide-react';
import type { PurchaseInvoiceRecord } from '../types/purchaseInvoiceTypes';
import MobileListCard from "@/components/MobileListCard";

interface PurchaseInvoiceTableProps {
  records: PurchaseInvoiceRecord[];
  emptyMessage?: string;
  userRole?: string; // control delete visibility (Padmin only) 
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (key: string, order: 'asc' | 'desc') => void;
  onPrint?: (invoiceId: string) => void;
  printingInvoiceId?: string | null;
  /** Sort key for the date column: 'date' (bill date) or 'createdAt' (entry date). */
  dateSortKey?: string;
  dateLabel?: string;
}

// Columns: Date & Time, Purchase Bill number, Vendor Details, Payment status, Total, Balance due, Action
export const PURCHASE_GRID_TEMPLATE = 'grid-cols-[1.2fr_1fr_1.3fr_0.9fr_0.9fr_1fr_1fr]';

export function PurchaseInvoiceTable({
  records,
  emptyMessage,
  sortBy,
  sortOrder,
  onSort,
  onPrint,
  printingInvoiceId,
  dateSortKey = 'date',
  dateLabel = 'Date & Time',
}: PurchaseInvoiceTableProps) {
  const router = useRouter();

  const handleSortClick = (key: string) => {
    if (!onSort) return;
    const newOrder = sortBy === key && sortOrder === 'desc' ? 'asc' : 'desc';
    onSort(key, newOrder);
  };

  const getHeaderClasses = (key: string) => {
    const isActive = sortBy === key;
    return `flex items-center gap-2 cursor-pointer transition-colors ${isActive ? 'font-bold text-[#0F172A]' : 'text-[#94A3B8]'
      }`;
  };

  const getIconClasses = (key: string) => {
    const isActive = sortBy === key;
    return isActive ? 'text-[#4F46E5]' : 'text-[#94A3B8]';
  };

  const getStatusPillClasses = (status: string) => {
    const s = (status || '').toLowerCase();
    if (['paid', 'completed', 'success', 'active'].includes(s)) {
      return 'border-[#10B981]/60 bg-[rgba(16,185,129,0.1)] text-[#10B981]';
    }
    if (['draft', 'pending', 'processing'].includes(s)) {
      return 'border-[#FFCC00]/60 bg-[rgba(255,204,0,0.1)] text-[#B7791F]';
    }
    if (['cancelled', 'canceled', 'failed', 'inactive', 'void'].includes(s)) {
      return 'border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]';
    }
    return 'border-[#9CA3AF]/60 bg-[rgba(156,163,175,0.10)] text-[#6B7280]';
  };

  if (records.length === 0 && emptyMessage) {
    return (
      <div className="rounded-[16px] border border-dashed border-[#E5E7EB] py-10 text-center text-sm text-[#9CA3AF]">
        {emptyMessage}
      </div>
    );
  }

  return (
    <>
    {/* Phones */}
    <div className="md:hidden">
      {records.map((record) => (
        <MobileListCard
          key={record.id}
          onClick={() => router.push(`/dashboard/purchase/invoice/${record.id}`)}
          title={record.vendorName || record.vendorPhone}
          subtitle={`${record.billNumber} · ${record.date}`}
          amount={record.total}
          badge={
            <span className={`rounded-full border px-2 text-[11px] font-medium leading-5 ${record.paymentStatus === "Paid"
                    ? "border-[#10B981]/60 bg-[rgba(16,185,129,0.1)] text-[#047857]"
                    : record.paymentStatus === "Partial"
                    ? "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]"
                    : "border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]"}`}>{record.paymentStatus}</span>
          }
          details={[
            { label: "Balance due", value: record.balanceDue, danger: Number(String(record.balanceDue ?? 0).replace(/[^0-9.-]/g, "")) > 0 },
            { label: "Status", value: record.status },
          ]}
          actions={
            <>
              <Link href={`/dashboard/purchase/invoice/${record.id}?edit=true`} aria-label="Edit" className="flex h-11 w-11 items-center justify-center disabled:opacity-50">
                <Pencil size={18} />
              </Link>
              <button type="button" aria-label="Print" disabled={!!printingInvoiceId} className="flex h-11 w-11 items-center justify-center disabled:opacity-50" onClick={() => (onPrint ? onPrint(record.id) : window.print())}>
                {printingInvoiceId === record.id ? <Loader2 size={18} className="animate-spin" /> : <Printer size={18} />}
              </button>
            </>
          }
        />
      ))}
    </div>

    {/* Tablets and desktop */}
    <div className="hidden md:flex flex-col gap-6 overflow-x-auto">
      {/* Header */}
      <div
        className={`grid w-full items-center gap-6 text-[14px] font-medium tracking-[-0.02em] leading-[16px] ${PURCHASE_GRID_TEMPLATE}`}
      >
        <div className="flex items-center justify-start text-left">
          <div className={getHeaderClasses(dateSortKey)} onClick={() => handleSortClick(dateSortKey)}>
            <span>{dateLabel}</span>
            <ArrowDownUp size={14} className={getIconClasses(dateSortKey)} />
          </div>
        </div>
        <div className="flex items-center justify-start text-left">
          <div className={getHeaderClasses('invoiceNumber')} onClick={() => handleSortClick('invoiceNumber')}>
            <span>Purchase Bill number</span>
            <ArrowDownUp size={14} className={getIconClasses('invoiceNumber')} />
          </div>
        </div>
        <div className="flex items-center justify-start text-left">
          <div className={getHeaderClasses('vendorName')} onClick={() => handleSortClick('vendorName')}>
            <span>Vendor Details</span>
            <ArrowDownUp size={14} className={getIconClasses('vendorName')} />
          </div>
        </div>
        <div className="flex items-center justify-center text-center text-[#94A3B8]">
          <span>Payment status</span>
        </div>
        <div className="flex items-center justify-center text-center">
          <div className={getHeaderClasses('totalAmount')} onClick={() => handleSortClick('totalAmount')}>
            <span>Total</span>
            <ArrowDownUp size={14} className={getIconClasses('totalAmount')} />
          </div>
        </div>
        <div className="flex items-center justify-center text-center">
          <div className={getHeaderClasses('balanceDue')} onClick={() => handleSortClick('balanceDue')}>
            <span>Balance due</span>
            <ArrowDownUp size={14} className={getIconClasses('balanceDue')} />
          </div>
        </div>
        <div className="flex items-center justify-end text-right text-[#94A3B8]">Action</div>
      </div>

      {/* Body remains the same with minor adjustments if necessary */}


      {/* Divider */}
      <div className="h-px w-full border-b border-[#E9EDF7]" />

      {/* Body */}
      <div className="flex flex-col gap-6">
        {records.map((record) => (
          <div
            key={record.id}
            className="border-b border-[#F3F4F6] pb-4 cursor-pointer"
            onClick={() => router.push(`/dashboard/purchase/invoice/${record.id}`)}
          >
            <div className={`grid w-full items-center gap-6 text-[14px] ${PURCHASE_GRID_TEMPLATE}`}>
              <div className="flex flex-col gap-[2px] font-semibold leading-6 text-[#1E293B]">
                <span>{record.date}</span>
                <span className="text-[12px] text-[#9CA3AF]">{record.time}</span>
              </div>
              <div className="flex items-center justify-start">
                <div className="flex flex-col gap-1">
                  <Link
                    href={`/dashboard/purchase/invoice/${record.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="font-bold leading-6 text-[#1E293B] hover:text-[#4F46E5] transition-colors"
                  >
                    {record.billNumber}
                  </Link>
                  <div
                    className={`flex h-5 w-fit items-center justify-center rounded-full border px-2 text-[11px] font-medium leading-5 ${getStatusPillClasses(
                      record.status
                    )}`}
                  >
                    {record.status}
                  </div>
                </div>
              </div>
              <div className="flex flex-col gap-[2px] font-semibold leading-6 text-[#1E293B]">
                <span>{record.vendorName}</span>
                <span className="text-[12px] text-[#9CA3AF]">{record.vendorPhone}</span>
              </div>
              <div className="flex items-center justify-center">
                <div
                  className={`flex h-6 w-fit items-center justify-center rounded-full border px-2 text-[12px] font-medium leading-6 ${record.paymentStatus === 'Paid'
                    ? 'border-[#10B981]/60 bg-[rgba(16,185,129,0.1)] text-[#10B981]'
                    : record.paymentStatus === 'Partial'
                      ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]'
                      : 'border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]'
                    }`}
                >
                  {record.paymentStatus}
                </div>
              </div>
              <div className="flex items-center justify-center font-bold leading-6 text-[#1E293B]">
                {record.total}
              </div>
              <div className={`flex items-center justify-center font-bold leading-6 ${Number(String(record.balanceDue ?? 0).replace(/[^0-9.-]/g, "")) > 0 ? "text-[#DC2626]" : "text-[#94A3B8]"}`}>
                {record.balanceDue}
              </div>
              <div className="flex items-center justify-end gap-4 text-black">
                <Link
                  href={`/dashboard/purchase/invoice/${record.id}`}
                  onClick={(e) => e.stopPropagation()}
                  className="p-1 hover:text-[#111827]"
                  aria-label="View"
                >
                  <Eye size={18} />
                </Link>
                <Link
                  href={`/dashboard/purchase/invoice/${record.id}?edit=true`}
                  onClick={(e) => e.stopPropagation()}
                  className="p-1 hover:text-[#111827]"
                  aria-label="Edit"
                >
                  <Pencil size={18} />
                </Link>
                <button
                  className="p-1 hover:text-[#111827] disabled:opacity-50"
                  aria-label="Print"
                  disabled={!!printingInvoiceId}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onPrint) {
                      onPrint(record.id);
                    } else {
                      window.print();
                    }
                  }}
                >
                  {printingInvoiceId === record.id ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <Printer size={18} />
                  )}
                </button>
                <button
                  className="p-1 hover:text-[#4F46E5]"
                  aria-label="Delete"
                  onClick={(e) => {
                    e.stopPropagation();
                    console.log('Delete', record.id);
                  }}
                >
                  <Image src="/trash.svg" alt="Delete" width={18} height={18} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
    </>
  );
}