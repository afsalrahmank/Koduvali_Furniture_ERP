"use client";

import React, { useState, useRef, useEffect } from "react";

interface SaleSummaryProps {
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
  gstType: "inState" | "outState";
  onGstTypeChange: (value: "inState" | "outState") => void;
  freightAmount: number;
  onFreightAmountChange: (value: number) => void;
  subTotal: number;
  beforeTaxTotal: number;
  totalBillAmount: number;
  afterTaxTotal: number; // Correct base for after-tax discounts (sum of item totals including tax)
  baseTotal?: number; // Base total with item-level taxes for discount calculations
  baseTotalWithoutTax?: number; // Base total WITHOUT tax (for before-tax adjustments in tax inclusive mode)
  returnBillAmount?: number; // Return bill amount to subtract from total
  returnRef?: string; // Return reference number
  invoiceSettings?: {
    invoiceShowBeforeTax?: boolean;
    invoiceEnableBeforeTaxDiscount1?: boolean;
    invoiceEnableBeforeTaxDiscount2?: boolean;
    invoiceEnableBeforeTaxAdjustment?: boolean;
    invoiceEnableBeforeTaxAddition?: boolean;
    invoiceShowAfterTax?: boolean;
    invoiceEnableAfterTaxDiscount1?: boolean;
    invoiceEnableAfterTaxDiscount2?: boolean;
    invoiceEnableAfterTaxAdjustment?: boolean;
    invoiceEnableAfterTaxAddition?: boolean;
    invoiceEnableFreightAmount?: boolean;
    showGstType?: boolean;
    showGstPercent?: boolean;
  } | null;
  disabled?: boolean;
}

