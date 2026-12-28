'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowDownUp, FileText, Edit, Trash2, Loader2 } from 'lucide-react';
import type { PurchaseOrderRecord } from '../types/purchaseOrderTypes';

interface PurchaseOrdersTableProps {
  orders: PurchaseOrderRecord[];
  emptyMessage?: string;
  onConvertToPurchase?: (order: PurchaseOrderRecord) => void;
  onViewBill?: (order: PurchaseOrderRecord) => void;
  onDelete?: (order: PurchaseOrderRecord) => void;
  viewingOrderId?: string | null;
}

// Grid template for 6 columns: Date & Time, Quote number, Vendor Details, Status, Total Amount, Action
export const GRID_TEMPLATE = 'grid-cols-[1.3fr_1.1fr_1.5fr_1fr_1.2fr_210px]';

export function PurchaseOrdersTable({
  orders,
  emptyMessage,
  onConvertToPurchase,
  onViewBill,
  onDelete,
  viewingOrderId = null,
}: PurchaseOrdersTableProps) {
  if (orders.length === 0 && emptyMessage) {
    return (
      <div className="rounded-[16px] border border-dashed border-[#E5E7EB] py-10 text-center text-sm text-[#9CA3AF]">
        {emptyMessage}
      </div>
    );
  }
  return (
    <div className="w-full overflow-x-auto pb-4">
      <div className="min-w-[950px] flex flex-col gap-6">
        {/* Header */}
        <div
          className={`grid w-full items-center gap-6 text-[14px] font-medium text-[#94A3B8] tracking-[-0.02em] leading-[16px] ${GRID_TEMPLATE}`}
        >
          <div className="flex items-center justify-start text-left">
            <div className="flex items-center gap-2">
              <span>Date & Time</span>
              <ArrowDownUp size={14} className="text-[#94A3B8]" />
            </div>
          </div>
          <div className="flex items-center justify-start text-left">
            <div className="flex items-center gap-2">
              <span>Quote number</span>
              <ArrowDownUp size={14} className="text-[#94A3B8]" />
            </div>
          </div>
          <div className="flex items-center justify-start text-left">Vendor Details</div>
          <div className="flex items-center justify-start text-left">Status</div>
          <div className="flex items-center justify-center text-center">
            <div className="flex items-center gap-2">
              <span>Total Amount</span>
              <ArrowDownUp size={14} className="text-[#94A3B8]" />
            </div>
          </div>
          <div className="flex items-center justify-center text-center">Action</div>
        </div>

        {/* Divider */}
        <div className="h-px border-b border-[#E9EDF7]" />

        {/* Body */}
        <div className="flex flex-col gap-4">
          {orders.map((order) => (
            <div key={order.id} className="border-b border-[#F3F4F6] pb-2">
              <div className={`grid w-full items-center gap-6 text-[14px] py-1 ${GRID_TEMPLATE}`}>
                <div className="flex flex-col gap-[2px] font-semibold leading-5 text-[#1E293B]">
                  <span>{order.date}</span>
                  <span className="text-[12px] text-[#9CA3AF]">{order.time}</span>
                </div>
                <div className="flex items-center justify-start">
                  <Link
                    href={`/dashboard/purchase/order/new?id=${order.id}`}
                    className="font-bold leading-5 text-[#1E293B] hover:text-[#4F46E5] transition-colors"
                  >
                    {order.quoteNumber}
                  </Link>
                </div>
                <div className="flex flex-col gap-[2px] font-semibold leading-5 text-[#1E293B]">
                  <span>{order.vendorName}</span>
                  <span className="text-[12px] text-[#9CA3AF]">{order.vendorPhone}</span>
                </div>
                <div className="flex items-center justify-start">
                  <span
                    className={`px-3 py-1 text-[11px] font-medium rounded-full capitalize whitespace-nowrap ${order.status === 'draft'
                      ? 'bg-gray-100 text-gray-700'
                      : order.status === 'confirmed'
                        ? 'bg-blue-100 text-blue-700'
                        : order.status === 'converted'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-gray-50 text-gray-500'
                      }`}
                  >
                    {order.status}
                  </span>
                </div>
                <div className="flex items-center justify-center font-bold leading-5 text-[#1E293B]">
                  {order.totalAmount}
                </div>
                <div className="flex items-center justify-end gap-2 pr-2">
                  {order.status !== 'converted' && (
                    <button
                      onClick={() => onConvertToPurchase?.(order)}
                      className="inline-flex items-center justify-center rounded-[25px] bg-[#10B981] px-3 py-[6px] text-[#ffffff] text-[10px] font-semibold tracking-wide hover:bg-[#10B981]/90 transition-colors whitespace-nowrap"
                      style={{
                        fontFamily: 'DM Sans',
                      }}
                    >
                      Convert to Purchase
                    </button>
                  )}
                  <button
                    onClick={() => onViewBill?.(order)}
                    className="p-1 hover:text-[#111827] transition-colors disabled:opacity-50"
                    aria-label="View Bill"
                    disabled={viewingOrderId === order.id}
                  >
                    {viewingOrderId === order.id ? (
                      <Loader2 size={18} className="animate-spin text-[#4F46E5]" />
                    ) : (
                      <FileText size={18} />
                    )}
                  </button>
                  <Link
                    href={`/dashboard/purchase/order/new?id=${order.id}`}
                    className="p-1 hover:text-[#111827] transition-colors"
                    aria-label="Edit"
                  >
                    <Edit size={18} />
                  </Link>
                  <button
                    onClick={() => onDelete?.(order)}
                    className="p-1 hover:text-[#111827] transition-colors"
                    aria-label="Delete"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
