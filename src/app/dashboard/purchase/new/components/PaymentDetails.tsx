"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { PaymentMethod, PaymentBreakdown } from '../types/purchaseTypes';
import { CustomDateInput } from "@/components/CustomDateInput";
import BankAccountSelector from "@/components/BankAccountSelector";

interface PaymentDetailsProps {
  selectedPaymentMethods: PaymentMethod[];
  onPaymentMethodsChange: (methods: PaymentMethod[]) => void;
  isFullyPaid: boolean;
  onFullyPaidChange: (value: boolean) => void;
  returnRef: string;
  onReturnRefChange: (value: string) => void;
  vendorNote: string;
  onVendorNoteChange: (value: string) => void;
  paidAmount?: number;
  onPaidAmountChange?: (value: number) => void;
  totalBillAmount?: number;
  paymentBreakdown?: PaymentBreakdown[];
  onPaymentBreakdownChange?: (breakdown: PaymentBreakdown[]) => void;
  paymentMethodSettings?: {
    paymentMethodEnableUPI?: boolean;
    paymentMethodEnableCard?: boolean;
    paymentMethodEnableCash?: boolean;
    paymentMethodEnableCheque?: boolean;
    paymentMethodEnableBNPL?: boolean;
    paymentMethodCustomMethods?: string[] | null;
  } | null;
  disabled?: boolean;
  accounts?: Array<{ id: string; code: string; name: string }>;
  depositAccountCode?: string;
  onDepositAccountSelect?: (accountCode: string) => void;
}

