'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { BarChart3, Edit, Trash2, ArrowDownUp } from 'lucide-react';
import type { CustomerRecord } from '../types/customerTypes';
import MobileListCard from "@/components/MobileListCard";

interface CustomersTableProps {
  customers: CustomerRecord[];
  emptyMessage?: string;
  onReportClick?: (customer: CustomerRecord) => void;
  onDeleteClick?: (customer: CustomerRecord) => void;
}

const GRID_TEMPLATE = 'grid-cols-[0.9fr_1.3fr_1fr_1.1fr_1.1fr_1.1fr_0.8fr]';

export function CustomersTable({ customers, emptyMessage, onReportClick, onDeleteClick }: CustomersTableProps) {
  const router = useRouter();

  const handleEditClick = (customer: CustomerRecord, e: React.MouseEvent) => {
    e.stopPropagation();
    router.push(`/dashboard/customer?id=${customer.id}`);
  };

  const handleRowClick = (customer: CustomerRecord) => {
    router.push(`/dashboard/customer?id=${customer.id}`);
  };

  if (customers.length === 0 && emptyMessage) {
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
      {customers.map((customer) => (
        <MobileListCard
          key={customer.id}
          onClick={() => handleRowClick(customer)}
          title={customer.customerName}
          subtitle={[customer.phone, customer.customerId].filter(Boolean).join(" · ")}
          amount={customer.totalPurchaseAmount}
          details={[
            { label: "Purchases", value: customer.purchaseCount },
            { label: "Last purchase", value: customer.lastPurchaseDate },
          ]}
          actions={
            <>
              <button type="button" aria-label="View Report" className="flex h-11 w-11 items-center justify-center disabled:opacity-50" onClick={() => onReportClick?.(customer)}>
                <BarChart3 size={18} />
              </button>
              <button type="button" aria-label="Delete" className="flex h-11 w-11 items-center justify-center disabled:opacity-50" onClick={() => onDeleteClick?.(customer)}>
                <Trash2 size={18} />
              </button>
            </>
          }
        />
      ))}
    </div>

    {/* Tablets and desktop */}
    <div className="hidden md:flex flex-col gap-6">
      {/* Header */}
      <div
        className={`grid w-full items-center gap-6 text-[14px] font-medium text-[#94A3B8] tracking-[-0.02em] leading-[16px] ${GRID_TEMPLATE}`}
      >
        <div className="flex items-center justify-start text-left">Customer ID</div>
        <div className="flex items-center justify-start text-left">Customer Details</div>
        <div className="flex items-center justify-center text-center">
          <div className="flex items-center gap-2">
            <span>No of Purchases</span>
            <ArrowDownUp size={14} className="text-[#94A3B8]" />
          </div>
        </div>
        <div className="flex items-center justify-center text-center">
          <div className="flex items-center gap-2">
            <span>Total Pur. Amount</span>
            <ArrowDownUp size={14} className="text-[#94A3B8]" />
          </div>
        </div>
        <div className="flex items-center justify-center text-center">
          <div className="flex items-center gap-2">
            <span>Last purchase amount</span>
            <ArrowDownUp size={14} className="text-[#94A3B8]" />
          </div>
        </div>
        <div className="flex items-center justify-center text-center">
          <div className="flex items-center gap-2">
            <span>Last purchase date</span>
            <ArrowDownUp size={14} className="text-[#94A3B8]" />
          </div>
        </div>
        <div className="flex items-center justify-end text-right">Action</div>
      </div>

      {/* Divider */}
      <div className="h-px w-full border-b border-[#E9EDF7]" />

      {/* Body */}
      <div className="flex flex-col gap-6">
        {customers.map((customer) => (
          <div 
            key={customer.id} 
            className="border-b border-[#F3F4F6] pb-4 cursor-pointer hover:bg-gray-50 transition-colors rounded-lg p-2 -m-2"
            onClick={() => handleRowClick(customer)}
          >
              <div className={`grid w-full items-center gap-6 text-[14px] ${GRID_TEMPLATE}`}>
                <div className="flex items-center justify-start font-bold leading-6 text-[#1E293B]">
                  {customer.customerId}
                </div>
              <div className="flex flex-col gap-[2px] font-semibold leading-6 text-[#1E293B]">
                <span>{customer.customerName}</span>
                <span className="text-[12px] text-[#9CA3AF]">{customer.phone}</span>
              </div>
                <div className="flex items-center justify-center font-bold leading-6 text-[#1E293B]">
                  {customer.purchaseCount}
                </div>
                <div className="flex items-center justify-center font-bold leading-6 text-[#1E293B]">
                  {customer.totalPurchaseAmount}
                </div>
                <div className="flex items-center justify-center font-bold leading-6 text-[#1E293B]">
                  {customer.lastPurchaseAmount}
                </div>
                <div className="flex items-center justify-center font-semibold leading-6 text-[#1E293B]">
                  {customer.lastPurchaseDate}
                </div>
              <div className="flex items-center justify-end gap-4 text-black">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onReportClick?.(customer);
                  }}
                  className="p-1 hover:text-[#111827] transition-colors"
                  aria-label="View Report"
                >
                  <BarChart3 size={18} />
                </button>
                <button 
                  onClick={(e) => handleEditClick(customer, e)}
                  className="p-1 hover:text-[#111827] transition-colors" 
                  aria-label="Edit"
                >
                  <Edit size={18} />
                </button>
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteClick?.(customer);
                  }}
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
    </>
  );
}

