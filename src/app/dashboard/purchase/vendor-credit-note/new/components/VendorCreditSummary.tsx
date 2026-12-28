'use client';

import React, { useState } from 'react';
import { VendorCreditItem } from './VendorCreditItemsTable';

interface VendorCreditSummaryProps {
    items: VendorCreditItem[];
    subTotal: number;
    discountPercent: number;
    onDiscountPercentChange: (percent: number) => void;
    adjustment: number;
    onAdjustmentChange: (val: number) => void;
    totalAmount: number;
    returnMode?: 'refund' | 'moveToAccount';
}

export function VendorCreditSummary({
    items,
    subTotal,
    discountPercent,
    onDiscountPercentChange,
    adjustment,
    onAdjustmentChange,
    totalAmount,
    returnMode = 'moveToAccount'
}: VendorCreditSummaryProps) {
    const [discountType, setDiscountType] = useState<'percent' | 'amount'>('percent');
    const [adjustmentType, setAdjustmentType] = useState<'percent' | 'amount'>('amount');

    // Total Tax Amount for display
    const totalTaxAmount = items.reduce((sum, item) => sum + ((item.amount * item.taxPercent) / 100), 0);

    return (
        <div className="flex flex-col gap-[11px] w-[483px]" style={{ fontFamily: "DM Sans" }}>
            <style jsx>{`
                input[type='number']::-webkit-inner-spin-button,
                input[type='number']::-webkit-outer-spin-button {
                    -webkit-appearance: none;
                    margin: 0;
                }
                input[type='number'] {
                    -moz-appearance: textfield;
                }
            `}</style>

            {/* Sub Total */}
            <div className="h-10 flex items-center justify-between">
                <span className="text-[#000000] font-medium text-base">Sub total</span>
                <span className="text-[#000000] font-medium text-xl" style={{ fontFamily: 'Inter' }}>
                    ₹ {subTotal.toFixed(2)}
                </span>
            </div>

            {/* Adjusted Section matching Purchase "After Tax" background */}
            <div className="bg-[rgba(148,163,184,0.02)] border border-[rgba(148,163,184,0.6)] rounded-2xl p-[22px_20px] flex flex-col gap-3">

                {/* Discount Row */}
                <div className="flex items-center justify-between gap-[5px]">
                    <span className="text-[#000000] font-medium text-base">Discount</span>
                    <div className="w-[222px] h-10 bg-[rgba(217,217,217,0.16)] rounded-xl relative flex items-center">
                        <input
                            type="number"
                            placeholder="0"
                            value={discountPercent || ''}
                            onChange={(e) => onDiscountPercentChange(parseFloat(e.target.value) || 0)}
                            className="flex-1 bg-transparent outline-none px-4 text-sm text-[#000000]"
                            style={{ fontFamily: 'Inter' }}
                        />
                        <div className="absolute right-0 flex h-full">
                            <button
                                type="button"
                                onClick={() => setDiscountType('percent')}
                                className={`w-[38px] h-[36px] my-auto border-l border-[#F6F7FB] flex items-center justify-center cursor-pointer ${discountType === 'percent' ? 'bg-[#1E293B]' : 'bg-[rgba(217,217,217,0.3)]'}`}
                            >
                                <span className={`font-semibold text-base ${discountType === 'percent' ? 'text-white' : 'text-[#94A3B8]'}`}>%</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setDiscountType('amount')}
                                className={`w-[38px] h-[36px] my-auto rounded-r-[10px] flex items-center justify-center cursor-pointer ${discountType === 'amount' ? 'bg-[#1E293B]' : 'bg-[rgba(217,217,217,0.3)]'}`}
                            >
                                <span style={{ fontFamily: 'Inter' }} className={`font-normal text-base ${discountType === 'amount' ? 'text-white' : 'text-[#94A3B8]'}`}>₹</span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* Tax Amount Display Row */}
                <div className="flex items-center justify-between gap-[5px]">
                    <span className="text-[#0F172A] font-semibold text-base">Tax Amount</span>
                    <div className="w-[222px] h-10 bg-[rgba(217,217,217,0.16)] rounded-xl px-4 flex items-center justify-end">
                        <span className="text-[#1E293B] text-sm font-bold" style={{ fontFamily: 'Inter' }}>
                            ₹ {totalTaxAmount.toFixed(2)}
                        </span>
                    </div>
                </div>

                {/* Adjustment Row */}
                <div className="flex items-center justify-between gap-[5px]">
                    <span className="text-[#000000] font-medium text-base">Adjustment</span>
                    <div className="w-[222px] h-10 bg-[rgba(217,217,217,0.16)] rounded-xl relative flex items-center">
                        <input
                            type="number"
                            placeholder="0.00"
                            value={adjustment || ''}
                            onChange={(e) => onAdjustmentChange(parseFloat(e.target.value) || 0)}
                            className="flex-1 bg-transparent outline-none px-4 text-sm text-[#000000]"
                            style={{ fontFamily: 'Inter' }}
                        />
                        <div className="absolute right-0 flex h-full">
                            <button
                                type="button"
                                onClick={() => setAdjustmentType('percent')}
                                className={`w-[38px] h-[36px] my-auto border-l border-[#F6F7FB] flex items-center justify-center cursor-pointer ${adjustmentType === 'percent' ? 'bg-[#1E293B]' : 'bg-[rgba(217,217,217,0.3)]'}`}
                            >
                                <span className={`font-semibold text-base ${adjustmentType === 'percent' ? 'text-white' : 'text-[#94A3B8]'}`}>%</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setAdjustmentType('amount')}
                                className={`w-[38px] h-[36px] my-auto rounded-r-[10px] flex items-center justify-center cursor-pointer ${adjustmentType === 'amount' ? 'bg-[#1E293B]' : 'bg-[rgba(217,217,217,0.3)]'}`}
                            >
                                <span style={{ fontFamily: 'Inter' }} className={`font-normal text-base ${adjustmentType === 'amount' ? 'text-white' : 'text-[#94A3B8]'}`}>₹</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Divider */}
            <div className="w-full h-0 border-t-[0.8px] border-[#94A3B8] my-2" />

            {/* Total Amount */}
            <div className="h-10 flex items-center justify-between">
                <span className="text-[#0F172A] font-medium text-base">
                    {returnMode === 'refund' ? 'Total Refund Amount' : 'Total Amount'}
                </span>
                <span className="text-[#1E293B] font-bold text-4xl leading-6" style={{ fontFamily: 'Inter' }}>
                    ₹ {totalAmount.toFixed(2)}
                </span>
            </div>
        </div>
    );
}