const PaymentDetailsBase: React.FC<PaymentDetailsProps> = ({
  selectedPaymentMethods,
  onPaymentMethodsChange,
  isFullyPaid,
  onFullyPaidChange,
  returnRef,
  onReturnRefChange,
  vendorNote,
  onVendorNoteChange,
  paidAmount = 0,
  onPaidAmountChange,
  totalBillAmount = 0,
  paymentBreakdown: _paymentBreakdown = [],
  onPaymentBreakdownChange,
  paymentMethodSettings,
  disabled = false,
  accounts = [],
  depositAccountCode = '',
  onDepositAccountSelect,
}) => {
  // Deposit-to dropdown open state
  const [isDepositDropdownOpen, setIsDepositDropdownOpen] = React.useState(false);
  const depositDropdownRef = React.useRef<HTMLDivElement>(null);
  const [depositSearch, setDepositSearch] = React.useState('');

  // Close deposit dropdown on outside click
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (depositDropdownRef.current && !depositDropdownRef.current.contains(event.target as Node)) {
        setIsDepositDropdownOpen(false);
        setDepositSearch('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Build payment methods list based on settings
  const { paymentMethods, baseMethods } = useMemo(() => {
    const methods: PaymentMethod[] = [];
    const base: PaymentMethod[] = [];

    if (paymentMethodSettings?.paymentMethodEnableCash !== false) {
      methods.push("cash");
      base.push("cash");
    }
    if (paymentMethodSettings?.paymentMethodEnableUPI !== false) {
      methods.push("upi");
      base.push("upi");
    }
    if (paymentMethodSettings?.paymentMethodEnableCard !== false) {
      methods.push("card");
      base.push("card");
    }
    if (paymentMethodSettings?.paymentMethodEnableCheque !== false) {
      methods.push("cheque");
      base.push("cheque");
    }
    if (paymentMethodSettings?.paymentMethodEnableBNPL !== false) {
      methods.push("bnpl");
      base.push("bnpl");
    }

    // Add custom methods (normalize to lowercase)
    if (paymentMethodSettings?.paymentMethodCustomMethods && paymentMethodSettings.paymentMethodCustomMethods.length > 0) {
      paymentMethodSettings.paymentMethodCustomMethods.forEach((customMethod) => {
        const normalizedMethod = customMethod.toLowerCase();
        if (!base.includes(normalizedMethod as PaymentMethod) && normalizedMethod !== "both") {
          methods.push(normalizedMethod);
        }
      });
    }

    // "both" option is always available if multiple methods are enabled
    if (methods.length > 1) {
      methods.push("both");
    }

    // If no settings, use defaults
    if (methods.length === 0) {
      methods.push("upi", "card", "cash", "cheque", "bnpl", "both");
      base.push("upi", "card", "cash", "cheque", "bnpl");
    }

    return { paymentMethods: methods, baseMethods: base };
  }, [paymentMethodSettings]);

  // Helper to check if a method is a base method
  const isBaseMethod = useCallback((method: PaymentMethod): boolean => {
    return baseMethods.includes(method);
  }, [baseMethods]);

  // Separate state for each payment method
  const [upiTransactionId, setUpiTransactionId] = useState('');
  const [cardTransactionId, setCardTransactionId] = useState('');
  const [chequeDate, setChequeDate] = useState('');
  const [chequeRefNo, setChequeRefNo] = useState('');
  const [bnplTransactionId, setBnplTransactionId] = useState('');
  const [bnplDate, setBnplDate] = useState('');

  // Bank Account States
  const [upiBankAccountId, setUpiBankAccountId] = useState('');
  const [cardBankAccountId, setCardBankAccountId] = useState('');
  const [chequeBankAccountId, setChequeBankAccountId] = useState('');
  const [bnplBankAccountId, setBnplBankAccountId] = useState('');
  const [bothBankAccounts, setBothBankAccounts] = useState<Record<string, string>>({});

  const setBothBankAccount = (method: string, accountId: string) => {
    setBothBankAccounts((prev) => ({ ...prev, [method]: accountId }));
  };

  // For "both" option - base methods
  const [cashAmount, setCashAmount] = useState('');
  const [upiAmount, setUpiAmount] = useState('');
  const [cardAmount, setCardAmount] = useState('');
  const [chequeAmount, setChequeAmount] = useState('');
  const [bnplAmount, setBnplAmount] = useState('');

  // For "both" option - custom methods (dynamic state)
  const [customMethodAmounts, setCustomMethodAmounts] = useState<Record<string, string>>({});

  // Helper to get/set custom method amount
  const getCustomMethodAmount = (method: string): string => {
    return customMethodAmounts[method] || "";
  };

  const setCustomMethodAmount = (method: string, value: string) => {
    setCustomMethodAmounts((prev) => ({ ...prev, [method]: value }));
  };

  // Ensure we only hydrate local state from existing payment breakdown once
  const hasHydratedFromBreakdown = useRef(false);

  // Hydrate local payment-related state from incoming paymentBreakdown (e.g. when viewing/editing existing invoice)
  useEffect(() => {
    if (hasHydratedFromBreakdown.current) return;
    if (!_paymentBreakdown || _paymentBreakdown.length === 0) return;

    const breakdown = _paymentBreakdown as PaymentBreakdown[];

    // Determine which methods are present in the breakdown
    const methodsInBreakdown = Array.from(
      new Set(
        breakdown
          .map((pb) => pb.method)
          .filter((m): m is PaymentMethod => !!m)
      )
    );

    const totalPaid = breakdown.reduce(
      (sum, pb) => sum + (Number(pb.amount) || 0),
      0
    );

    // If multiple methods were used, treat as "both"
    if (methodsInBreakdown.length > 1) {
      if (onPaymentMethodsChange) {
        onPaymentMethodsChange(["both"]);
      }

      breakdown.forEach((pb) => {
        const amountStr = String(pb.amount ?? "");
        switch (pb.method) {
          case "cash":
            setCashAmount(amountStr);
            break;
          case "upi":
            setUpiAmount(amountStr);
            if (pb.transactionId) {
              setUpiTransactionId(pb.transactionId);
            }
            break;
          case "card":
            setCardAmount(amountStr);
            if (pb.transactionId) {
              setCardTransactionId(pb.transactionId);
            }
            break;
          case "cheque":
            setChequeAmount(amountStr);
            if (pb.checkNumber) {
              setChequeRefNo(pb.checkNumber);
            }
            break;
          case "bnpl":
            setBnplAmount(amountStr);
            break;
          default: {
            const methodKey = String(pb.method);
            setCustomMethodAmount(methodKey, amountStr);
            break;
          }
        }
      });
    } else if (methodsInBreakdown.length === 1) {
      const method = methodsInBreakdown[0];
      if (onPaymentMethodsChange) {
        onPaymentMethodsChange([method]);
      }

      const firstEntry = breakdown[0];
      const amountStr = String(firstEntry.amount ?? totalPaid);

      switch (method) {
        case "cash":
          if (isFullyPaid) {
            // For full cash payment, paidAmount usually equals totalBillAmount,
            // but we hydrate in case we're displaying an existing invoice.
            if (onPaidAmountChange) {
              onPaidAmountChange(totalPaid);
            }
          }
          break;
        case "upi":
          if (firstEntry.transactionId) {
            setUpiTransactionId(firstEntry.transactionId);
          }
          break;
        case "card":
          if (firstEntry.transactionId) {
            setCardTransactionId(firstEntry.transactionId);
          }
          break;
        case "cheque":
          if (firstEntry.checkNumber) {
            setChequeRefNo(firstEntry.checkNumber);
          }
          break;
        case "bnpl":
          if (firstEntry.transactionId) {
            setBnplTransactionId(firstEntry.transactionId);
          }
          if (firstEntry.paymentDate) {
            // Store as simple YYYY-MM-DD string for the date input
            setBnplDate(String(firstEntry.paymentDate).substring(0, 10));
          }
          break;
        default: {
          const methodKey = String(method);
          setCustomMethodAmount(methodKey, amountStr);
          break;
        }
      }
    }

    // Also ensure paidAmount reflects the breakdown if a handler is provided
    if (onPaidAmountChange && totalPaid > 0) {
      onPaidAmountChange(totalPaid);
    }

    hasHydratedFromBreakdown.current = true;
  }, [
    _paymentBreakdown,
    isFullyPaid,
    onPaidAmountChange,
    onPaymentMethodsChange,
  ]);

  const selectPaymentMethod = (method: PaymentMethod) => {
    if (disabled) return;
    // Only one payment method can be selected at a time
    onPaymentMethodsChange([method]);
  };

  const selectedMethod = selectedPaymentMethods[0];
  const balanceAmount = totalBillAmount - paidAmount;

  // Sync paidAmount with totalBillAmount when fully paid
  useEffect(() => {
    if (isFullyPaid && onPaidAmountChange && totalBillAmount > 0) {
      onPaidAmountChange(totalBillAmount);
    }
  }, [isFullyPaid, totalBillAmount, onPaidAmountChange]);

  // Calculate and update paidAmount when "both" is selected and amounts are entered
  useEffect(() => {
    if (selectedMethod === 'both' && !isFullyPaid && onPaidAmountChange) {
      let total = 0;

      // Sum all base method amounts
      if (cashAmount && parseFloat(cashAmount) > 0) {
        total += parseFloat(cashAmount);
      }
      if (upiAmount && parseFloat(upiAmount) > 0) {
        total += parseFloat(upiAmount);
      }
      if (cardAmount && parseFloat(cardAmount) > 0) {
        total += parseFloat(cardAmount);
      }
      if (chequeAmount && parseFloat(chequeAmount) > 0) {
        total += parseFloat(chequeAmount);
      }
      if (bnplAmount && parseFloat(bnplAmount) > 0) {
        total += parseFloat(bnplAmount);
      }

      // Sum all custom method amounts
      Object.values(customMethodAmounts).forEach((amount) => {
        if (amount && parseFloat(amount) > 0) {
          total += parseFloat(amount);
        }
      });

      // Update paidAmount with the calculated total
      onPaidAmountChange(total);
    }
  }, [selectedMethod, isFullyPaid, cashAmount, upiAmount, cardAmount, chequeAmount, bnplAmount, customMethodAmounts, onPaidAmountChange]);

  // Update payment breakdown whenever payment details change
  useEffect(() => {
    const breakdown: PaymentBreakdown[] = [];
    const now = new Date().toISOString();

    if (selectedMethod === 'both') {
      // Handle "both" - multiple payment methods
      if (cashAmount && parseFloat(cashAmount) > 0) {
        breakdown.push({
          method: 'cash',
          amount: parseFloat(cashAmount),
          paymentDate: now,
        });
      }
      if (upiAmount && parseFloat(upiAmount) > 0) {
        breakdown.push({
          method: 'upi',
          amount: parseFloat(upiAmount),
          transactionId: upiTransactionId || undefined,
          paymentDate: now,
          bankAccountId: bothBankAccounts['upi'] || undefined,
        });
      }
      if (cardAmount && parseFloat(cardAmount) > 0) {
        breakdown.push({
          method: 'card',
          amount: parseFloat(cardAmount),
          transactionId: cardTransactionId || undefined,
          paymentDate: now,
          bankAccountId: bothBankAccounts['card'] || undefined,
        });
      }
      if (chequeAmount && parseFloat(chequeAmount) > 0) {
        breakdown.push({
          method: 'cheque',
          amount: parseFloat(chequeAmount),
          checkNumber: chequeRefNo || undefined,
          paymentDate: now,
          bankAccountId: bothBankAccounts['cheque'] || undefined,
        });
      }
      if (bnplAmount && parseFloat(bnplAmount) > 0) {
        breakdown.push({
          method: 'bnpl',
          amount: parseFloat(bnplAmount),
          transactionId: bnplTransactionId || undefined,
          paymentDate: bnplDate || now,
          bankAccountId: bnplBankAccountId || undefined,
        });
      }
      // Add custom methods
      Object.entries(customMethodAmounts).forEach(([method, amount]) => {
        if (amount && parseFloat(amount) > 0) {
          breakdown.push({
            method: method as PaymentMethod,
            amount: parseFloat(amount),
            paymentDate: now,
            bankAccountId: bothBankAccounts[method] || undefined,
          });
        }
      });
    } else if (selectedMethod && isFullyPaid) {
      // Single payment method with full payment
      const amount = totalBillAmount;

      if (selectedMethod === 'upi') {
        breakdown.push({
          method: 'upi',
          amount,
          transactionId: upiTransactionId || undefined,
          paymentDate: now,
          bankAccountId: upiBankAccountId || undefined,
        });
      } else if (selectedMethod === 'card') {
        breakdown.push({
          method: 'card',
          amount,
          transactionId: cardTransactionId || undefined,
          paymentDate: now,
          bankAccountId: cardBankAccountId || undefined,
        });
      } else if (selectedMethod === 'cash') {
        breakdown.push({
          method: 'cash',
          amount,
          paymentDate: now,
        });
      } else if (selectedMethod === 'cheque') {
        breakdown.push({
          method: 'cheque',
          amount,
          checkNumber: chequeRefNo || undefined,
          paymentDate: now,
          bankAccountId: chequeBankAccountId || undefined,
        });
      } else if (selectedMethod && !isBaseMethod(selectedMethod)) {
        // Custom method
        breakdown.push({
          method: selectedMethod,
          amount,
          paymentDate: now,
          bankAccountId: upiBankAccountId || undefined, // Fallback to UPI bank account if any
        });
      }
    } else if (selectedMethod === 'bnpl') {
      // BNPL should always record a breakdown entry when selected,
      // even if paidAmount is currently 0 (unpaid credit case).
      breakdown.push({
        method: 'bnpl',
        amount: paidAmount || 0,
        transactionId: bnplTransactionId || undefined,
        paymentDate: bnplDate || now,
        bankAccountId: bnplBankAccountId || undefined,
      });
    } else if (selectedMethod && paidAmount > 0) {
      // Partial payment for other methods
      if (selectedMethod === 'upi') {
        breakdown.push({
          method: 'upi',
          amount: paidAmount,
          transactionId: upiTransactionId || undefined,
          paymentDate: now,
          bankAccountId: upiBankAccountId || undefined,
        });
      } else if (selectedMethod === 'card') {
        breakdown.push({
          method: 'card',
          amount: paidAmount,
          transactionId: cardTransactionId || undefined,
          paymentDate: now,
          bankAccountId: cardBankAccountId || undefined,
        });
      } else if (selectedMethod === 'cash') {
        breakdown.push({
          method: 'cash',
          amount: paidAmount,
          paymentDate: now,
        });
      } else if (selectedMethod === 'cheque') {
        breakdown.push({
          method: 'cheque',
          amount: paidAmount,
          checkNumber: chequeRefNo || undefined,
          paymentDate: now,
          bankAccountId: chequeBankAccountId || undefined,
        });
      } else if (selectedMethod && !isBaseMethod(selectedMethod)) {
        // Custom method
        breakdown.push({
          method: selectedMethod,
          amount: paidAmount,
          paymentDate: now,
          bankAccountId: upiBankAccountId || undefined, // Fallback to UPI bank account if any
        });
      }
    }

    if (onPaymentBreakdownChange) {
      onPaymentBreakdownChange(breakdown);
    }
  }, [selectedMethod, isFullyPaid, paidAmount, totalBillAmount, upiTransactionId, cardTransactionId,
    chequeRefNo, cashAmount, upiAmount, cardAmount, chequeAmount, bnplAmount, customMethodAmounts,
    onPaymentBreakdownChange, isBaseMethod, bnplDate, bnplTransactionId,
    bnplBankAccountId, bothBankAccounts, cardBankAccountId, chequeBankAccountId, upiBankAccountId]);


  return (
    <div className="flex flex-col gap-8 w-[496px]">
      {/* Action Buttons Row */}
      <div className="flex items-center gap-2">
        <button className="bg-[rgba(79,70,229,0.05)] border border-[#4F46E5] rounded-xl px-4 py-[11px]">
          <span className="text-[#4F46E5] font-semibold text-base">
            Create a Return
          </span>
        </button>
        <button className="bg-[rgba(100,116,139,0.05)] border border-[#64748B] rounded-xl px-4 py-[11px] flex items-center gap-[10px]">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <circle
              cx="9"
              cy="9"
              r="7.5"
              stroke="#64748B"
              strokeWidth="1.5"
            />
            <path d="M6 9H12M9 6V12" stroke="#64748B" strokeWidth="1.5" />
          </svg>
          <span className="text-[#64748B] font-semibold text-base">
            Unknown items
          </span>
        </button>
      </div>

      {/* Return Reference */}
      <div className="flex justify-between items-center gap-12">
        <div className="flex justify-between items-center gap-12 w-[496px]">
          <div className="flex flex-col gap-1 flex-1">
            <label className="text-[#0F172A] font-semibold text-base leading-[21px]">
              Return Ref #
            </label>
            <div className="bg-[rgba(217,217,217,0.16)] rounded-[14px] h-12 px-6 flex items-center">
              <input
                type="text"
                value={returnRef}
                onChange={(e) => {
                  if (disabled) return;
                  onReturnRefChange(e.target.value);
                }}
                disabled={disabled}
                placeholder="Enter return reference number"
                className={`bg-transparent outline-none w-full text-base text-[#94A3B8] placeholder:text-[#94A3B8] ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Payment Method */}
      <div className="flex flex-col gap-4">
        <h3 className="text-[#000000] font-bold text-lg leading-[23px]">
          Payment Method
        </h3>
        <div className="flex items-center gap-3 flex-wrap">
          {paymentMethods.map((method) => (
            <button
              key={method}
              onClick={() => selectPaymentMethod(method)}
              className={`border rounded-xl px-4 py-[11px] transition-all ${selectedPaymentMethods.includes(method)
                ? 'bg-[#4F46E5] border-[#4F46E5]'
                : 'bg-[rgba(79,70,229,0.05)] border-[rgba(79,70,229,0.5)]'
                }`}
            >
              <span className={`font-semibold text-base uppercase ${selectedPaymentMethods.includes(method) ? 'text-white' : 'text-[#4F46E5]'
                }`}>
                {method === "both" ? "both" : method.toUpperCase()}
              </span>
            </button>
          ))}
        </div>

        {/* Conditional Fields Based on Payment Method */}
        {selectedMethod === 'upi' && (
          <div className="flex flex-col gap-1 mt-2">
            <label className="text-[#1E293B] font-semibold text-sm">
              UPI Transaction ID
            </label>
            <input
              type="text"
              placeholder="Enter Transaction Reference Number"
              value={upiTransactionId}
              onChange={(e) => {
                if (disabled) return;
                setUpiTransactionId(e.target.value);
              }}
              disabled={disabled}
              className={`outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-12 px-4 text-sm text-[#1E293B] ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
            />
            <BankAccountSelector
              value={upiBankAccountId}
              onChange={setUpiBankAccountId}
              disabled={disabled}
              className="mt-2"
            />
          </div>
        )}

        {selectedMethod === 'card' && (
          <div className="flex flex-col gap-1 mt-2">
            <label className="text-[#1E293B] font-semibold text-sm">
              Transaction ID
            </label>
            <input
              type="text"
              placeholder="Enter Transaction Reference Number"
              value={cardTransactionId}
              onChange={(e) => {
                if (disabled) return;
                setCardTransactionId(e.target.value);
              }}
              disabled={disabled}
              className={`outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-12 px-4 text-sm text-[#1E293B] ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
            />
            <BankAccountSelector
              value={cardBankAccountId}
              onChange={setCardBankAccountId}
              disabled={disabled}
              className="mt-2"
            />
          </div>
        )}

        {selectedMethod === 'cheque' && (
          <div className="flex flex-col gap-2 mt-2">
            <div className="flex gap-3">
              <div className="flex flex-col gap-1 flex-1">
                <label className="text-[#1E293B] font-semibold text-sm">
                  Cheque Date
                </label>
                <CustomDateInput
                  value={chequeDate}
                  onChange={(e) => {
                    if (disabled) return;
                    setChequeDate(e.target.value);
                  }}
                  disabled={disabled}
                  className={`outline-none bg-[#F5F5F5] rounded-lg h-11 px-4 text-sm text-[#1E293B] ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
                />
              </div>
              <div className="flex flex-col gap-1 flex-1">
                <label className="text-[#1E293B] font-semibold text-sm">
                  Cheque Ref No.
                </label>
                <input
                  type="text"
                  placeholder="Enter Cheque Reference Number"
                  value={chequeRefNo}
                  onChange={(e) => {
                    if (disabled) return;
                    setChequeRefNo(e.target.value);
                  }}
                  disabled={disabled}
                  className={`outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-11 px-4 text-sm text-[#1E293B] ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
                />
              </div>
            </div>
            <BankAccountSelector
              value={chequeBankAccountId}
              onChange={setChequeBankAccountId}
              disabled={disabled}
            />
          </div>
        )}

        {selectedMethod === 'bnpl' && (
          <div className="flex flex-col gap-2 mt-2">
            <div className="flex flex-col gap-1">
              <label className="text-[#1E293B] font-semibold text-sm">
                BNPL Transaction ID
              </label>
              <input
                type="text"
                placeholder="Enter BNPL Transaction Reference Number"
                value={bnplTransactionId}
                onChange={(e) => {
                  if (disabled) return;
                  setBnplTransactionId(e.target.value);
                }}
                disabled={disabled}
                className={`outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-12 px-4 text-sm text-[#1E293B] ${disabled ? "cursor-not-allowed opacity-60" : ""
                  }`}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[#1E293B] font-semibold text-sm">
                BNPL Payment Date
              </label>
              <CustomDateInput
                value={bnplDate || ""}
                onChange={(e) => {
                  if (disabled) return;
                  setBnplDate(e.target.value);
                }}
                disabled={disabled}
                className={`outline-none bg-[#F5F5F5] rounded-lg h-11 px-4 text-sm text-[#1E293B] ${disabled ? "cursor-not-allowed opacity-60" : ""
                  }`}
              />
            </div>
            <BankAccountSelector
              value={bnplBankAccountId}
              onChange={setBnplBankAccountId}
              disabled={disabled}
              className="mt-2"
            />
          </div>
        )}

        {selectedMethod === 'both' && (
          <div className="flex flex-col gap-3 mt-2">
            {/* Base method amounts */}
            {baseMethods.includes("cash") && (
              <div className="flex flex-col gap-1">
                <label className="text-[#1E293B] font-semibold text-sm">
                  Cash Amount
                </label>
                <input
                  type="number"
                  placeholder="Enter Cash Amount"
                  value={cashAmount}
                  onChange={(e) => {
                    if (disabled) return;
                    setCashAmount(e.target.value);
                  }}
                  disabled={disabled}
                  onWheel={(e) => e.currentTarget.blur()}
                  className={`outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-12 px-4 text-sm text-[#1E293B] ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
                />
              </div>
            )}
            {baseMethods.includes("upi") && (
              <>
                <div className="flex flex-col gap-1">
                  <label className="text-[#1E293B] font-semibold text-sm">
                    UPI Amount
                  </label>
                  <input
                    type="number"
                    placeholder="Enter UPI Amount"
                    value={upiAmount}
                    onChange={(e) => {
                      if (disabled) return;
                      setUpiAmount(e.target.value);
                    }}
                    disabled={disabled}
                    onWheel={(e) => e.currentTarget.blur()}
                    className={`outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-12 px-4 text-sm text-[#1E293B] ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
                  />
                </div>
                {upiAmount && parseFloat(upiAmount) > 0 && (
                  <div className="flex flex-col gap-1">
                    <label className="text-[#1E293B] font-semibold text-sm">
                      UPI Transaction ID
                    </label>
                    <input
                      type="text"
                      placeholder="Enter Transaction Reference Number"
                      value={upiTransactionId}
                      onChange={(e) => {
                        if (disabled) return;
                        setUpiTransactionId(e.target.value);
                      }}
                      disabled={disabled}
                      className={`outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-12 px-4 text-sm text-[#1E293B] ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
                    />
                    <BankAccountSelector
                      value={bothBankAccounts['upi'] || ''}
                      onChange={(id) => setBothBankAccount('upi', id)}
                      disabled={disabled}
                      className="mt-2"
                    />
                  </div>
                )}
              </>
            )}
            {baseMethods.includes("card") && (
              <>
                <div className="flex flex-col gap-1">
                  <label className="text-[#1E293B] font-semibold text-sm">
                    Card Amount
                  </label>
                  <input
                    type="number"
                    placeholder="Enter Card Amount"
                    value={cardAmount}
                    onChange={(e) => {
                      if (disabled) return;
                      setCardAmount(e.target.value);
                    }}
                    disabled={disabled}
                    onWheel={(e) => e.currentTarget.blur()}
                    className={`outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-12 px-4 text-sm text-[#1E293B] ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
                  />
                </div>
                {cardAmount && parseFloat(cardAmount) > 0 && (
                  <div className="flex flex-col gap-1">
                    <label className="text-[#1E293B] font-semibold text-sm">
                      Card Transaction ID
                    </label>
                    <input
                      type="text"
                      placeholder="Enter Transaction Reference Number"
                      value={cardTransactionId}
                      onChange={(e) => {
                        if (disabled) return;
                        setCardTransactionId(e.target.value);
                      }}
                      disabled={disabled}
                      className={`outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-12 px-4 text-sm text-[#1E293B] ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
                    />
                    <BankAccountSelector
                      value={bothBankAccounts['card'] || ''}
                      onChange={(id) => setBothBankAccount('card', id)}
                      disabled={disabled}
                      className="mt-2"
                    />
                  </div>
                )}
              </>
            )}
            {baseMethods.includes("cheque") && (
              <>
                <div className="flex flex-col gap-1">
                  <label className="text-[#1E293B] font-semibold text-sm">
                    Cheque Amount
                  </label>
                  <input
                    type="number"
                    placeholder="Enter Cheque Amount"
                    value={chequeAmount}
                    onChange={(e) => {
                      if (disabled) return;
                      setChequeAmount(e.target.value);
                    }}
                    disabled={disabled}
                    onWheel={(e) => e.currentTarget.blur()}
                    className={`outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-12 px-4 text-sm text-[#1E293B] ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
                  />
                </div>
                {chequeAmount && parseFloat(chequeAmount) > 0 && (
                  <div className="flex flex-col gap-2">
                    <div className="flex gap-3">
                      <div className="flex flex-col gap-1 flex-1">
                        <label className="text-[#1E293B] font-semibold text-sm">
                          Cheque Date
                        </label>
                        <CustomDateInput
                          value={chequeDate}
                          onChange={(e) => {
                            if (disabled) return;
                            setChequeDate(e.target.value);
                          }}
                          disabled={disabled}
                          className={`outline-none bg-[#F5F5F5] rounded-lg h-11 px-4 text-sm text-[#1E293B] ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
                        />
                      </div>
                      <div className="flex flex-col gap-1 flex-1">
                        <label className="text-[#1E293B] font-semibold text-sm">
                          Cheque Ref No.
                        </label>
                        <input
                          type="text"
                          placeholder="Enter Cheque Reference Number"
                          value={chequeRefNo}
                          onChange={(e) => {
                            if (disabled) return;
                            setChequeRefNo(e.target.value);
                          }}
                          disabled={disabled}
                          className={`outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-11 px-4 text-sm text-[#1E293B] ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
                        />
                      </div>
                    </div>
                    <BankAccountSelector
                      value={bothBankAccounts['cheque'] || ''}
                      onChange={(id) => setBothBankAccount('cheque', id)}
                      disabled={disabled}
                      className="mt-2"
                    />
                  </div>
                )}
              </>
            )}
            {baseMethods.includes("bnpl") && (
              <div className="flex flex-col gap-1">
                <label className="text-[#1E293B] font-semibold text-sm">
                  BNPL Amount
                </label>
                <input
                  type="number"
                  placeholder="Enter BNPL Amount"
                  value={bnplAmount}
                  onChange={(e) => {
                    if (disabled) return;
                    setBnplAmount(e.target.value);
                  }}
                  disabled={disabled}
                  onWheel={(e) => e.currentTarget.blur()}
                  className={`outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-12 px-4 text-sm text-[#1E293B] ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
                />
                <BankAccountSelector
                  value={bnplBankAccountId}
                  onChange={setBnplBankAccountId}
                  disabled={disabled}
                  className="mt-2"
                />
              </div>
            )}
            {/* Custom method amounts */}
            {paymentMethods
              .filter((method) => method !== "both" && !isBaseMethod(method))
              .map((method) => (
                <div key={method} className="flex flex-col gap-1">
                  <label className="text-[#1E293B] font-semibold text-sm">
                    {method.charAt(0).toUpperCase() + method.slice(1)} Amount
                  </label>
                  <input
                    type="number"
                    placeholder={`Enter ${method.charAt(0).toUpperCase() + method.slice(1)} Amount`}
                    value={getCustomMethodAmount(method)}
                    onChange={(e) => {
                      if (disabled) return;
                      setCustomMethodAmount(method, e.target.value);
                    }}
                    disabled={disabled}
                    onWheel={(e) => e.currentTarget.blur()}
                    className={`outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-12 px-4 text-sm text-[#1E293B] ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
                  />
                  <BankAccountSelector
                    value={bothBankAccounts[method] || ''}
                    onChange={(id) => setBothBankAccount(method, id)}
                    disabled={disabled}
                    className="mt-2"
                  />
                </div>
              ))}
          </div>
        )}
      </div>

      {/* Fully Paid */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h3 className="text-[#000000] font-bold text-lg leading-[23px]">
            Fully Paid
          </h3>

          {/* Deposit to dropdown — inline with Fully Paid heading */}
          <div className="flex items-center gap-3">
            <h3 className="text-[#000000] font-bold text-lg leading-[23px] whitespace-nowrap">
              Deposit to
            </h3>
            <div className="relative" ref={depositDropdownRef}>
              <div
                className={`bg-[rgba(217,217,217,0.16)] rounded-[12px] h-[46px] px-4 flex items-center justify-between gap-2 w-[240px] ${
                  disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
                }`}
                onClick={() => {
                  if (disabled) return;
                  setIsDepositDropdownOpen(!isDepositDropdownOpen);
                  if (!isDepositDropdownOpen) setDepositSearch('');
                }}
              >
                <span className="text-[#1E293B] font-semibold text-base truncate">
                  {accounts.find((a) => a.code === depositAccountCode)
                    ? `${accounts.find((a) => a.code === depositAccountCode)!.code} - ${accounts.find((a) => a.code === depositAccountCode)!.name}`
                    : 'Select account'}
                </span>
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  className="text-[#64748B] flex-shrink-0"
                  style={{
                    transform: isDepositDropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                    transition: 'transform 0.2s ease',
                  }}
                >
                  <path d="M6 8.59L12 14.59L18 8.59" stroke="currentColor" strokeWidth="2" />
                </svg>
              </div>

              {/* Deposit Accounts Dropdown Menu */}
              {isDepositDropdownOpen && !disabled && (
                <div className="absolute top-full right-0 mt-2 w-[300px] bg-white rounded-[14px] shadow-xl border border-[rgba(148,163,184,0.3)] overflow-hidden z-20">
                  {/* Search input */}
                  <div className="px-3 py-2 border-b border-[rgba(148,163,184,0.15)]">
                    <input
                      type="text"
                      autoFocus
                      placeholder="Search accounts..."
                      value={depositSearch}
                      onChange={(e) => setDepositSearch(e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                      className="w-full bg-[#F5F5F5] rounded-lg px-3 py-2 text-sm text-[#1E293B] placeholder:text-[#94A3B8] outline-none focus:ring-2 focus:ring-[rgba(79,70,229,0.3)]"
                    />
                  </div>
                  {/* List */}
                  <div className="max-h-[200px] overflow-y-auto">
                    {accounts.length === 0 ? (
                      <div className="px-4 py-3 text-[#94A3B8] text-sm">Loading accounts...</div>
                    ) : (() => {
                      const filtered = accounts.filter((a) =>
                        depositSearch.trim() === '' ||
                        a.code.toLowerCase().includes(depositSearch.toLowerCase()) ||
                        a.name.toLowerCase().includes(depositSearch.toLowerCase())
                      );
                      return filtered.length === 0 ? (
                        <div className="px-4 py-3 text-[#94A3B8] text-sm">No accounts found</div>
                      ) : (
                        filtered.map((account) => (
                          <div
                            key={account.id}
                            className={`px-4 py-3 cursor-pointer transition-colors border-b border-[rgba(148,163,184,0.1)] last:border-b-0 ${
                              depositAccountCode === account.code
                                ? 'bg-[rgba(79,70,229,0.05)]'
                                : 'hover:bg-[rgba(217,217,217,0.16)]'
                            }`}
                            onClick={() => {
                              onDepositAccountSelect?.(account.code);
                              setIsDepositDropdownOpen(false);
                              setDepositSearch('');
                            }}
                          >
                            <span className="text-[#1E293B] font-medium text-sm">
                              {account.code} - {account.name}
                            </span>
                          </div>
                        ))
                      );
                    })()}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              if (disabled) return;
              onFullyPaidChange(true);
            }}
            disabled={disabled}
            className={`border rounded-xl px-4 py-[11px] transition-all ${disabled ? 'cursor-not-allowed opacity-60' : ''} ${isFullyPaid
              ? 'bg-[#4F46E5] border-[#4F46E5]'
              : 'bg-[rgba(79,70,229,0.05)] border-[rgba(79,70,229,0.5)]'
              }`}
          >
            <span className={`font-semibold text-base ${isFullyPaid ? 'text-white' : 'text-[#4F46E5]'
              }`}>Yes</span>
          </button>
          <button
            onClick={() => {
              if (disabled) return;
              onFullyPaidChange(false);
            }}
            disabled={disabled}
            className={`border rounded-xl px-4 py-[11px] transition-all ${disabled ? 'cursor-not-allowed opacity-60' : ''} ${!isFullyPaid
              ? 'bg-[#4F46E5] border-[#4F46E5]'
              : 'bg-[rgba(79,70,229,0.05)] border-[rgba(79,70,229,0.5)]'
              }`}
          >
            <span className={`font-semibold text-base ${!isFullyPaid ? 'text-white' : 'text-[#4F46E5]'
              }`}>No</span>
          </button>
        </div>

        {/* Paid Amount Input - Show when Fully Paid is No */}
        {!isFullyPaid && (
          <div className="flex flex-col gap-2 mt-2">
            <div className="flex flex-col gap-1">
              <label className="text-[#1E293B] font-semibold text-sm">
                Paid Amount
              </label>
              <input
                type="number"
                placeholder="Enter Paid Amount"
                value={paidAmount || ''}
                disabled={disabled}
                onChange={(e) => {
                  if (disabled) return;
                  onPaidAmountChange?.(parseFloat(e.target.value) || 0);
                }}
                onWheel={(e) => e.currentTarget.blur()}
                className={`outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-12 px-4 text-sm text-[#1E293B] ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
              />
            </div>
            {/* Balance Amount Display */}
            <div className="text-sm font-medium text-[#22C55E]">
              Balance Amount: ₹{balanceAmount.toFixed(2)}
            </div>
          </div>
        )}
      </div>

      {/* Vendor Note */}
      <div className="flex flex-col gap-2">
        <span className="text-[#000000] font-bold text-lg leading-[23px]">
          Vender Note
        </span>
        <div className="bg-[rgba(217,217,217,0.16)] rounded-[14px] p-4 h-[120px]">
          <textarea
            value={vendorNote}
            onChange={(e) => {
              if (disabled) return;
              onVendorNoteChange(e.target.value);
            }}
            disabled={disabled}
            placeholder="Enter sales notes (If any)"
            className={`bg-transparent outline-none w-full h-full resize-none text-base text-[#94A3B8] placeholder:text-[#94A3B8] ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
          />
        </div>
      </div>
    </div>
  );
};
export const PaymentDetails = React.memo(PaymentDetailsBase);
