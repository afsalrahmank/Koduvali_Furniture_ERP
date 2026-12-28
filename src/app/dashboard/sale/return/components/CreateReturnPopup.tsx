"use client";

import React, { useState } from "react";
import Image from "next/image";
import { BillDetails, InvoiceItem } from "../types/returnTypes";
import { Minus, Plus, Search } from "lucide-react";

interface CreateReturnPopupProps {
  bill: BillDetails;
  onClose: () => void;
  onSave: () => void;
}

// Dummy items for the invoice - can be removed now as we use bill.items
// const dummyItems: InvoiceItem[] = ...

export default function CreateReturnPopup({
  bill,
  onClose,
  onSave,
}: CreateReturnPopupProps) {
  const [items, setItems] = useState<InvoiceItem[]>(bill.items || []);
  const [searchQuery, setSearchQuery] = useState("");

  const handleQuantityChange = (id: string, change: number) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const newQty = Math.max(
            0,
            Math.min(item.originalQty, item.returnQuantity + change)
          );
          return { ...item, returnQuantity: newQty };
        }
        return item;
      })
    );
  };

  const handleReasonChange = (id: string, reason: string) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          return { ...item, reason };
        }
        return item;
      })
    );
  };

  const totalRefundAmount = items.reduce(
    (sum, item) => sum + item.returnQuantity * item.sRate,
    0
  );

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  return (
    <div className="fixed inset-0 bg-transparent backdrop-blur-sm flex items-center justify-center z-50">
      {/* Frame 355 */}
      <div className="relative bg-white rounded-[50px] w-[1107px] h-[704px] flex flex-col p-10 overflow-hidden shadow-2xl">
        {/* Header Section */}
        <div className="flex flex-row gap-6 items-start mb-8">
          {/* Customer Card */}
          <div className="flex flex-row items-center gap-6 bg-white rounded-2xl p-4 border-l-[8px] border-[#4F46E5] shadow-sm min-w-[346px]">
            {/* Icon Container */}
            <div className="relative w-[98px] h-[99px] flex-shrink-0">
              <Image
                src="/customerDetailsIcon.svg"
                alt="Customer Details"
                width={98}
                height={99}
                className="w-full h-full"
              />
            </div>

            {/* Text Info */}
            <div className="flex flex-col gap-2">
              <h3 className="font-['Inter'] font-semibold text-[23px] leading-8 tracking-[-0.01em] text-[#1E293B]">
                {bill.customerName}
              </h3>
              <p className="font-['DM_Sans'] font-medium text-base leading-6 tracking-[-0.02em] text-[#64748B]">
                {bill.customerPhone}
              </p>
              <div className="flex flex-row items-center gap-2">
                <p className="font-['DM_Sans'] font-medium text-sm leading-6 tracking-[-0.02em] text-[#64748B]">
                  Purchased on {bill.date.split(",")[0]}
                </p>
                <div className="flex items-center justify-center px-2 py-1 bg-[#EEF2FF] rounded-xl">
                  <span className="font-['DM_Sans'] font-medium text-xs text-[#4F46E5]">
                    7 days ago
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative w-full h-[48px] mb-6">
          <div className="absolute inset-0 bg-[rgba(148,163,184,0.1)] rounded-xl"></div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search product code or name"
            className="absolute inset-0 w-full h-full bg-transparent px-12 text-[#0F172A] placeholder-[#94A3B8] font-['DM_Sans'] text-sm focus:outline-none"
          />
          <Search className="absolute left-5 top-3.5 w-[18px] h-[18px] text-[#64748B]" />
        </div>

        {/* Table Header */}
        <div className="w-full flex flex-col gap-6">
          <div className="hidden md:grid grid-cols-[110px_140px_130px_90px_150px_70px_70px_1fr] gap-4 px-4 items-end mb-2 min-w-[1000px]">
            <span className="text-[#94A3B8] font-['DM_Sans'] font-medium text-sm">
              Product Code
            </span>
            <span className="text-[#94A3B8] font-['DM_Sans'] font-medium text-sm">
              Product Name
            </span>
            <span className="text-[#94A3B8] font-['DM_Sans'] font-medium text-sm">
              Barcode
            </span>
            <span className="text-[#94A3B8] font-['DM_Sans'] font-medium text-sm">
              Original Qty
            </span>
            <span className="text-[#94A3B8] font-['DM_Sans'] font-medium text-sm">
              Return Quantity
            </span>
            <span className="text-[#94A3B8] font-['DM_Sans'] font-medium text-sm">
              S.Rate
            </span>
            <span className="text-[#94A3B8] font-['DM_Sans'] font-medium text-sm">
              Rate
            </span>
            <span className="text-[#94A3B8] font-['DM_Sans'] font-medium text-sm">
              Reason
            </span>
          </div>
          <div className="w-full h-[1px] bg-[#E9EDF7]"></div>
        </div>

        {/* Table Body */}
        <div className="flex-1 mt-4 overflow-y-auto">
          <div className="overflow-x-auto md:overflow-x-hidden">
            {items.map((item) => (
              <div
                key={item.id}
                className="grid grid-cols-[110px_140px_130px_90px_150px_70px_70px_1fr] gap-4 px-4 items-center py-3 border-b border-[#E9EDF7]/50 hover:bg-gray-50 transition-colors min-w-[1000px]"
              >
                <span className="text-[#1E293B] font-['DM_Sans'] font-semibold text-sm">
                  {item.productCode}
                </span>
                <span className="text-[#1E293B] font-['DM_Sans'] font-bold text-sm">
                  {item.productName}
                </span>
                <span className="text-[#1E293B] font-['DM_Sans'] font-semibold text-sm">
                  {item.barcode}
                </span>
                <span className="text-[#1E293B] font-['DM_Sans'] font-bold text-sm pl-4">
                  {item.originalQty}
                </span>

                {/* Return Quantity Control */}
                <div className="flex flex-row items-center gap-2">
                  <button
                    onClick={() => handleQuantityChange(item.id, -1)}
                    className="w-8 h-8 bg-[#1E293B] rounded flex items-center justify-center hover:bg-black transition-colors"
                  >
                    <Minus className="text-white w-4 h-4" />
                  </button>
                  <div className="w-10 h-8 bg-[rgba(217,217,217,0.16)] rounded flex items-center justify-center">
                    <span className="text-[#0F172A] font-medium">
                      {item.returnQuantity}
                    </span>
                  </div>
                  <button
                    onClick={() => handleQuantityChange(item.id, 1)}
                    className="w-8 h-8 bg-[#1E293B] rounded flex items-center justify-center hover:bg-black transition-colors"
                  >
                    <Plus className="text-white w-4 h-4" />
                  </button>
                </div>

                <span className="text-[#1E293B] font-['DM_Sans'] font-bold text-sm">
                  {item.sRate}
                </span>
                <span className="text-[#1E293B] font-['DM_Sans'] font-bold text-sm">
                  {item.rate}
                </span>

                {/* Reason Input */}
                <div className="relative">
                  <input
                    type="text"
                    value={item.reason}
                    onChange={(e) =>
                      handleReasonChange(item.id, e.target.value)
                    }
                    placeholder="Reason (Optional)"
                    className="w-full h-8 bg-[rgba(217,217,217,0.16)] rounded-lg px-3 text-sm text-[#1E293B] placeholder-[#94A3B8] focus:outline-none focus:ring-1 focus:ring-[#4F46E5]"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer Actions (Total above buttons) */}
        <div className="absolute bottom-10 left-10 right-10 flex flex-col gap-4 pt-6 border-t border-[#E9EDF7]">
          <div className="flex justify-end items-center gap-4">
            <span className="text-black font-['DM_Sans'] font-medium text-base">
              Total Refund Amount
            </span>
            <span className="text-[#1E293B] font-['Inter'] font-medium text-[32px]">
              ₹ {formatCurrency(totalRefundAmount)}
            </span>
          </div>
          <div className="flex justify-end items-center gap-4">
            <button
              onClick={onClose}
              className="px-8 py-2.5 bg-[rgba(148,163,184,0.2)] rounded-[27px] hover:bg-gray-300 transition-colors"
            >
              <span className="text-[#94A3B8] font-['DM_Sans'] font-semibold text-base">
                Cancel
              </span>
            </button>
            <button
              onClick={onSave}
              className="px-8 py-2.5 bg-[#4F46E5] rounded-[27px] hover:bg-[#4338CA] transition-colors"
            >
              <span className="text-[#F6F7FB] font-['DM_Sans'] font-semibold text-base">
                Save and Create Return
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
