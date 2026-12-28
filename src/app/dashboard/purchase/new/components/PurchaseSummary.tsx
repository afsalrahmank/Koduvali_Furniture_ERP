'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';

interface PurchaseSummaryProps {
  isTaxInclusive: boolean;
  onTaxInclusiveChange: (value: boolean) => void;
  beforeTaxDiscount1Percent: number;
  beforeTaxDiscount1Amount: number;
  onBeforeTaxDiscount1Change: (percent: number, amount: number) => void;
  beforeTaxDiscount2Percent: number;
  beforeTaxDiscount2Amount: number;
  onBeforeTaxDiscount2Change: (percent: number, amount: number) => void;
  beforeTaxAdjustment: number;
  onBeforeTaxAdjustmentChange: (value: number) => void;
  beforeTaxAddition: number;
  onBeforeTaxAdditionChange: (value: number) => void;
  afterTaxDiscount1Percent: number;
  afterTaxDiscount1Amount: number;
  onAfterTaxDiscount1Change: (percent: number, amount: number) => void;
  afterTaxDiscount2Percent: number;
  afterTaxDiscount2Amount: number;
  onAfterTaxDiscount2Change: (percent: number, amount: number) => void;
  afterTaxAdjustment: number;
  onAfterTaxAdjustmentChange: (value: number) => void;
  afterTaxAddition: number;
  onAfterTaxAdditionChange: (value: number) => void;
  gstPercent: number;
  onGstPercentChange: (value: number) => void;
  gstType: 'inState' | 'outState';
  onGstTypeChange: (value: 'inState' | 'outState') => void;
  freightAmount: number;
  onFreightAmountChange: (value: number) => void;
  subTotal: number;
  totalBaseAmount: number;
  beforeTaxTotal: number;
  totalBillAmount: number;
  settings?: {
    purchaseInvoiceShowBeforeTax?: boolean;
    purchaseInvoiceShowAfterTax?: boolean;
    purchaseInvoiceEnableFreightAmount?: boolean;
  } | null;
  disabled?: boolean;
}

