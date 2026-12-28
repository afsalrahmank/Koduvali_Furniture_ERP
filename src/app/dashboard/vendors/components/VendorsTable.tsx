'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { FileText, Edit, Trash2 } from 'lucide-react';
import type { VendorRecord } from '../types/vendorTypes';

interface VendorsTableProps {
  vendors: VendorRecord[];
  emptyMessage?: string;
  onDeleteClick?: (vendor: VendorRecord) => void;
  onViewBillClick?: (vendor: VendorRecord) => void;
}

const GRID_TEMPLATE = 'grid-cols-[0.9fr_1.3fr_0.9fr_1fr_1.2fr_1fr_0.8fr]';

export function VendorsTable({ vendors, emptyMessage, onDeleteClick, onViewBillClick }: VendorsTableProps) {
  const router = useRouter();

  const handleRowClick = (vendorId: string) => {
    router.push(`/dashboard/vendor?id=${vendorId}`);
  };

  const handleEditClick = (vendorId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    router.push(`/dashboard/vendor?id=${vendorId}`);
  };

  if (vendors.length === 0 && emptyMessage) {
    return (
      <div className="rounded-[16px] border border-dashed border-[#E5E7EB] py-10 text-center text-sm text-[#9CA3AF]">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div
        className={`grid w-full items-center gap-6 text-[14px] font-medium text-[#94A3B8] tracking-[-0.02em] leading-[16px] ${GRID_TEMPLATE}`}
      >
        <div className="flex items-center justify-start text-left">Vendor Code</div>
        <div className="flex items-center justify-start text-left">Vendor Details</div>
        <div className="flex items-center justify-center text-center">No of Purchases</div>
        <div className="flex items-center justify-center text-center">Total Pur. Amount</div>
        <div className="flex items-center justify-center text-center">Pending Amount</div>
        <div className="flex items-center justify-center text-center">Created On</div>
        <div className="flex items-center justify-end text-right">Action</div>
      </div>

      {/* Divider */}
      <div className="h-px w-full border-b border-[#E9EDF7]" />

      {/* Body */}
      <div className="flex flex-col gap-6">
        {vendors.map((vendor) => {
          const phone = vendor.phone || '—';
          const transactions = vendor.transactionCount ?? '—';
          const amount = vendor.amount || '—';
          const balanceDue = vendor.balanceDue || '—';
          const date = vendor.date || '—';

          return (
            <div
              key={vendor.id}
              className="border-b border-[#F3F4F6] pb-4 cursor-pointer hover:bg-gray-50 transition-colors p-2 rounded-lg -m-2"
              onClick={() => handleRowClick(vendor.id)}
            >
              <div className={`grid w-full items-center gap-6 text-[14px] ${GRID_TEMPLATE}`}>
                <div className="flex items-center justify-start font-bold leading-6 text-[#1E293B]">
                  {vendor.vendorCode}
                </div>
                <div className="flex flex-col gap-[2px] font-semibold leading-6 text-[#1E293B]">
                  <span>{vendor.vendorName}</span>
                  <span className="text-[12px] text-[#9CA3AF]">{phone}</span>
                </div>
                <div className="flex items-center justify-center font-bold leading-6 text-[#1E293B]">
                  {transactions}
                </div>
                <div className="flex items-center justify-center font-bold leading-6 text-[#1E293B]">
                  {amount}
                </div>
                <div className={`flex items-center justify-center font-bold leading-6 ${Number(String(balanceDue ?? 0).replace(/[^0-9.-]/g, "")) > 0 ? "text-[#DC2626]" : "text-[#94A3B8]"}`}>
                  {balanceDue}
                </div>
                <div className="flex items-center justify-center font-semibold leading-6 text-[#1E293B]">
                  {date}
                </div>
                <div className="flex items-center justify-end gap-4 text-black">
                  <button
                    className="p-1 hover:text-[#111827]"
                    aria-label="View Bill"
                    onClick={(e) => {
                      e.stopPropagation();
                      onViewBillClick?.(vendor);
                    }}
                  >
                    <FileText size={18} />
                  </button>
                  <button
                    className="p-1 hover:text-[#111827]"
                    aria-label="Edit"
                    onClick={(e) => handleEditClick(vendor.id, e)}
                  >
                    <Edit size={18} />
                  </button>
                  <button
                    className="p-1 hover:text-[#111827]"
                    aria-label="Delete"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteClick?.(vendor);
                    }}
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