export const SaleSummary: React.FC<SaleSummaryProps> = ({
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
  beforeTaxTotal: _beforeTaxTotal,
  totalBillAmount,
  afterTaxTotal,
  baseTotal: _baseTotal,
  baseTotalWithoutTax,
  returnBillAmount = 0,
  returnRef: _returnRef = "",
  invoiceSettings,
  disabled = false,
}) => {
  // Suppress unused variable warnings for props that are part of the interface but not used in this component
  void _beforeTaxTotal;
  void _baseTotal;
  void _returnRef;
  const showBeforeTax = invoiceSettings?.invoiceShowBeforeTax !== false; // Default to true
  const showAfterTax = invoiceSettings?.invoiceShowAfterTax !== false; // Default to true
  const enableBeforeTaxDiscount1 =
    invoiceSettings?.invoiceEnableBeforeTaxDiscount1 !== false; // Default to true
  const enableBeforeTaxDiscount2 =
    invoiceSettings?.invoiceEnableBeforeTaxDiscount2 !== false; // Default to true
  const enableBeforeTaxAdjustment =
    invoiceSettings?.invoiceEnableBeforeTaxAdjustment !== false; // Default to true
  const enableBeforeTaxAddition =
    invoiceSettings?.invoiceEnableBeforeTaxAddition !== false; // Default to true
  const enableAfterTaxDiscount1 =
    invoiceSettings?.invoiceEnableAfterTaxDiscount1 !== false; // Default to true
  const enableAfterTaxDiscount2 =
    invoiceSettings?.invoiceEnableAfterTaxDiscount2 !== false; // Default to true
  const enableAfterTaxAdjustment =
    invoiceSettings?.invoiceEnableAfterTaxAdjustment !== false; // Default to true
  const enableAfterTaxAddition =
    invoiceSettings?.invoiceEnableAfterTaxAddition !== false; // Default to true
  const showFreightAmount =
    invoiceSettings?.invoiceEnableFreightAmount !== false; // Default to true
  const showGstPercentSetting = invoiceSettings?.showGstPercent !== false; // Default to true
  const showGstTypeSetting = invoiceSettings?.showGstType !== false; // Default to true
  // For before-tax discount calculations:
  // - For BOTH tax modes: use baseTotalWithoutTax (the base amount without tax)
  // - This ensures before-tax adjustments are applied to the correct base
  // - In tax-exclusive: baseTotalWithoutTax is the item totals before adding item-level tax
  // - In tax-inclusive: baseTotalWithoutTax is extracted from tax-inclusive amounts
  const calculationBase = baseTotalWithoutTax !== undefined
    ? baseTotalWithoutTax
    : subTotal;
  // Toggle states for each field
  const [beforeDiscount1Type, setBeforeDiscount1Type] = useState<
    "percent" | "amount"
  >("percent");
  const [beforeDiscount2Type, setBeforeDiscount2Type] = useState<
    "percent" | "amount"
  >("percent");
  const [afterDiscount1Type, setAfterDiscount1Type] = useState<
    "percent" | "amount"
  >("percent");
  const [afterDiscount2Type, setAfterDiscount2Type] = useState<
    "percent" | "amount"
  >("percent");

  // Dropdown states
  const [gstDropdownOpen, setGstDropdownOpen] = useState(false);
  const [customGstInput, setCustomGstInput] = useState("");
  const gstDropdownRef = useRef<HTMLDivElement>(null);

  // GST options
  const gstOptions = [0, 5, 12, 18, 28];

  // Click outside handler
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        gstDropdownRef.current &&
        !gstDropdownRef.current.contains(event.target as Node)
      ) {
        setGstDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // --- Synchronization Logic ---
  // Calculate the base for after-tax discounts
  // In tax inclusive: beforeTaxTotal + bill-level GST
  // In tax exclusive: beforeTaxTotal (GST is already in items)
  const afterTaxBase = React.useMemo(() => {
    const billLevelGstAmount =
      isTaxInclusive && gstPercent > 0 ? (calculationBase * gstPercent) / 100 : 0;
    return calculationBase + billLevelGstAmount;
  }, [calculationBase, isTaxInclusive, gstPercent]);

  // Sync Before Tax Discount 1
  useEffect(() => {
    if (beforeDiscount1Type === "percent" && beforeTaxDiscount1Percent > 0) {
      const newAmount = (calculationBase * beforeTaxDiscount1Percent) / 100;
      if (Math.abs(newAmount - beforeTaxDiscount1Amount) > 0.01) {
        onBeforeTaxDiscount1Change(beforeTaxDiscount1Percent, newAmount);
      }
    }
  }, [calculationBase, beforeTaxDiscount1Percent, beforeDiscount1Type, beforeTaxDiscount1Amount, onBeforeTaxDiscount1Change]);

  // Sync Before Tax Discount 2
  useEffect(() => {
    if (beforeDiscount2Type === "percent" && beforeTaxDiscount2Percent > 0) {
      // Sequential: Discount 2 is applied on (Base - Discount 1)
      const currentDisc1Amount = beforeTaxDiscount1Amount || 0;
      const baseForDisc2 = calculationBase - currentDisc1Amount;
      const newAmount = (baseForDisc2 * beforeTaxDiscount2Percent) / 100;
      if (Math.abs(newAmount - beforeTaxDiscount2Amount) > 0.01) {
        onBeforeTaxDiscount2Change(beforeTaxDiscount2Percent, newAmount);
      }
    }
  }, [calculationBase, beforeTaxDiscount1Amount, beforeTaxDiscount2Percent, beforeDiscount2Type, beforeTaxDiscount2Amount, onBeforeTaxDiscount2Change]);

  // Sync After Tax Discount 1
  useEffect(() => {
    if (afterDiscount1Type === "percent" && afterTaxDiscount1Percent > 0) {
      const newAmount = (afterTaxBase * afterTaxDiscount1Percent) / 100;
      if (Math.abs(newAmount - afterTaxDiscount1Amount) > 0.01) {
        onAfterTaxDiscount1Change(afterTaxDiscount1Percent, newAmount);
      }
    }
  }, [afterTaxBase, afterTaxDiscount1Percent, afterDiscount1Type, afterTaxDiscount1Amount, onAfterTaxDiscount1Change]);

  // Sync After Tax Discount 2
  useEffect(() => {
    if (afterDiscount2Type === "percent" && afterTaxDiscount2Percent > 0) {
      // Sequential: Discount 2 is applied on (Base - Discount 1)
      const currentDisc1Amount = afterTaxDiscount1Amount || 0;
      const baseForDisc2 = afterTaxBase - currentDisc1Amount;
      const newAmount = (baseForDisc2 * afterTaxDiscount2Percent) / 100;
      if (Math.abs(newAmount - afterTaxDiscount2Amount) > 0.01) {
        onAfterTaxDiscount2Change(afterTaxDiscount2Percent, newAmount);
      }
    }
  }, [afterTaxBase, afterTaxDiscount1Amount, afterTaxDiscount2Percent, afterDiscount2Type, afterTaxDiscount2Amount, onAfterTaxDiscount2Change]);

  return (
    <div className="flex flex-col gap-[11px] w-[483px]">
      <style jsx>{`
        input[type="number"]::-webkit-inner-spin-button,
        input[type="number"]::-webkit-outer-spin-button {
          -webkit-appearance: none;
          margin: 0;
        }
        input[type="number"] {
          -moz-appearance: textfield;
        }
      `}</style>

      {/* Tax Inclusive Checkbox */}
      <div className="flex items-center justify-end gap-[15px]">
        <button
          type="button"
          onClick={() => !disabled && onTaxInclusiveChange(!isTaxInclusive)}
          disabled={disabled}
          className={`flex items-center justify-center transition-all relative flex-shrink-0 ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"
            }`}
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
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              className="absolute"
              style={{
                top: "50%",
                left: "50%",
                transform: "translate(-50%, -50%)",
              }}
            >
              <path
                d="M20 6L9 17L4 12"
                stroke="white"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </button>
        <span
          className="text-[16px] font-medium text-[#2B3674] tracking-[-0.02em]"
          style={{ fontFamily: "DM Sans", lineHeight: "24px" }}
        >
          Tax inclusive
        </span>
      </div>

      {/* Sub Total */}
      <div className="h-10 flex items-center justify-between">
        <span className="text-[#000000] font-medium text-base">Sub total</span>
        <span className="text-[#000000] font-medium text-xl">
          <span style={{ fontFamily: "Inter" }}>₹</span>
          {subTotal.toFixed(2)}
        </span>
      </div>

      {/* Before Tax Section */}
      {showBeforeTax && (
        <div className="bg-[rgba(148,163,184,0.02)] border border-[rgba(148,163,184,0.6)] rounded-2xl p-[22px_20px]">
          <div className="flex flex-col gap-3">
            <h3 className="text-[#000000] font-bold text-lg leading-6">
              Before Tax Discount and Adjustment
            </h3>

            {/* Discount 1 */}
            {enableBeforeTaxDiscount1 && (
              <div className="flex items-center justify-between gap-[5px]">
                <span className="text-[#000000] font-medium text-base">
                  Discount 1
                </span>
                <div className="w-[222px] h-10 bg-[rgba(217,217,217,0.16)] rounded-xl relative flex items-center">
                  <input
                    type="number"
                    placeholder="0"
                    value={
                      beforeDiscount1Type === "percent"
                        ? beforeTaxDiscount1Percent || ""
                        : beforeTaxDiscount1Amount || ""
                    }
                    disabled={disabled}
                    onChange={(e) => {
                      if (disabled) return;
                      const value = parseFloat(e.target.value) || 0;
                      if (beforeDiscount1Type === "percent") {
                        const amount = (calculationBase * value) / 100;
                        onBeforeTaxDiscount1Change(value, amount);
                      } else {
                        const percent =
                          calculationBase > 0
                            ? (value / calculationBase) * 100
                            : 0;
                        onBeforeTaxDiscount1Change(percent, value);
                      }
                    }}
                    onWheel={(e) => e.currentTarget.blur()}
                    className={`flex-1 bg-transparent outline-none px-4 text-sm text-[#000000] ${disabled ? "cursor-not-allowed opacity-60" : ""
                      }`}
                  />
                  <div className="absolute right-0 flex h-full">
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        if (disabled) return;
                        {
                          if (disabled) return;
                          if (beforeDiscount1Type === "amount") {
                            // Switching from amount to percent - keep the current values
                            setBeforeDiscount1Type("percent");
                          } else {
                            setBeforeDiscount1Type("percent");
                          }
                        }
                      }}
                      className={`w-[38px] h-[36px] my-auto border-l border-[#F6F7FB] flex items-center justify-center cursor-pointer ${beforeDiscount1Type === "percent"
                        ? "bg-[#1E293B]"
                        : "bg-[rgba(217,217,217,0.3)]"
                        }`}
                    >
                      <span
                        className={`font-semibold text-base ${beforeDiscount1Type === "percent"
                          ? "text-white"
                          : "text-[#94A3B8]"
                          }`}
                      >
                        %
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        if (disabled) return;
                        {
                          if (disabled) return;
                          if (beforeDiscount1Type === "percent") {
                            // Switching from percent to amount - keep the current values
                            setBeforeDiscount1Type("amount");
                          } else {
                            setBeforeDiscount1Type("amount");
                          }
                        }
                      }}
                      className={`w-[38px] h-[36px] my-auto rounded-r-[10px] flex items-center justify-center cursor-pointer ${beforeDiscount1Type === "amount"
                        ? "bg-[#1E293B]"
                        : "bg-[rgba(217,217,217,0.3)]"
                        }`}
                    >
                      <span
                        style={{ fontFamily: "Inter" }}
                        className={`font-normal text-base ${beforeDiscount1Type === "amount"
                          ? "text-white"
                          : "text-[#94A3B8]"
                          }`}
                      >
                        ₹
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Discount 2 */}
            {enableBeforeTaxDiscount2 && (
              <div className="flex items-center justify-between gap-[5px]">
                <span className="text-[#000000] font-medium text-base">
                  Discount 2
                </span>
                <div className="w-[222px] h-10 bg-[rgba(217,217,217,0.16)] rounded-xl relative flex items-center">
                  <input
                    type="number"
                    placeholder="0"
                    value={
                      beforeDiscount2Type === "percent"
                        ? beforeTaxDiscount2Percent || ""
                        : beforeTaxDiscount2Amount || ""
                    }
                    disabled={disabled}
                    onChange={(e) => {
                      if (disabled) return;
                      const value = parseFloat(e.target.value) || 0;
                      const baseAmount =
                        calculationBase - beforeTaxDiscount1Amount;
                      if (beforeDiscount2Type === "percent") {
                        const amount = (baseAmount * value) / 100;
                        onBeforeTaxDiscount2Change(value, amount);
                      } else {
                        const percent =
                          baseAmount > 0 ? (value / baseAmount) * 100 : 0;
                        onBeforeTaxDiscount2Change(percent, value);
                      }
                    }}
                    onWheel={(e) => e.currentTarget.blur()}
                    className={`flex-1 bg-transparent outline-none px-4 text-sm text-[#000000] ${disabled ? "cursor-not-allowed opacity-60" : ""
                      }`}
                  />
                  <div className="absolute right-0 flex h-full">
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        if (disabled) return;
                        setBeforeDiscount2Type("percent");
                      }}
                      className={`w-[38px] h-[36px] my-auto border-l border-[#F6F7FB] flex items-center justify-center cursor-pointer ${beforeDiscount2Type === "percent"
                        ? "bg-[#1E293B]"
                        : "bg-[rgba(217,217,217,0.3)]"
                        }`}
                    >
                      <span
                        className={`font-semibold text-base ${beforeDiscount2Type === "percent"
                          ? "text-white"
                          : "text-[#94A3B8]"
                          }`}
                      >
                        %
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        if (disabled) return;
                        setBeforeDiscount2Type("amount");
                      }}
                      className={`w-[38px] h-[36px] my-auto rounded-r-[10px] flex items-center justify-center cursor-pointer ${beforeDiscount2Type === "amount"
                        ? "bg-[#1E293B]"
                        : "bg-[rgba(217,217,217,0.3)]"
                        }`}
                    >
                      <span
                        style={{ fontFamily: "Inter" }}
                        className={`font-normal text-base ${beforeDiscount2Type === "amount"
                          ? "text-white"
                          : "text-[#94A3B8]"
                          }`}
                      >
                        ₹
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Adjustments (reducing) */}
            {enableBeforeTaxAdjustment && (
              <div className="flex items-center justify-between gap-[5px]">
                <span className="text-[#000000] font-medium text-base">
                  Adjustments
                </span>
                <div className="flex items-center justify-end gap-2 w-[155px]">
                  <button
                    type="button"
                    disabled={disabled}
                    className={`w-[9px] h-[9px] flex items-center justify-center ${disabled
                      ? "cursor-not-allowed opacity-60"
                      : "cursor-pointer"
                      }`}
                    onClick={() => {
                      if (disabled) return;
                      onBeforeTaxAdjustmentChange(
                        Math.max(0, beforeTaxAdjustment - 10)
                      );
                    }}
                  >
                    <svg width="9" height="2" viewBox="0 0 9 2" fill="none">
                      <path d="M0 1H9" stroke="black" strokeWidth="1.5" />
                    </svg>
                  </button>
                  <div className="w-[135px] h-10 bg-[rgba(217,217,217,0.16)] rounded-xl relative flex items-center">
                    <input
                      type="number"
                      placeholder="0.00"
                      value={beforeTaxAdjustment || ""}
                      disabled={disabled}
                      onChange={(e) => {
                        if (disabled) return;
                        onBeforeTaxAdjustmentChange(
                          parseFloat(e.target.value) || 0
                        );
                      }}
                      onWheel={(e) => e.currentTarget.blur()}
                      className={`flex-1 bg-transparent outline-none px-4 text-sm text-[#000000] ${disabled ? "cursor-not-allowed opacity-60" : ""
                        }`}
                    />
                    <div className="w-[38px] h-[36px] absolute right-0 bg-[#1E293B] rounded-r-[10px] flex items-center justify-center">
                      <span
                        style={{ fontFamily: "Inter" }}
                        className="text-white font-normal text-base"
                      >
                        ₹
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Additions */}
            {enableBeforeTaxAddition && (
              <div className="flex items-center justify-between gap-[5px]">
                <span className="text-[#000000] font-medium text-base">
                  Additions (If any)
                </span>
                <div className="flex items-center justify-end gap-[7px] w-[151px]">
                  <button
                    type="button"
                    disabled={disabled}
                    className={`w-[9px] h-[9px] flex items-center justify-center ${disabled
                      ? "cursor-not-allowed opacity-60"
                      : "cursor-pointer"
                      }`}
                    onClick={() => {
                      if (disabled) return;
                      onBeforeTaxAdditionChange(beforeTaxAddition + 10);
                    }}
                  >
                    <svg width="9" height="9" viewBox="0 0 9 9" fill="none">
                      <path
                        d="M0 4.5H9M4.5 0V9"
                        stroke="black"
                        strokeWidth="1.5"
                      />
                    </svg>
                  </button>
                  <div className="w-[135px] h-10 bg-[rgba(217,217,217,0.16)] rounded-xl relative flex items-center">
                    <input
                      type="number"
                      placeholder="0.00"
                      value={beforeTaxAddition || ""}
                      disabled={disabled}
                      onChange={(e) => {
                        if (disabled) return;
                        onBeforeTaxAdditionChange(
                          parseFloat(e.target.value) || 0
                        );
                      }}
                      onWheel={(e) => e.currentTarget.blur()}
                      className={`flex-1 bg-transparent outline-none px-4 text-sm text-[#000000] ${disabled ? "cursor-not-allowed opacity-60" : ""
                        }`}
                    />
                    <div className="w-[38px] h-[36px] absolute right-0 bg-[#1E293B] rounded-r-[10px] flex items-center justify-center">
                      <span
                        style={{ fontFamily: "Inter" }}
                        className="text-white font-normal text-base"
                      >
                        ₹
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* GST Section - Dedicated Box for GST % and GST Type */}
      {showAfterTax && (showGstPercentSetting || showGstTypeSetting) && (
        <div className="bg-[rgba(148,163,184,0.02)] border border-[rgba(148,163,184,0.6)] rounded-2xl p-[22px_20px]">
          <div className="flex flex-col gap-3">
            {/* GST % */}
            {showGstPercentSetting && (
              <div
                className="flex items-center justify-between gap-[5px]"
                ref={gstDropdownRef}
              >
                <span className="text-[#0F172A] font-semibold text-base">
                  GST %
                </span>
                <div
                  className={`w-[222px] h-10 bg-[rgba(217,217,217,0.16)] rounded-xl px-4 flex items-center justify-between relative ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"
                    }`}
                  onClick={() => {
                    if (disabled) return;
                    setGstDropdownOpen(!gstDropdownOpen);
                  }}
                >
                  <span className="text-[#1E293B] text-sm">
                    {gstPercent >= 0 ? `${gstPercent}%` : "Select GST %"}
                  </span>
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    style={{
                      transform: gstDropdownOpen
                        ? "rotate(180deg)"
                        : "rotate(0deg)",
                      transition: "transform 0.2s",
                    }}
                  >
                    <path
                      d="M6 8.59L12 14.59L18 8.59"
                      stroke="#64748B"
                      strokeWidth="2"
                    />
                  </svg>

                  {gstDropdownOpen && (
                    <div className="absolute top-[44px] left-0 w-full bg-white rounded-lg shadow-lg border border-[rgba(148,163,184,0.3)] overflow-hidden z-[9999]">
                      {gstOptions.map((option) => (
                        <div
                          key={option}
                          className="px-3 py-2 hover:bg-[rgba(217,217,217,0.16)] cursor-pointer"
                          onClick={() => {
                            if (disabled) return;
                            {
                              if (disabled) return;
                              onGstPercentChange(option);
                              setGstDropdownOpen(false);
                            }
                          }}
                        >
                          <span className="text-[#1E293B] text-sm">
                            {option}%
                          </span>
                        </div>
                      ))}
                      <div className="px-3 py-2 border-t border-[rgba(148,163,184,0.2)]">
                        <input
                          type="number"
                          placeholder="Custom %"
                          value={customGstInput}
                          disabled={disabled}
                          onChange={(e) => {
                            if (disabled) return;
                            setCustomGstInput(e.target.value);
                          }}
                          onWheel={(e) => e.currentTarget.blur()}
                          onKeyDown={(e) => {
                            if (disabled) return;
                            if (e.key === "Enter" && customGstInput) {
                              onGstPercentChange(parseFloat(customGstInput));
                              setCustomGstInput("");
                              setGstDropdownOpen(false);
                            }
                          }}
                          onClick={(e) => e.stopPropagation()}
                          className={`w-full text-[#1E293B] text-sm outline-none ${disabled ? "cursor-not-allowed opacity-60" : ""
                            }`}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* GST Type (In-State / Out-State) */}
            {showGstTypeSetting && (
              <div className="flex items-center justify-between gap-[5px]">
                <span className="text-[#0F172A] font-semibold text-base">
                  GST Type
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      if (disabled) return;
                      onGstTypeChange("inState");
                    }}
                    className={`px-4 py-2 rounded-lg text-sm font-medium ${disabled
                      ? "cursor-not-allowed opacity-60"
                      : "cursor-pointer"
                      } ${gstType === "inState"
                        ? "bg-[#1E293B] text-white"
                        : "bg-[rgba(217,217,217,0.3)] text-[#94A3B8]"
                      }`}
                  >
                    In-State (CGST+SGST)
                  </button>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      if (disabled) return;
                      onGstTypeChange("outState");
                    }}
                    className={`px-4 py-2 rounded-lg text-sm font-medium ${disabled
                      ? "cursor-not-allowed opacity-60"
                      : "cursor-pointer"
                      } ${gstType === "outState"
                        ? "bg-[#1E293B] text-white"
                        : "bg-[rgba(217,217,217,0.3)] text-[#94A3B8]"
                      }`}
                  >
                    Out-State (IGST)
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* After Tax Discount and Adjustment Section */}
      {showAfterTax && (
        <div className="bg-[rgba(148,163,184,0.02)] border border-[rgba(148,163,184,0.6)] rounded-2xl p-[22px_20px]">
          <div className="flex flex-col gap-3">
            <h3 className="text-[#000000] font-bold text-lg leading-6">
              After Tax Discount and Adjustment
            </h3>

            {/* After Tax Discount 1 */}
            {enableAfterTaxDiscount1 && (
              <div className="flex items-center justify-between gap-[5px]">
                <span className="text-[#000000] font-medium text-base">
                  Discount 1
                </span>
                <div className="w-[222px] h-10 bg-[rgba(217,217,217,0.16)] rounded-xl relative flex items-center">
                  <input
                    type="number"
                    placeholder="0"
                    value={
                      afterDiscount1Type === "percent"
                        ? afterTaxDiscount1Percent || ""
                        : afterTaxDiscount1Amount || ""
                    }
                    disabled={disabled}
                    onChange={(e) => {
                      if (disabled) return;
                      const value = parseFloat(e.target.value) || 0;
                      const baseAmount = afterTaxBase;
                      if (afterDiscount1Type === "percent") {
                        const amount = (baseAmount * value) / 100;
                        onAfterTaxDiscount1Change(value, amount);
                      } else {
                        const percent =
                          baseAmount > 0 ? (value / baseAmount) * 100 : 0;
                        onAfterTaxDiscount1Change(percent, value);
                      }
                    }}
                    onWheel={(e) => e.currentTarget.blur()}
                    className={`flex-1 bg-transparent outline-none px-4 text-sm text-[#000000] ${disabled ? "cursor-not-allowed opacity-60" : ""
                      }`}
                  />
                  <div className="absolute right-0 flex h-full">
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        if (disabled) return;
                        setAfterDiscount1Type("percent");
                      }}
                      className={`w-[38px] h-[36px] my-auto border-l border-[#F6F7FB] flex items-center justify-center cursor-pointer ${afterDiscount1Type === "percent"
                        ? "bg-[#1E293B]"
                        : "bg-[rgba(217,217,217,0.3)]"
                        }`}
                    >
                      <span
                        className={`font-semibold text-base ${afterDiscount1Type === "percent"
                          ? "text-white"
                          : "text-[#94A3B8]"
                          }`}
                      >
                        %
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        if (disabled) return;
                        setAfterDiscount1Type("amount");
                      }}
                      className={`w-[38px] h-[36px] my-auto rounded-r-[10px] flex items-center justify-center cursor-pointer ${afterDiscount1Type === "amount"
                        ? "bg-[#1E293B]"
                        : "bg-[rgba(217,217,217,0.3)]"
                        }`}
                    >
                      <span
                        style={{ fontFamily: "Inter" }}
                        className={`font-normal text-base ${afterDiscount1Type === "amount"
                          ? "text-white"
                          : "text-[#94A3B8]"
                          }`}
                      >
                        ₹
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* After Tax Discount 2 */}
            {enableAfterTaxDiscount2 && (
              <div className="flex items-center justify-between gap-[5px]">
                <span className="text-[#000000] font-medium text-base">
                  Discount 2
                </span>
                <div className="w-[222px] h-10 bg-[rgba(217,217,217,0.16)] rounded-xl relative flex items-center">
                  <input
                    type="number"
                    placeholder="0"
                    value={
                      afterDiscount2Type === "percent"
                        ? afterTaxDiscount2Percent || ""
                        : afterTaxDiscount2Amount || ""
                    }
                    disabled={disabled}
                    onChange={(e) => {
                      if (disabled) return;
                      const value = parseFloat(e.target.value) || 0;
                      const baseAmount = afterTaxTotal - afterTaxDiscount1Amount;
                      if (afterDiscount2Type === "percent") {
                        const amount = (baseAmount * value) / 100;
                        onAfterTaxDiscount2Change(value, amount);
                      } else {
                        const percent =
                          baseAmount > 0 ? (value / baseAmount) * 100 : 0;
                        onAfterTaxDiscount2Change(percent, value);
                      }
                    }}
                    onWheel={(e) => e.currentTarget.blur()}
                    className={`flex-1 bg-transparent outline-none px-4 text-sm text-[#000000] ${disabled ? "cursor-not-allowed opacity-60" : ""
                      }`}
                  />
                  <div className="absolute right-0 flex h-full">
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        if (disabled) return;
                        setAfterDiscount2Type("percent");
                      }}
                      className={`w-[38px] h-[36px] my-auto border-l border-[#F6F7FB] flex items-center justify-center cursor-pointer ${afterDiscount2Type === "percent"
                        ? "bg-[#1E293B]"
                        : "bg-[rgba(217,217,217,0.3)]"
                        }`}
                    >
                      <span
                        className={`font-semibold text-base ${afterDiscount2Type === "percent"
                          ? "text-white"
                          : "text-[#94A3B8]"
                          }`}
                      >
                        %
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        if (disabled) return;
                        setAfterDiscount2Type("amount");
                      }}
                      className={`w-[38px] h-[36px] my-auto rounded-r-[10px] flex items-center justify-center cursor-pointer ${afterDiscount2Type === "amount"
                        ? "bg-[#1E293B]"
                        : "bg-[rgba(217,217,217,0.3)]"
                        }`}
                    >
                      <span
                        style={{ fontFamily: "Inter" }}
                        className={`font-normal text-base ${afterDiscount2Type === "amount"
                          ? "text-white"
                          : "text-[#94A3B8]"
                          }`}
                      >
                        ₹
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* After Tax Adjustments */}
            {enableAfterTaxAdjustment && (
              <div className="flex items-center justify-between gap-[5px]">
                <span className="text-[#000000] font-medium text-base">
                  Adjustments
                </span>
                <div className="flex items-center justify-end gap-2 w-[155px]">
                  <button
                    type="button"
                    disabled={disabled}
                    className={`w-[9px] h-[9px] flex items-center justify-center ${disabled
                      ? "cursor-not-allowed opacity-60"
                      : "cursor-pointer"
                      }`}
                    onClick={() => {
                      if (disabled) return;
                      onAfterTaxAdjustmentChange(
                        Math.max(0, afterTaxAdjustment - 10)
                      );
                    }}
                  >
                    <svg width="9" height="2" viewBox="0 0 9 2" fill="none">
                      <path d="M0 1H9" stroke="black" strokeWidth="1.5" />
                    </svg>
                  </button>
                  <div className="w-[135px] h-10 bg-[rgba(217,217,217,0.16)] rounded-xl relative flex items-center">
                    <input
                      type="number"
                      placeholder="0.00"
                      value={afterTaxAdjustment || ""}
                      disabled={disabled}
                      onChange={(e) => {
                        if (disabled) return;
                        onAfterTaxAdjustmentChange(
                          parseFloat(e.target.value) || 0
                        );
                      }}
                      onWheel={(e) => e.currentTarget.blur()}
                      className={`flex-1 bg-transparent outline-none px-4 text-sm text-[#000000] ${disabled ? "cursor-not-allowed opacity-60" : ""
                        }`}
                    />
                    <div className="w-[38px] h-[36px] absolute right-0 bg-[#1E293B] rounded-r-[10px] flex items-center justify-center">
                      <span
                        style={{ fontFamily: "Inter" }}
                        className="text-white font-normal text-base"
                      >
                        ₹
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* After Tax Additions */}
            {enableAfterTaxAddition && (
              <div className="flex items-center justify-between gap-[5px]">
                <span className="text-[#000000] font-medium text-base">
                  Additions (If any)
                </span>
                <div className="flex items-center justify-end gap-[7px] w-[151px]">
                  <button
                    type="button"
                    disabled={disabled}
                    className={`w-[9px] h-[9px] flex items-center justify-center ${disabled
                      ? "cursor-not-allowed opacity-60"
                      : "cursor-pointer"
                      }`}
                    onClick={() => {
                      if (disabled) return;
                      onAfterTaxAdditionChange(afterTaxAddition + 10);
                    }}
                  >
                    <svg width="9" height="9" viewBox="0 0 9 9" fill="none">
                      <path
                        d="M0 4.5H9M4.5 0V9"
                        stroke="black"
                        strokeWidth="1.5"
                      />
                    </svg>
                  </button>
                  <div className="w-[135px] h-10 bg-[rgba(217,217,217,0.16)] rounded-xl relative flex items-center">
                    <input
                      type="number"
                      placeholder="0.00"
                      value={afterTaxAddition || ""}
                      disabled={disabled}
                      onChange={(e) => {
                        if (disabled) return;
                        onAfterTaxAdditionChange(
                          parseFloat(e.target.value) || 0
                        );
                      }}
                      onWheel={(e) => e.currentTarget.blur()}
                      className={`flex-1 bg-transparent outline-none px-4 text-sm text-[#000000] ${disabled ? "cursor-not-allowed opacity-60" : ""
                        }`}
                    />
                    <div className="w-[38px] h-[36px] absolute right-0 bg-[#1E293B] rounded-r-[10px] flex items-center justify-center">
                      <span
                        style={{ fontFamily: "Inter" }}
                        className="text-white font-normal text-base"
                      >
                        ₹
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Freight Amount */}
            {showFreightAmount && (
              <div className="flex items-center justify-between gap-[5px]">
                <span className="text-[#0F172A] font-semibold text-base">
                  Freight amount
                </span>
                <div className="w-[222px] h-10 bg-[rgba(217,217,217,0.16)] rounded-xl relative flex items-center">
                  <input
                    type="number"
                    placeholder="0.00"
                    value={freightAmount || ""}
                    disabled={disabled}
                    onChange={(e) => {
                      if (disabled) return;
                      onFreightAmountChange(parseFloat(e.target.value) || 0);
                    }}
                    onWheel={(e) => e.currentTarget.blur()}
                    className={`flex-1 bg-transparent outline-none px-4 text-sm text-[#000000] ${disabled ? "cursor-not-allowed opacity-60" : ""
                      }`}
                  />
                  <div className="w-[38px] h-[36px] absolute right-0 bg-[#1E293B] rounded-r-[10px] flex items-center justify-center">
                    <span
                      style={{ fontFamily: "Inter" }}
                      className="text-white font-normal text-base"
                    >
                      ₹
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Divider */}
      <div className="w-full h-0 border-t-[0.8px] border-[#94A3B8]" />

      {/* Return Bill Amount */}
      {returnBillAmount > 0 && (
        <div className="h-10 flex items-center justify-between">
          <span className="text-[#000000] font-medium text-base">
            Return Amount
          </span>
          <span className="text-[#22C55E] font-medium text-base">
            <span style={{ fontFamily: "Inter" }}>₹</span>{" "}
            {returnBillAmount.toFixed(2)}
          </span>
        </div>
      )}

      {/* Total Bill Amount */}
      <div className="h-10 flex items-center justify-between">
        <span className="text-[#000000] font-medium text-base">
          Total Bill Amount
        </span>
        <span className="text-[#1E293B] font-bold text-4xl leading-6">
          <span style={{ fontFamily: "Inter" }}>₹</span>{" "}
          {(totalBillAmount - returnBillAmount).toFixed(2)}
        </span>
      </div>
    </div>
  );
};