const PurchaseSummaryBase: React.FC<PurchaseSummaryProps> = ({
  isTaxInclusive,
  onTaxInclusiveChange,
  beforeTaxDiscount1Percent,
  beforeTaxDiscount1Amount,
  onBeforeTaxDiscount1Change,
  beforeTaxDiscount2Percent,
  beforeTaxDiscount2Amount,
  onBeforeTaxDiscount2Change,
  beforeTaxAdjustment,
  onBeforeTaxAdjustmentChange,
  beforeTaxAddition,
  onBeforeTaxAdditionChange,
  afterTaxDiscount1Percent,
  afterTaxDiscount1Amount,
  onAfterTaxDiscount1Change,
  afterTaxDiscount2Percent,
  afterTaxDiscount2Amount,
  onAfterTaxDiscount2Change,
  afterTaxAdjustment,
  onAfterTaxAdjustmentChange,
  afterTaxAddition,
  onAfterTaxAdditionChange,
  gstPercent,
  onGstPercentChange,
  gstType,
  onGstTypeChange,
  freightAmount,
  onFreightAmountChange,
  subTotal,
  totalBaseAmount,
  beforeTaxTotal,
  totalBillAmount,
  settings,
  disabled = false,
}) => {
  // Toggle states for each field
  const [beforeDiscount1Type, setBeforeDiscount1Type] = useState<'percent' | 'amount'>('percent');
  const [beforeDiscount2Type, setBeforeDiscount2Type] = useState<'percent' | 'amount'>('percent');
  const [afterDiscount1Type, setAfterDiscount1Type] = useState<'percent' | 'amount'>('percent');
  const [afterDiscount2Type, setAfterDiscount2Type] = useState<'percent' | 'amount'>('percent');

  // Dropdown states
  const [gstDropdownOpen, setGstDropdownOpen] = useState(false);
  const [customGstInput, setCustomGstInput] = useState('');
  const gstDropdownRef = useRef<HTMLDivElement>(null);

  // GST options
  const gstOptions = [5, 12, 18, 28];

  // Click outside handler
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (gstDropdownRef.current && !gstDropdownRef.current.contains(event.target as Node)) {
        setGstDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Sync Before Tax Discount 1 Amount when Total Base changes (if in percent mode)
  useEffect(() => {
    if (beforeDiscount1Type === 'percent' && totalBaseAmount > 0) {
      const newAmount = (totalBaseAmount * beforeTaxDiscount1Percent) / 100;
      // Only update if difference is significant (floating point safety)
      if (Math.abs(newAmount - beforeTaxDiscount1Amount) > 0.01) {
        onBeforeTaxDiscount1Change(beforeTaxDiscount1Percent, newAmount);
      }
    }
  }, [totalBaseAmount, beforeTaxDiscount1Percent, beforeDiscount1Type, beforeTaxDiscount1Amount, onBeforeTaxDiscount1Change]);

  // Sync Before Tax Discount 2 Amount when Base changes (if in percent mode)
  // Base for Discount 2 is Total Base - Discount 1
  useEffect(() => {
    if (beforeDiscount2Type === 'percent') {
      const baseAmount = totalBaseAmount - beforeTaxDiscount1Amount;
      const newAmount = (baseAmount * beforeTaxDiscount2Percent) / 100;
      if (Math.abs(newAmount - beforeTaxDiscount2Amount) > 0.01) {
        onBeforeTaxDiscount2Change(beforeTaxDiscount2Percent, newAmount);
      }
    }
  }, [totalBaseAmount, beforeTaxDiscount1Amount, beforeTaxDiscount2Percent, beforeDiscount2Type, beforeTaxDiscount2Amount, onBeforeTaxDiscount2Change]);


  // Helper to calculate After Tax Base (Before GST or After GST based on tax type)
  const getAfterTaxBase = useCallback(() => {
    const hasBeforeTaxAdjustments = beforeTaxDiscount1Amount > 0 || beforeTaxDiscount2Amount > 0 ||
      beforeTaxAdjustment > 0 || beforeTaxAddition > 0;
    const baseBeforeGst = hasBeforeTaxAdjustments ? beforeTaxTotal : subTotal;

    if (isTaxInclusive && gstPercent > 0) {
      // In calculations.ts, Bill-level GST is ADDED to the inclusive total
      return baseBeforeGst + (baseBeforeGst * gstPercent / 100);
    } else {
      // In calculations.ts, for exclusive mode, GST is already included in baseBeforeGst
      // and bill-level GST is not added on top again.
      return baseBeforeGst;
    }
  }, [beforeTaxDiscount1Amount, beforeTaxDiscount2Amount, beforeTaxAdjustment, beforeTaxAddition, beforeTaxTotal, subTotal, isTaxInclusive, gstPercent]);

  // Sync After Tax Discount 1 Amount
  useEffect(() => {
    if (afterDiscount1Type === 'percent') {
      const baseAmount = getAfterTaxBase();
      const newAmount = (baseAmount * afterTaxDiscount1Percent) / 100;
      if (Math.abs(newAmount - afterTaxDiscount1Amount) > 0.01) {
        onAfterTaxDiscount1Change(afterTaxDiscount1Percent, newAmount);
      }
    }
  }, [getAfterTaxBase, afterTaxDiscount1Percent, afterDiscount1Type, afterTaxDiscount1Amount, onAfterTaxDiscount1Change]);

  // Sync After Tax Discount 2 Amount
  useEffect(() => {
    if (afterDiscount2Type === 'percent') {
      const baseAmount = getAfterTaxBase() - afterTaxDiscount1Amount;
      const newAmount = (baseAmount * afterTaxDiscount2Percent) / 100;
      if (Math.abs(newAmount - afterTaxDiscount2Amount) > 0.01) {
        onAfterTaxDiscount2Change(afterTaxDiscount2Percent, newAmount);
      }
    }
  }, [getAfterTaxBase, afterTaxDiscount1Amount, afterTaxDiscount2Percent, afterDiscount2Type, afterTaxDiscount2Amount, onAfterTaxDiscount2Change]);

  return (
    <div className="flex flex-col gap-[11px] w-[483px]">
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

      {/* Tax Inclusive Checkbox */}
      <div className="flex items-center justify-end gap-[15px]">
        <button
          type="button"
          onClick={() => !disabled && onTaxInclusiveChange(!isTaxInclusive)}
          className="flex items-center justify-center transition-all cursor-pointer relative flex-shrink-0"
          style={{
            width: "15px",
            height: "15px",
            minWidth: "15px",
            minHeight: "15px",
            maxWidth: "15px",
            maxHeight: "15px",
            backgroundColor: isTaxInclusive ? "#4F46E5" : "#FFFFFF",
            border: `2px solid ${isTaxInclusive ? "#4F46E5" : "#D1D5DB"}`,
            borderRadius: "2.5px",
            padding: 0,
          }}
          aria-label="Toggle tax inclusive"
        >
          {isTaxInclusive && (
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" className="absolute" style={{ top: "50%", left: "50%", transform: "translate(-50%, -50%)" }}>
              <path d="M20 6L9 17L4 12" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </button>
        <span className="text-[16px] font-medium text-[#2B3674] tracking-[-0.02em]" style={{ fontFamily: "DM Sans", lineHeight: "24px" }}>
          Tax inclusive
        </span>
      </div>

      {/* Sub Total */}
      <div className="h-10 flex items-center justify-between">
        <span className="text-[#000000] font-medium text-base">Sub total</span>
        <span className="text-[#000000] font-medium text-xl">
          <span style={{ fontFamily: 'Inter' }}>₹</span>{subTotal.toFixed(2)}
        </span>
      </div>

      {/* Before Tax Section - Conditionally rendered */}
      {settings?.purchaseInvoiceShowBeforeTax !== false && (
        <div className="bg-[rgba(148,163,184,0.02)] border border-[rgba(148,163,184,0.6)] rounded-2xl p-[22px_20px]">
          <div className="flex flex-col gap-3">
            <h3 className="text-[#000000] font-bold text-lg leading-6">Before Tax Discount and Adjustment</h3>

            {/* Discount 1 */}
            <div className="flex items-center justify-between gap-[5px]">
              <span className="text-[#000000] font-medium text-base">Discount 1</span>
              <div className="w-[222px] h-10 bg-[rgba(217,217,217,0.16)] rounded-xl relative flex items-center">
                <input
                  type="number"
                  placeholder="0"
                  value={beforeDiscount1Type === 'percent' ? beforeTaxDiscount1Percent || '' : beforeTaxDiscount1Amount || ''}
                  onChange={(e) => {
                    const value = parseFloat(e.target.value) || 0;
                    if (beforeDiscount1Type === 'percent') {
                      const amount = (totalBaseAmount * value) / 100;
                      onBeforeTaxDiscount1Change(value, amount);
                    } else {
                      const percent = totalBaseAmount > 0 ? (value / totalBaseAmount) * 100 : 0;
                      onBeforeTaxDiscount1Change(percent, value);
                    }
                  }}
                  onWheel={(e) => e.currentTarget.blur()}
                  className="flex-1 bg-transparent outline-none px-4 text-sm text-[#000000]"
                />
                <div className="absolute right-0 flex h-full">
                  <button type="button" onClick={() => {
                    if (beforeDiscount1Type === 'amount') {
                      // Switching from amount to percent - keep the current values
                      setBeforeDiscount1Type('percent');
                    } else {
                      setBeforeDiscount1Type('percent');
                    }
                  }}
                    disabled={disabled}
                    className={`w-[38px] h-[36px] my-auto border-l border-[#F6F7FB] flex items-center justify-center cursor-pointer ${beforeDiscount1Type === 'percent' ? 'bg-[#1E293B]' : 'bg-[rgba(217,217,217,0.3)]'}`}>
                    <span className={`font-semibold text-base ${beforeDiscount1Type === 'percent' ? 'text-white' : 'text-[#94A3B8]'}`}>%</span>
                  </button>
                  <button type="button" onClick={() => {
                    if (beforeDiscount1Type === 'percent') {
                      // Switching from percent to amount - keep the current values
                      setBeforeDiscount1Type('amount');
                    } else {
                      setBeforeDiscount1Type('amount');
                    }
                  }}
                    disabled={disabled}
                    className={`w-[38px] h-[36px] my-auto rounded-r-[10px] flex items-center justify-center cursor-pointer ${beforeDiscount1Type === 'amount' ? 'bg-[#1E293B]' : 'bg-[rgba(217,217,217,0.3)]'}`}>
                    <span style={{ fontFamily: 'Inter' }} className={`font-normal text-base ${beforeDiscount1Type === 'amount' ? 'text-white' : 'text-[#94A3B8]'}`}>₹</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Discount 2 */}
            <div className="flex items-center justify-between gap-[5px]">
              <span className="text-[#000000] font-medium text-base">Discount 2</span>
              <div className="w-[222px] h-10 bg-[rgba(217,217,217,0.16)] rounded-xl relative flex items-center">
                <input
                  type="number"
                  placeholder="0"
                  value={beforeDiscount2Type === 'percent' ? beforeTaxDiscount2Percent || '' : beforeTaxDiscount2Amount || ''}
                  onChange={(e) => {
                    const value = parseFloat(e.target.value) || 0;
                    const baseAmount = totalBaseAmount - beforeTaxDiscount1Amount;
                    if (beforeDiscount2Type === 'percent') {
                      const amount = (baseAmount * value) / 100;
                      onBeforeTaxDiscount2Change(value, amount);
                    } else {
                      const percent = baseAmount > 0 ? (value / baseAmount) * 100 : 0;
                      onBeforeTaxDiscount2Change(percent, value);
                    }
                  }}
                  onWheel={(e) => e.currentTarget.blur()}
                  disabled={disabled}
                  className={`flex-1 bg-transparent outline-none px-4 text-sm text-[#000000] ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
                />
                <div className="absolute right-0 flex h-full">
                  <button type="button" onClick={() => setBeforeDiscount2Type('percent')} disabled={disabled}
                    className={`w-[38px] h-[36px] my-auto border-l border-[#F6F7FB] flex items-center justify-center cursor-pointer ${beforeDiscount2Type === 'percent' ? 'bg-[#1E293B]' : 'bg-[rgba(217,217,217,0.3)]'}`}>
                    <span className={`font-semibold text-base ${beforeDiscount2Type === 'percent' ? 'text-white' : 'text-[#94A3B8]'}`}>%</span>
                  </button>
                  <button type="button" onClick={() => setBeforeDiscount2Type('amount')} disabled={disabled}
                    className={`w-[38px] h-[36px] my-auto rounded-r-[10px] flex items-center justify-center cursor-pointer ${beforeDiscount2Type === 'amount' ? 'bg-[#1E293B]' : 'bg-[rgba(217,217,217,0.3)]'}`}>
                    <span style={{ fontFamily: 'Inter' }} className={`font-normal text-base ${beforeDiscount2Type === 'amount' ? 'text-white' : 'text-[#94A3B8]'}`}>₹</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Adjustments (reducing) */}
            <div className="flex items-center justify-between gap-[5px]">
              <span className="text-[#000000] font-medium text-base">Adjustments</span>
              <div className="flex items-center justify-end gap-2 w-[155px]">
                <button type="button" className="w-[9px] h-[9px] flex items-center justify-center cursor-pointer"
                  disabled={disabled}
                  onClick={() => !disabled && onBeforeTaxAdjustmentChange(Math.max(0, beforeTaxAdjustment - 10))}>
                  <svg width="9" height="2" viewBox="0 0 9 2" fill="none"><path d="M0 1H9" stroke="black" strokeWidth="1.5" /></svg>
                </button>
                <div className="w-[135px] h-10 bg-[rgba(217,217,217,0.16)] rounded-xl relative flex items-center">
                  <input type="number" placeholder="0.00" value={beforeTaxAdjustment || ''}
                    onChange={(e) => onBeforeTaxAdjustmentChange(parseFloat(e.target.value) || 0)}
                    onWheel={(e) => e.currentTarget.blur()}
                    disabled={disabled}
                    className={`flex-1 bg-transparent outline-none px-4 text-sm text-[#000000] ${disabled ? 'cursor-not-allowed opacity-60' : ''}`} />
                  <div className="w-[38px] h-[36px] absolute right-0 bg-[#1E293B] rounded-r-[10px] flex items-center justify-center">
                    <span style={{ fontFamily: 'Inter' }} className="text-white font-normal text-base">₹</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Additions */}
            <div className="flex items-center justify-between gap-[5px]">
              <span className="text-[#000000] font-medium text-base">Additions (If any)</span>
              <div className="flex items-center justify-end gap-[7px] w-[151px]">
                <button type="button" className="w-[9px] h-[9px] flex items-center justify-center cursor-pointer"
                  disabled={disabled}
                  onClick={() => !disabled && onBeforeTaxAdditionChange(beforeTaxAddition + 10)}>
                  <svg width="9" height="9" viewBox="0 0 9 9" fill="none"><path d="M0 4.5H9M4.5 0V9" stroke="black" strokeWidth="1.5" /></svg>
                </button>
                <div className="w-[135px] h-10 bg-[rgba(217,217,217,0.16)] rounded-xl relative flex items-center">
                  <input type="number" placeholder="0.00" value={beforeTaxAddition || ''}
                    onChange={(e) => onBeforeTaxAdditionChange(parseFloat(e.target.value) || 0)}
                    onWheel={(e) => e.currentTarget.blur()}
                    disabled={disabled}
                    className={`flex-1 bg-transparent outline-none px-4 text-sm text-[#000000] ${disabled ? 'cursor-not-allowed opacity-60' : ''}`} />
                  <div className="w-[38px] h-[36px] absolute right-0 bg-[#1E293B] rounded-r-[10px] flex items-center justify-center">
                    <span style={{ fontFamily: 'Inter' }} className="text-white font-normal text-base">₹</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* GST and After Tax Section */}
      <div className="bg-[rgba(148,163,184,0.02)] border border-[rgba(148,163,184,0.6)] rounded-2xl p-[22px_20px]">
        <div className="flex flex-col gap-3">
          {/* GST % */}
          <div className="flex items-center justify-between gap-[5px]" ref={gstDropdownRef}>
            <span className="text-[#0F172A] font-semibold text-base">GST %</span>
            <div className={`w-[222px] h-10 bg-[rgba(217,217,217,0.16)] rounded-xl px-4 flex items-center justify-between relative ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
              onClick={() => !disabled && setGstDropdownOpen(!gstDropdownOpen)}>
              <span className="text-[#1E293B] text-sm">{gstPercent > 0 ? `${gstPercent}%` : 'Select GST %'}</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style={{ transform: gstDropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}>
                <path d="M6 8.59L12 14.59L18 8.59" stroke="#64748B" strokeWidth="2" />
              </svg>

              {gstDropdownOpen && (
                <div className="absolute top-[44px] left-0 w-full bg-white rounded-lg shadow-lg border border-[rgba(148,163,184,0.3)] overflow-hidden z-[9999]">
                  {gstOptions.map((option) => (
                    <div key={option} className="px-3 py-2 hover:bg-[rgba(217,217,217,0.16)] cursor-pointer"
                      onClick={() => { onGstPercentChange(option); setGstDropdownOpen(false); }}>
                      <span className="text-[#1E293B] text-sm">{option}%</span>
                    </div>
                  ))}
                  <div className="px-3 py-2 border-t border-[rgba(148,163,184,0.2)]">
                    <input type="number" placeholder="Custom %" value={customGstInput}
                      onChange={(e) => setCustomGstInput(e.target.value)}
                      onWheel={(e) => e.currentTarget.blur()}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && customGstInput) {
                          onGstPercentChange(parseFloat(customGstInput));
                          setCustomGstInput('');
                          setGstDropdownOpen(false);
                        }
                      }}
                      onClick={(e) => e.stopPropagation()}
                      className="w-full text-[#1E293B] text-sm outline-none" />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* GST Type (In-State / Out-State) */}
          <div className="flex items-center justify-between gap-[5px]">
            <span className="text-[#0F172A] font-semibold text-base">GST Type</span>
            <div className="flex items-center gap-2">
              <button type="button"
                disabled={disabled}
                onClick={() => onGstTypeChange('inState')}
                className={`px-4 py-2 rounded-lg text-sm font-medium ${gstType === 'inState' ? 'bg-[#1E293B] text-white' : 'bg-[rgba(217,217,217,0.3)] text-[#94A3B8]'}`}>
                In-State (CGST+SGST)
              </button>
              <button type="button"
                disabled={disabled}
                onClick={() => onGstTypeChange('outState')}
                className={`px-4 py-2 rounded-lg text-sm font-medium ${gstType === 'outState' ? 'bg-[#1E293B] text-white' : 'bg-[rgba(217,217,217,0.3)] text-[#94A3B8]'}`}>
                Out-State (IGST)
              </button>
            </div>
          </div>

          {/* After Tax Discount 1 - Conditionally rendered */}
          {settings?.purchaseInvoiceShowAfterTax !== false && (
            <div className="flex items-center justify-between gap-[5px]">
              <span className="text-[#000000] font-medium text-base">Discount 1</span>
              <div className="w-[222px] h-10 bg-[rgba(217,217,217,0.16)] rounded-xl relative flex items-center">
                <input type="number" placeholder="0"
                  value={afterDiscount1Type === 'percent' ? afterTaxDiscount1Percent || '' : afterTaxDiscount1Amount || ''}
                  onChange={(e) => {
                    const value = parseFloat(e.target.value) || 0;
                    // Use the helper to get the correct base amount after GST
                    const baseAmount = getAfterTaxBase();

                    if (afterDiscount1Type === 'percent') {
                      const amount = (baseAmount * value) / 100;
                      onAfterTaxDiscount1Change(value, amount);
                    } else {
                      const percent = baseAmount > 0 ? (value / baseAmount) * 100 : 0;
                      onAfterTaxDiscount1Change(percent, value);
                    }
                  }}
                  onWheel={(e) => e.currentTarget.blur()}
                  disabled={disabled}
                  className={`flex-1 bg-transparent outline-none px-4 text-sm text-[#000000] ${disabled ? 'cursor-not-allowed opacity-60' : ''}`} />
                <div className="absolute right-0 flex h-full">
                  <button type="button" onClick={() => setAfterDiscount1Type('percent')} disabled={disabled}
                    className={`w-[38px] h-[36px] my-auto border-l border-[#F6F7FB] flex items-center justify-center cursor-pointer ${afterDiscount1Type === 'percent' ? 'bg-[#1E293B]' : 'bg-[rgba(217,217,217,0.3)]'}`}>
                    <span className={`font-semibold text-base ${afterDiscount1Type === 'percent' ? 'text-white' : 'text-[#94A3B8]'}`}>%</span>
                  </button>
                  <button type="button" onClick={() => setAfterDiscount1Type('amount')} disabled={disabled}
                    className={`w-[38px] h-[36px] my-auto rounded-r-[10px] flex items-center justify-center cursor-pointer ${afterDiscount1Type === 'amount' ? 'bg-[#1E293B]' : 'bg-[rgba(217,217,217,0.3)]'}`}>
                    <span style={{ fontFamily: 'Inter' }} className={`font-normal text-base ${afterDiscount1Type === 'amount' ? 'text-white' : 'text-[#94A3B8]'}`}>₹</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* After Tax Discount 2 - Conditionally rendered */}
          {settings?.purchaseInvoiceShowAfterTax !== false && (
            <div className="flex items-center justify-between gap-[5px]">
              <span className="text-[#000000] font-medium text-base">Discount 2</span>
              <div className="w-[222px] h-10 bg-[rgba(217,217,217,0.16)] rounded-xl relative flex items-center">
                <input type="number" placeholder="0"
                  value={afterDiscount2Type === 'percent' ? afterTaxDiscount2Percent || '' : afterTaxDiscount2Amount || ''}
                  onChange={(e) => {
                    const value = parseFloat(e.target.value) || 0;
                    // Use the helper to get the correct base amount after GST
                    const afterGstAmount = getAfterTaxBase();
                    // Subtract After Tax Discount 1
                    const baseAmount = afterGstAmount - afterTaxDiscount1Amount;

                    if (afterDiscount2Type === 'percent') {
                      const amount = (baseAmount * value) / 100;
                      onAfterTaxDiscount2Change(value, amount);
                    } else {
                      const percent = baseAmount > 0 ? (value / baseAmount) * 100 : 0;
                      onAfterTaxDiscount2Change(percent, value);
                    }
                  }}
                  onWheel={(e) => e.currentTarget.blur()}
                  disabled={disabled}
                  className={`flex-1 bg-transparent outline-none px-4 text-sm text-[#000000] ${disabled ? 'cursor-not-allowed opacity-60' : ''}`} />
                <div className="absolute right-0 flex h-full">
                  <button type="button" onClick={() => setAfterDiscount2Type('percent')} disabled={disabled}
                    className={`w-[38px] h-[36px] my-auto border-l border-[#F6F7FB] flex items-center justify-center cursor-pointer ${afterDiscount2Type === 'percent' ? 'bg-[#1E293B]' : 'bg-[rgba(217,217,217,0.3)]'}`}>
                    <span className={`font-semibold text-base ${afterDiscount2Type === 'percent' ? 'text-white' : 'text-[#94A3B8]'}`}>%</span>
                  </button>
                  <button type="button" onClick={() => setAfterDiscount2Type('amount')} disabled={disabled}
                    className={`w-[38px] h-[36px] my-auto rounded-r-[10px] flex items-center justify-center cursor-pointer ${afterDiscount2Type === 'amount' ? 'bg-[#1E293B]' : 'bg-[rgba(217,217,217,0.3)]'}`}>
                    <span style={{ fontFamily: 'Inter' }} className={`font-normal text-base ${afterDiscount2Type === 'amount' ? 'text-white' : 'text-[#94A3B8]'}`}>₹</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* After Tax Adjustments - Conditionally rendered */}
          {settings?.purchaseInvoiceShowAfterTax !== false && (
            <div className="flex items-center justify-between gap-[5px]">
              <span className="text-[#000000] font-medium text-base">Adjustments</span>
              <div className="flex items-center justify-end gap-2 w-[155px]">
                <button type="button" className="w-[9px] h-[9px] flex items-center justify-center cursor-pointer"
                  disabled={disabled}
                  onClick={() => !disabled && onAfterTaxAdjustmentChange(Math.max(0, afterTaxAdjustment - 10))}>
                  <svg width="9" height="2" viewBox="0 0 9 2" fill="none"><path d="M0 1H9" stroke="black" strokeWidth="1.5" /></svg>
                </button>
                <div className="w-[135px] h-10 bg-[rgba(217,217,217,0.16)] rounded-xl relative flex items-center">
                  <input type="number" placeholder="0.00" value={afterTaxAdjustment || ''}
                    onChange={(e) => onAfterTaxAdjustmentChange(parseFloat(e.target.value) || 0)}
                    onWheel={(e) => e.currentTarget.blur()}
                    disabled={disabled}
                    className={`flex-1 bg-transparent outline-none px-4 text-sm text-[#000000] ${disabled ? 'cursor-not-allowed opacity-60' : ''}`} />
                  <div className="w-[38px] h-[36px] absolute right-0 bg-[#1E293B] rounded-r-[10px] flex items-center justify-center">
                    <span style={{ fontFamily: 'Inter' }} className="text-white font-normal text-base">₹</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* After Tax Additions - Conditionally rendered */}
          {settings?.purchaseInvoiceShowAfterTax !== false && (
            <div className="flex items-center justify-between gap-[5px]">
              <span className="text-[#000000] font-medium text-base">Additions (If any)</span>
              <div className="flex items-center justify-end gap-[7px] w-[151px]">
                <button type="button" className="w-[9px] h-[9px] flex items-center justify-center cursor-pointer"
                  disabled={disabled}
                  onClick={() => !disabled && onAfterTaxAdditionChange(afterTaxAddition + 10)}>
                  <svg width="9" height="9" viewBox="0 0 9 9" fill="none"><path d="M0 4.5H9M4.5 0V9" stroke="black" strokeWidth="1.5" /></svg>
                </button>
                <div className="w-[135px] h-10 bg-[rgba(217,217,217,0.16)] rounded-xl relative flex items-center">
                  <input type="number" placeholder="0.00" value={afterTaxAddition || ''}
                    onChange={(e) => onAfterTaxAdditionChange(parseFloat(e.target.value) || 0)}
                    onWheel={(e) => e.currentTarget.blur()}
                    disabled={disabled}
                    className={`flex-1 bg-transparent outline-none px-4 text-sm text-[#000000] ${disabled ? 'cursor-not-allowed opacity-60' : ''}`} />
                  <div className="w-[38px] h-[36px] absolute right-0 bg-[#1E293B] rounded-r-[10px] flex items-center justify-center">
                    <span style={{ fontFamily: 'Inter' }} className="text-white font-normal text-base">₹</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Freight Amount - Conditionally rendered */}
          {settings?.purchaseInvoiceEnableFreightAmount !== false && (
            <div className="flex items-center justify-between gap-[5px]">
              <span className="text-[#0F172A] font-semibold text-base">Freight amount</span>
              <div className="w-[222px] h-10 bg-[rgba(217,217,217,0.16)] rounded-xl relative flex items-center">
                <input type="number" placeholder="0.00" value={freightAmount || ''}
                  onChange={(e) => onFreightAmountChange(parseFloat(e.target.value) || 0)}
                  onWheel={(e) => e.currentTarget.blur()}
                  disabled={disabled}
                  className={`flex-1 bg-transparent outline-none px-4 text-sm text-[#000000] ${disabled ? 'cursor-not-allowed opacity-60' : ''}`} />
                <div className="w-[38px] h-[36px] absolute right-0 bg-[#1E293B] rounded-r-[10px] flex items-center justify-center">
                  <span style={{ fontFamily: 'Inter' }} className="text-white font-normal text-base">₹</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Divider */}
      <div className="w-full h-0 border-t-[0.8px] border-[#94A3B8]" />

      {/* Total Bill Amount */}
      <div className="h-10 flex items-center justify-between">
        <span className="text-[#000000] font-medium text-base">Total Bill Amount</span>
        <span className="text-[#1E293B] font-bold text-4xl leading-6">
          <span style={{ fontFamily: 'Inter' }}>₹</span> {totalBillAmount.toFixed(2)}
        </span>
      </div>
    </div>
  );;
};
export const PurchaseSummary = React.memo(PurchaseSummaryBase);
