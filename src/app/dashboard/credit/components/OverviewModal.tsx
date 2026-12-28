"use client";

import React from 'react';

interface OverviewModalProps {
  open: boolean;
  onClose: () => void;
  row?: {
    id: string;
    name: string;
    phone?: string;
    totalAmount: number;
    paidAmount: number;
    pendingAmount: number;
  };
}

export const OverviewModal: React.FC<OverviewModalProps> = ({ open, onClose, row }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black opacity-30" onClick={onClose}></div>
      <div className="relative bg-white rounded-lg p-6 w-[min(900px,95%)] shadow-lg z-10">
        <div className="flex items-start justify-between">
          <h3 className="text-lg font-semibold">Overview - {row?.name}</h3>
          <button className="text-gray-500" onClick={onClose}>Close</button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4">
          <div>
            <div className="text-sm text-[#64748B]">ID</div>
            <div className="font-semibold">{row?.id}</div>
          </div>
          <div>
            <div className="text-sm text-[#64748B]">Phone</div>
            <div className="font-semibold">{row?.phone ?? '-'}</div>
          </div>
          <div>
            <div className="text-sm text-[#64748B]">Total</div>
            <div className="font-semibold">₹{row?.totalAmount.toFixed(2)}</div>
          </div>
          <div>
            <div className="text-sm text-[#64748B]">Pending</div>
            <div className="font-semibold">₹{row?.pendingAmount.toFixed(2)}</div>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button className="px-4 py-2 rounded bg-gray-100" onClick={onClose}>Cancel</button>
          <button className="px-4 py-2 rounded bg-[#4F46E5] text-white">Close Credit</button>
        </div>
      </div>
    </div>
  );
};

export default OverviewModal;
