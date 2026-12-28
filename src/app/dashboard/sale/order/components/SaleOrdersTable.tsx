'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowDownUp, FileText, Edit, Trash2 } from 'lucide-react';
import type { SaleOrderRecord } from '../types/saleOrderTypes';

interface SaleOrdersTableProps {
  orders: SaleOrderRecord[];
  emptyMessage?: string;
  onConvertToSale?: (order: SaleOrderRecord) => void;
  onViewBill?: (order: SaleOrderRecord) => void;
  onDelete?: (order: SaleOrderRecord) => void;
  convertingOrderId?: string;
}

export const GRID_TEMPLATE = 'grid-cols-[1.2fr_1fr_1.3fr_1fr_1.5fr]';

export function SaleOrdersTable({
  orders,
  emptyMessage,
  onConvertToSale,
  onViewBill,
  onDelete,
  convertingOrderId,
}: SaleOrdersTableProps) {
  if (orders.length === 0 && emptyMessage) {
    return (
      <div className="rounded-[16px] border border-dashed border-[#E5E7EB] py-10 text-center text-sm text-[#9CA3AF]">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 overflow-x-auto">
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
            <span>Order number</span>
            <ArrowDownUp size={14} className="text-[#94A3B8]" />
          </div>
        </div>
        <div className="flex items-center justify-start text-left">Customer Details</div>
        <div className="flex items-center justify-center text-center">
          <div className="flex items-center gap-2">
            <span>Total Amount</span>
            <ArrowDownUp size={14} className="text-[#94A3B8]" />
          </div>
        </div>
        <div className="flex items-center justify-end text-right">Action</div>
      </div>

      {/* Divider */}
      <div className="h-px w-full border-b border-[#E9EDF7]" />

      {/* Body */}
      <div className="flex flex-col gap-4">
        {orders.map((order) => (
          <div key={order.id} className="border-b border-[#F3F4F6] pb-2">
            <div className={`grid w-full items-center gap-6 text-[14px] py-2 ${GRID_TEMPLATE}`}>
              <div className="flex flex-col gap-[2px] font-semibold leading-5 text-[#1E293B]">
                <span>{order.date}</span>
                <span className="text-[12px] text-[#9CA3AF]">{order.time}</span>
              </div>
              <div className="flex items-center justify-start">
                <div className="flex flex-col gap-[2px]">
                  <Link
                    href={`/dashboard/sale/order/new?id=${order.id}`}
                    className="font-bold leading-5 text-[#1E293B] hover:text-[#4F46E5] transition-colors"
                  >
                    {order.orderNumber}
                  </Link>
                  {order.status?.toLowerCase() === "draft" && (
                    <div className="flex h-5 w-fit items-center justify-center rounded-full border border-[#F59E0B]/60 bg-[rgba(245,158,11,0.15)] px-2 text-[10px] font-medium leading-4 text-[#B45309]">
                      Draft
                    </div>
                  )}
                </div>
              </div>
              <div className="flex flex-col gap-[2px] font-semibold leading-5 text-[#1E293B]">
                <span>{order.customerName}</span>
                <span className="text-[12px] text-[#9CA3AF]">{order.customerPhone}</span>
              </div>
              <div className="flex items-center justify-center font-bold leading-5 text-[#1E293B]">
                {order.totalAmount}
              </div>
              <div className="flex items-center justify-end gap-3">
                <button
                  onClick={() => onConvertToSale?.(order)}
                  disabled={convertingOrderId === order.id}
                  className="inline-flex items-center justify-center rounded-[25px] bg-[#10B981] px-4 py-2 text-[10px] font-semibold leading-[13px] text-white hover:bg-[#10B981]/90 transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{
                    fontFamily: 'DM Sans',
                  }}
                >
                  {convertingOrderId === order.id ? (
                    <span className="flex items-center gap-2">
                      <svg
                        className="animate-spin h-3 w-3 text-white"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        ></circle>
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        ></path>
                      </svg>
                      Converting...
                    </span>
                  ) : (
                    "Convert to sale"
                  )}
                </button>
                <button
                  onClick={() => onViewBill?.(order)}
                  className="p-1 hover:text-[#111827] transition-colors"
                  aria-label="View Bill"
                >
                  <FileText size={18} />
                </button>
                <Link
                  href={`/dashboard/sale/order/new?id=${order.id}`}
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
  );
}

