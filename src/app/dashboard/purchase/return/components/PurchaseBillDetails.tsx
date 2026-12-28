'use client';


import React from 'react';
import { BillDetails as BillDetailsType } from '../types/purchaseReturnTypes';

interface PurchaseBillDetailsProps {
  bill: BillDetailsType;
  onCreateReturn: () => void;
}

export default function PurchaseBillDetails({ bill, onCreateReturn }: PurchaseBillDetailsProps) {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  return (
    <div className="flex flex-col gap-[26px]" style={{ width: '1026px' }}>
      {/* Frame 115: width 1026px, height 100px, gap 26px */}
      <div className="flex flex-col gap-[26px]">
        {/* Frame 114: width 1026px, height 100px, gap 19px */}
        <div className="flex flex-col gap-[19px]">
          {/* Header: width 1026px, height 30px, gap 6px */}
          <div className="flex flex-col gap-[6px]">
            {/* Titles - Using CSS Grid for proper alignment */}
            <div className="grid grid-cols-[1fr_1fr_1fr_1fr_1fr_150px] gap-4 items-center px-[4.5px]">
              <div className="flex flex-row items-center gap-[7px]">
                <span className="text-[#94A3B8] font-medium text-sm leading-6 -tracking-[0.28px]">
                  Date & Time
                </span>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="cursor-pointer">
                  <path d="M6 9L12 15L18 9" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <div className="flex flex-row items-center gap-[7px]">
                <span className="text-[#94A3B8] font-medium text-sm leading-6 -tracking-[0.28px]">
                  Invoice#
                </span>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="cursor-pointer">
                  <path d="M6 9L12 15L18 9" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <div className="flex flex-row items-center gap-[7px]">
                <span className="text-[#94A3B8] font-medium text-sm leading-6 -tracking-[0.28px]">
                  Vendor Name
                </span>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="cursor-pointer">
                  <path d="M6 9L12 15L18 9" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <span className="text-[#94A3B8] font-medium text-sm leading-6 -tracking-[0.28px]">
                Phone Number
              </span>
              <div className="flex flex-row justify-end items-center">
                <span className="text-[#94A3B8] font-medium text-sm leading-6 -tracking-[0.28px]">
                  Total
                </span>
              </div>
              <div className="flex flex-row justify-end items-center pr-4">
                <span className="text-[#94A3B8] font-medium text-sm leading-6 -tracking-[0.28px]">
                  Action
                </span>
              </div>
            </div>
            {/* Separator - width 1018px */}
            <div className="h-0 border border-[#E9EDF7]" style={{ width: '1018px' }}></div>
          </div>

          {/* Content 1: Using CSS Grid for proper alignment with header */}
          <div className="grid grid-cols-[1fr_1fr_1fr_1fr_1fr_150px] gap-4 items-center px-[4.5px]">
            {/* Date & Time */}
            <div>
              <span className="text-[#1E293B] font-medium text-sm leading-6 -tracking-[0.28px]">
                {bill.date}
              </span>
            </div>
            {/* Invoice Number */}
            <div>
              <span className="text-[#1E293B] font-bold text-sm leading-6 -tracking-[0.28px]">
                {bill.invoiceNumber}
              </span>
            </div>
            {/* Vendor Name */}
            <div>
              <span className="text-[#1E293B] font-bold text-sm leading-6 -tracking-[0.28px]">
                {bill.vendorName}
              </span>
            </div>
            {/* Phone Number */}
            <div>
              <span className="text-[#1E293B] font-bold text-sm leading-6 -tracking-[0.28px]">
                {bill.vendorPhone}
              </span>
            </div>
            {/* Total */}
            <div className="flex justify-end">
              <span className="text-[#1E293B] font-bold text-sm leading-6 -tracking-[0.28px]">
                ₹{formatCurrency(bill.amount)}
              </span>
            </div>
            {/* Action - Create Return button */}
            <div className="flex justify-end pr-4">
              <button
                onClick={onCreateReturn}
                className="flex justify-center items-center px-4 py-1 gap-[10px] bg-[#4F46E5] rounded-[19px] hover:bg-[#4338CA] transition-colors"
                style={{ width: '121px', height: '32px' }}
              >
                <span className="text-white font-medium text-sm leading-6 -tracking-[0.28px]">
                  Create Return
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
