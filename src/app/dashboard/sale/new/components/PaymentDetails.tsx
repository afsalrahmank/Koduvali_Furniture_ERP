"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { PaymentMethod, PaymentBreakdown } from "../types/saleTypes";
import { CreateReturnModal } from "./CreateReturnModal";
import { CustomDateInput } from "@/components/CustomDateInput";
import BankAccountSelector from "@/components/BankAccountSelector";

interface PaymentDetailsProps {
  selectedPaymentMethods: PaymentMethod[];
  onPaymentMethodsChange: (methods: PaymentMethod[]) => void;
  isFullyPaid: boolean;
  onFullyPaidChange: (value: boolean) => void;
  returnRef: string;
  onReturnRefChange: (value: string) => void;
  returnBillAmount?: number;
  onReturnCreated?: (returnNumber: string, returnAmount: number) => void;
  customerNote: string;
  onCustomerNoteChange: (value: string) => void;
  paidAmount?: number;
  onPaidAmountChange?: (value: number) => void;
  totalBillAmount?: number;
  paymentBreakdown?: PaymentBreakdown[];
  onPaymentBreakdownChange?: (breakdown: PaymentBreakdown[]) => void;
  invoiceSettings?: {
    invoiceEnableReturnOption?: boolean;
    invoiceEnableReturnRef?: boolean;
    invoiceEnableSaleNote?: boolean;
  } | null;
  paymentMethodSettings?: {
    paymentMethodEnableUPI?: boolean;
    paymentMethodEnableCard?: boolean;
    paymentMethodEnableCash?: boolean;
    paymentMethodEnableCheque?: boolean;
    paymentMethodEnableBNPL?: boolean;
    paymentMethodCustomMethods?: string[] | null;
  } | null;
  disabled?: boolean;
  onAddService?: () => void;
  accounts?: Array<{ id: string; code: string; name: string }>;
  depositAccountCode?: string;
  onDepositAccountSelect?: (accountCode: string) => void;
}

export const PaymentDetails: React.FC<PaymentDetailsProps> = ({
  selectedPaymentMethods,
  onPaymentMethodsChange,
  isFullyPaid,
  onFullyPaidChange,
  returnRef,
  onReturnRefChange,
  returnBillAmount = 0,
  onReturnCreated,
  customerNote,
  onCustomerNoteChange,
  paidAmount = 0,
  onPaidAmountChange,
  totalBillAmount = 0,
  paymentBreakdown: _paymentBreakdown = [],
  onPaymentBreakdownChange,
  invoiceSettings,
  paymentMethodSettings,
  disabled = false,
  onAddService,
  accounts = [],
  depositAccountCode = "",
  onDepositAccountSelect,
}) => {
  // Suppress unused variable warning - paymentBreakdown is part of the interface
  void _paymentBreakdown;

  // Deposit-to dropdown open state
  const [isDepositDropdownOpen, setIsDepositDropdownOpen] = React.useState(false);
  const depositDropdownRef = React.useRef<HTMLDivElement>(null);
  const [depositSearch, setDepositSearch] = React.useState("");

  // Close deposit dropdown on outside click
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (depositDropdownRef.current && !depositDropdownRef.current.contains(event.target as Node)) {
        setIsDepositDropdownOpen(false);
        setDepositSearch("");
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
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

  const showReturnOption = invoiceSettings?.invoiceEnableReturnOption !== false; // Default to true
  const showSaleNote = invoiceSettings?.invoiceEnableSaleNote !== false; // Default to true

  // Separate state for each payment method
  const [upiTransactionId, setUpiTransactionId] = useState("");
  const [cardTransactionId, setCardTransactionId] = useState("");
  const [chequeDate, setChequeDate] = useState("");
  const [chequeRefNo, setChequeRefNo] = useState("");
  const [bnplTransactionId, setBnplTransactionId] = useState("");
  const [bnplPaymentDate, setBnplPaymentDate] = useState("");

  // For "both" option - base methods
  const [cashAmount, setCashAmount] = useState("");
  const [upiAmount, setUpiAmount] = useState("");
  const [cardAmount, setCardAmount] = useState("");
  const [chequeAmount, setChequeAmount] = useState("");
  const [bnplAmount, setBnplAmount] = useState("");

  // For "both" option - custom methods (dynamic state)
  const [customMethodAmounts, setCustomMethodAmounts] = useState<Record<string, string>>({});

  // Bank Account States
  const [upiBankAccountId, setUpiBankAccountId] = useState("");
  const [cardBankAccountId, setCardBankAccountId] = useState("");
  const [chequeBankAccountId, setChequeBankAccountId] = useState("");
  const [bnplBankAccountId, setBnplBankAccountId] = useState("");
  const [bothBankAccounts, setBothBankAccounts] = useState<Record<string, string>>({});

  const setBothBankAccount = (method: string, accountId: string) => {
    setBothBankAccounts((prev) => ({ ...prev, [method]: accountId }));
  };

  // Helper to get/set custom method amount
  const getCustomMethodAmount = (method: string): string => {
    return customMethodAmounts[method] || "";
  };

  const setCustomMethodAmount = (method: string, value: string) => {
    setCustomMethodAmounts((prev) => ({ ...prev, [method]: value }));
  };

  // Return modal state
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);

  const togglePaymentMethod = (method: PaymentMethod) => {
    if (disabled) return;
    // Only allow one payment method to be selected at a time
    if (selectedPaymentMethods.includes(method)) {
      // If clicking the already selected method, deselect it
      onPaymentMethodsChange([]);
    } else {
      // Select only this method
      onPaymentMethodsChange([method]);
    }
  };


  const selectedMethod = selectedPaymentMethods[0];
  const balanceAmount = totalBillAmount - returnBillAmount - paidAmount;

  // Initialize payment method fields from paymentBreakdown prop (when loading existing invoice)
  useEffect(() => {
    if (!_paymentBreakdown || _paymentBreakdown.length === 0) return;

    console.log("=== PaymentDetails: Initializing from paymentBreakdown ===");
    console.log("Payment Breakdown:", _paymentBreakdown);
    console.log("Selected Payment Methods:", selectedPaymentMethods);

    // If there's only one payment method in breakdown, populate single method fields
    if (_paymentBreakdown.length === 1) {
      const payment = _paymentBreakdown[0];

      if (payment.method === "upi" && payment.transactionId) {
        setUpiTransactionId(payment.transactionId);
      } else if (payment.method === "card" && payment.transactionId) {
        setCardTransactionId(payment.transactionId);
      } else if (payment.method === "cheque") {
        if (payment.checkNumber) setChequeRefNo(payment.checkNumber);
        if (payment.paymentDate) {
          const date = new Date(payment.paymentDate);
          setChequeDate(date.toISOString().split('T')[0]);
        }
      } else if (payment.method === "bnpl") {
        if (payment.bnplTransactionId) setBnplTransactionId(payment.bnplTransactionId);
        if (payment.bnplPaymentDate) setBnplPaymentDate(payment.bnplPaymentDate);
      }

      // Populate bank account IDs for single method
      if (payment.bankAccountId) {
        if (payment.method === "upi") setUpiBankAccountId(payment.bankAccountId);
        else if (payment.method === "card") setCardBankAccountId(payment.bankAccountId);
        else if (payment.method === "cheque") setChequeBankAccountId(payment.bankAccountId);
        else if (payment.method === "bnpl") setBnplBankAccountId(payment.bankAccountId);
      }
    }
    // If there are multiple payment methods, populate "both" option fields
    else if (_paymentBreakdown.length > 1) {
      _paymentBreakdown.forEach((payment) => {
        const amount = String(payment.amount || "");

        if (payment.method === "cash") {
          setCashAmount(amount);
        } else if (payment.method === "upi") {
          setUpiAmount(amount);
          if (payment.transactionId) setUpiTransactionId(payment.transactionId);
        } else if (payment.method === "card") {
          setCardAmount(amount);
          if (payment.transactionId) setCardTransactionId(payment.transactionId);
        } else if (payment.method === "cheque") {
          setChequeAmount(amount);
          if (payment.checkNumber) setChequeRefNo(payment.checkNumber);
          if (payment.paymentDate) {
            const date = new Date(payment.paymentDate);
            setChequeDate(date.toISOString().split('T')[0]);
          }
        } else if (payment.method === "bnpl") {
          setBnplAmount(amount);
          if (payment.bnplTransactionId) setBnplTransactionId(payment.bnplTransactionId);
          if (payment.bnplPaymentDate) setBnplPaymentDate(payment.bnplPaymentDate);
        } else {
          // Custom method
          setCustomMethodAmount(payment.method, amount);
        }

        if (payment.bankAccountId) {
          setBothBankAccount(payment.method, payment.bankAccountId);
        }
      });
    }
  }, [_paymentBreakdown, selectedPaymentMethods]);

  // Sync paidAmount with totalBillAmount when fully paid
  useEffect(() => {
    if (isFullyPaid && onPaidAmountChange && totalBillAmount > 0) {
      onPaidAmountChange(totalBillAmount - returnBillAmount);
    }
  }, [isFullyPaid, totalBillAmount, returnBillAmount, onPaidAmountChange]);


  // Update payment breakdown whenever payment details change
  useEffect(() => {
    const breakdown: PaymentBreakdown[] = [];
    const now = new Date().toISOString();

    if (selectedMethod === "both") {
      // Handle "both" - multiple payment methods
      if (cashAmount && parseFloat(cashAmount) > 0) {
        breakdown.push({
          method: "cash",
          amount: parseFloat(cashAmount),
          paymentDate: now,
        });
      }
      if (upiAmount && parseFloat(upiAmount) > 0) {
        breakdown.push({
          method: "upi",
          amount: parseFloat(upiAmount),
          transactionId: upiTransactionId || undefined,
          paymentDate: now,
          bankAccountId: bothBankAccounts["upi"] || undefined,
        });
      }
      if (cardAmount && parseFloat(cardAmount) > 0) {
        breakdown.push({
          method: "card",
          amount: parseFloat(cardAmount),
          transactionId: cardTransactionId || undefined,
          paymentDate: now,
          bankAccountId: bothBankAccounts["card"] || undefined,
        });
      }
      if (chequeAmount && parseFloat(chequeAmount) > 0) {
        breakdown.push({
          method: "cheque",
          amount: parseFloat(chequeAmount),
          checkNumber: chequeRefNo || undefined,
          paymentDate: now,
          bankAccountId: bothBankAccounts["cheque"] || undefined,
        });
      }
      if (bnplAmount && parseFloat(bnplAmount) > 0) {
        breakdown.push({
          method: "bnpl",
          amount: parseFloat(bnplAmount),
          bnplTransactionId: bnplTransactionId || undefined,
          bnplPaymentDate: bnplPaymentDate || undefined,
          paymentDate: now,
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
      const amount = totalBillAmount - returnBillAmount;

      if (selectedMethod === "upi") {
        breakdown.push({
          method: "upi",
          amount,
          transactionId: upiTransactionId || undefined,
          paymentDate: now,
          bankAccountId: upiBankAccountId || undefined,
        });
      } else if (selectedMethod === "card") {
        breakdown.push({
          method: "card",
          amount,
          transactionId: cardTransactionId || undefined,
          paymentDate: now,
          bankAccountId: cardBankAccountId || undefined,
        });
      } else if (selectedMethod === "cash") {
        breakdown.push({
          method: "cash",
          amount,
          paymentDate: now,
        });
      } else if (selectedMethod === "cheque") {
        breakdown.push({
          method: "cheque",
          amount,
          checkNumber: chequeRefNo || undefined,
          paymentDate: now,
          bankAccountId: chequeBankAccountId || undefined,
        });
      } else if (selectedMethod === "bnpl") {
        breakdown.push({
          method: "bnpl",
          amount,
          bnplTransactionId: bnplTransactionId || undefined,
          bnplPaymentDate: bnplPaymentDate || undefined,
          paymentDate: now,
          bankAccountId: bnplBankAccountId || undefined,
        });
      } else if (selectedMethod && !isBaseMethod(selectedMethod)) {
        // Custom method
        breakdown.push({
          method: selectedMethod,
          amount,
          paymentDate: now,
          bankAccountId: bothBankAccounts[selectedMethod] || undefined,
        });
      }
    } else if (selectedMethod === "bnpl") {
      // BNPL is a special case - include breakdown with paidAmount
      // since it's a deferred payment method (Buy Now Pay Later)
      // The paidAmount may be 0 (credit) or partial payment
      breakdown.push({
        method: "bnpl",
        amount: paidAmount,
        bnplTransactionId: bnplTransactionId || undefined,
        bnplPaymentDate: bnplPaymentDate || undefined,
        paymentDate: now,
        bankAccountId: bnplBankAccountId || undefined,
      });
    } else if (selectedMethod && paidAmount > 0) {
      // Partial payment
      if (selectedMethod === "upi") {
        breakdown.push({
          method: "upi",
          amount: paidAmount,
          transactionId: upiTransactionId || undefined,
          paymentDate: now,
          bankAccountId: upiBankAccountId || undefined,
        });
      } else if (selectedMethod === "card") {
        breakdown.push({
          method: "card",
          amount: paidAmount,
          transactionId: cardTransactionId || undefined,
          paymentDate: now,
          bankAccountId: cardBankAccountId || undefined,
        });
      } else if (selectedMethod === "cash") {
        breakdown.push({
          method: "cash",
          amount: paidAmount,
          paymentDate: now,
        });
      } else if (selectedMethod === "cheque") {
        breakdown.push({
          method: "cheque",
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
          bankAccountId: bothBankAccounts[selectedMethod] || undefined,
        });
      }
    }

    if (onPaymentBreakdownChange) {
      onPaymentBreakdownChange(breakdown);
    }
  }, [
    selectedMethod,
    isFullyPaid,
    paidAmount,
    totalBillAmount,
    upiTransactionId,
    cardTransactionId,
    chequeRefNo,
    cashAmount,
    upiAmount,
    cardAmount,
    chequeAmount,
    bnplAmount,
    bnplTransactionId,
    bnplPaymentDate,
    chequeDate,
    customMethodAmounts,
    onPaymentBreakdownChange,
    isBaseMethod,
    returnBillAmount,
    upiBankAccountId,
    cardBankAccountId,
    chequeBankAccountId,
    bnplBankAccountId,
    bothBankAccounts,
  ]);

  return (
    <div className="flex flex-col gap-8 w-[496px]">
      {/* Action Buttons Row */}
      <div className="flex items-center gap-2">
        {showReturnOption && (
          <button
            onClick={() => !disabled && setIsReturnModalOpen(true)}
            disabled={disabled}
            className={`bg-[rgba(79,70,229,0.05)] border border-[#4F46E5] rounded-xl px-4 py-[11px] ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
          >
            <span className="text-[#4F46E5] font-semibold text-base">
              Create a Return
            </span>
          </button>
        )}
        <button className="bg-[rgba(100,116,139,0.05)] border border-[#64748B] rounded-xl px-4 py-[11px] flex items-center gap-[10px]">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <circle cx="9" cy="9" r="7.5" stroke="#64748B" strokeWidth="1.5" />
            <path d="M6 9H12M9 6V12" stroke="#64748B" strokeWidth="1.5" />
          </svg>
          <span className="text-[#64748B] font-semibold text-base">
            Unknown items
          </span>
        </button>
        <button
          onClick={() => onAddService?.()}
          className="flex flex-row justify-center items-center gap-[10px] bg-[rgba(16,185,129,0.05)] border-[0.5px] border-[#10B981] rounded-xl"
          style={{
            fontFamily: "DM Sans",
            width: "140px",
            height: "48px",
            paddingTop: "11px",
            paddingRight: "16px",
            paddingBottom: "11px",
            paddingLeft: "16px",
          }}
        >
          <span className="text-[#10B981] font-semibold text-base leading-[21px]">
            Add a Service
          </span>
        </button>
      </div>


      {/* Return Reference */}
      <div className="flex flex-col gap-1 w-[496px]">
        <label className="text-[#0F172A] font-semibold text-base leading-[21px]">
          Return Ref #
        </label>
        <div className="bg-[rgba(217,217,217,0.16)] rounded-[14px] h-12 px-6 flex items-center">
          <input
            type="text"
            value={returnRef}
            onChange={(e) => {
              if (disabled || returnBillAmount > 0) return;
              onReturnRefChange(e.target.value);
            }}
            disabled={disabled || returnBillAmount > 0}
            placeholder="Enter return reference number"
            className={`bg-transparent outline-none w-full text-base text-[#64748B] placeholder:text-[#94A3B8] ${disabled || returnBillAmount > 0 ? "cursor-not-allowed opacity-60" : ""
              }`}
          />
        </div>
        {/* Return Bill Amount Display */}
        {returnBillAmount > 0 && (
          <div className="flex flex-col gap-0.5 mt-1">
            <div className="text-sm font-medium text-[#22C55E]">
              Return Amount: ₹{returnBillAmount.toFixed(2)}
            </div>
          </div>
        )}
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
              onClick={() => togglePaymentMethod(method)}
              className={`border rounded-xl px-4 py-[11px] transition-all ${selectedPaymentMethods.includes(method)
                ? "bg-[#4F46E5] border-[#4F46E5]"
                : "bg-[rgba(79,70,229,0.05)] border-[rgba(79,70,229,0.5)]"
                }`}
            >
              <span
                className={`font-semibold text-base uppercase ${selectedPaymentMethods.includes(method)
                  ? "text-white"
                  : "text-[#4F46E5]"
                  }`}
              >
                {method === "both" ? "both" : method.toUpperCase()}
              </span>
            </button>
          ))}
        </div>

        {/* Conditional Fields Based on Payment Method */}
        {selectedMethod === "upi" && (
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
              className="outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-12 px-4 text-sm text-[#1E293B]"
            />
            <BankAccountSelector
              value={upiBankAccountId}
              onChange={setUpiBankAccountId}
              disabled={disabled}
              className="mt-2"
            />
          </div>
        )}

        {selectedMethod === "card" && (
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
              className="outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-12 px-4 text-sm text-[#1E293B]"
            />
            <BankAccountSelector
              value={cardBankAccountId}
              onChange={setCardBankAccountId}
              disabled={disabled}
              className="mt-2"
            />
          </div>
        )}

        {selectedMethod === "cheque" && (
          <div className="flex gap-3 mt-2">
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
                className="outline-none bg-[#F5F5F5] rounded-lg h-11 px-4 text-sm text-[#1E293B]"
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
                className="outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-11 px-4 text-sm text-[#1E293B]"
              />
              <BankAccountSelector
                value={chequeBankAccountId}
                onChange={setChequeBankAccountId}
                disabled={disabled}
                className="mt-2"
              />
            </div>
          </div>
        )}

        {selectedMethod === "bnpl" && (
          <div className="flex gap-3 mt-2">
            <div className="flex flex-col gap-1 flex-1">
              <label className="text-[#1E293B] font-semibold text-sm">
                BNPL Payment Date
              </label>
              <CustomDateInput
                value={bnplPaymentDate}
                onChange={(e) => {
                  if (disabled) return;
                  setBnplPaymentDate(e.target.value);
                }}
                disabled={disabled}
                className="outline-none bg-[#F5F5F5] rounded-lg h-11 px-4 text-sm text-[#1E293B]"
              />
            </div>
            <div className="flex flex-col gap-1 flex-1">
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
                className="outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-11 px-4 text-sm text-[#1E293B]"
              />
              <BankAccountSelector
                value={bnplBankAccountId}
                onChange={setBnplBankAccountId}
                disabled={disabled}
                className="mt-2"
              />
            </div>
          </div>
        )}

        {selectedMethod === "both" && (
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
                  className="outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-12 px-4 text-sm text-[#1E293B]"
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
                    className="outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-12 px-4 text-sm text-[#1E293B]"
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
                      className="outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-12 px-4 text-sm text-[#1E293B]"
                    />
                    <BankAccountSelector
                      value={bothBankAccounts["upi"] || ""}
                      onChange={(id) => setBothBankAccount("upi", id)}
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
                    className="outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-12 px-4 text-sm text-[#1E293B]"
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
                      className="outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-12 px-4 text-sm text-[#1E293B]"
                    />
                    <BankAccountSelector
                      value={bothBankAccounts["card"] || ""}
                      onChange={(id) => setBothBankAccount("card", id)}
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
                    className="outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-12 px-4 text-sm text-[#1E293B]"
                  />
                </div>
                {chequeAmount && parseFloat(chequeAmount) > 0 && (
                  <>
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
                          className="outline-none bg-[#F5F5F5] rounded-lg h-11 px-4 text-sm text-[#1E293B]"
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
                          className="outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-11 px-4 text-sm text-[#1E293B]"
                        />
                      </div>
                    </div>
                    <BankAccountSelector
                      value={bothBankAccounts["cheque"] || ""}
                      onChange={(id) => setBothBankAccount("cheque", id)}
                      disabled={disabled}
                      className="mt-2"
                    />
                  </>
                )}
              </>
            )}
            {baseMethods.includes("bnpl") && (
              <>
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
                    className="outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-12 px-4 text-sm text-[#1E293B]"
                  />
                </div>
                {bnplAmount && parseFloat(bnplAmount) > 0 && (
                  <>
                    <div className="flex gap-3">
                      <div className="flex flex-col gap-1 flex-1">
                        <label className="text-[#1E293B] font-semibold text-sm">
                          BNPL Payment Date
                        </label>
                        <CustomDateInput
                          value={bnplPaymentDate}
                          onChange={(e) => {
                            if (disabled) return;
                            setBnplPaymentDate(e.target.value);
                          }}
                          disabled={disabled}
                          className="outline-none bg-[#F5F5F5] rounded-lg h-11 px-4 text-sm text-[#1E293B]"
                        />
                      </div>
                      <div className="flex flex-col gap-1 flex-1">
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
                          className="outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-11 px-4 text-sm text-[#1E293B]"
                        />
                      </div>
                    </div>
                    <BankAccountSelector
                      value={bothBankAccounts["bnpl"] || ""}
                      onChange={(id) => setBothBankAccount("bnpl", id)}
                      disabled={disabled}
                      className="mt-2"
                    />
                  </>
                )}
              </>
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
                    className="outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-12 px-4 text-sm text-[#1E293B]"
                  />
                  <BankAccountSelector
                    value={bothBankAccounts[method] || ""}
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
                  disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"
                }`}
                onClick={() => {
                  if (disabled) return;
                  setIsDepositDropdownOpen(!isDepositDropdownOpen);
                  if (!isDepositDropdownOpen) setDepositSearch("");
                }}
              >
                <span className="text-[#1E293B] font-semibold text-base truncate">
                  {accounts.find((a) => a.code === depositAccountCode)
                    ? `${accounts.find((a) => a.code === depositAccountCode)!.code} - ${accounts.find((a) => a.code === depositAccountCode)!.name}`
                    : "Select account"}
                </span>
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  className="text-[#64748B] flex-shrink-0"
                  style={{
                    transform: isDepositDropdownOpen ? "rotate(180deg)" : "rotate(0deg)",
                    transition: "transform 0.2s ease",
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
                        depositSearch.trim() === "" ||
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
                                ? "bg-[rgba(79,70,229,0.05)]"
                                : "hover:bg-[rgba(217,217,217,0.16)]"
                            }`}
                            onClick={() => {
                              onDepositAccountSelect?.(account.code);
                              setIsDepositDropdownOpen(false);
                              setDepositSearch("");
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
            className={`border rounded-xl px-4 py-[11px] transition-all ${isFullyPaid
              ? "bg-[#4F46E5] border-[#4F46E5]"
              : "bg-[rgba(79,70,229,0.05)] border-[rgba(79,70,229,0.5)]"
              }`}
          >
            <span
              className={`font-semibold text-base ${isFullyPaid ? "text-white" : "text-[#4F46E5]"
                }`}
            >
              Yes
            </span>
          </button>
          <button
            onClick={() => {
              if (disabled) return;
              onFullyPaidChange(false);
            }}
            disabled={disabled}
            className={`border rounded-xl px-4 py-[11px] transition-all ${!isFullyPaid
              ? "bg-[#4F46E5] border-[#4F46E5]"
              : "bg-[rgba(79,70,229,0.05)] border-[rgba(79,70,229,0.5)]"
              }`}
          >
            <span
              className={`font-semibold text-base ${!isFullyPaid ? "text-white" : "text-[#4F46E5]"
                }`}
            >
              No
            </span>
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
                value={paidAmount || ""}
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
      {showSaleNote && (
        <div className="flex flex-col gap-2">
          <label
            htmlFor="customerNote"
            className="text-[#1E293B] font-medium text-[15px] leading-5 -tracking-[2%]"
          >
            Customer Note
          </label>
          <textarea
            id="customerNote"
            value={customerNote}
            onChange={(e) => {
              if (disabled) return;
              onCustomerNoteChange(e.target.value);
            }}
            disabled={disabled}
            placeholder="Enter a note for the customer..."
            className={`w-full px-4 py-2.5 bg-[#FBFBFB] border border-[#E0E0E0] rounded-[10px] text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#4F46E5] transition-all h-24 resize-none ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
          />
        </div>
      )}

      {/* Create Return Modal */}
      <CreateReturnModal
        isOpen={isReturnModalOpen}
        onClose={() => setIsReturnModalOpen(false)}
        onSave={() => {
          // Modal handles the save logic
        }}
        onReturnCreated={(returnNumber, returnAmount) => {
          onReturnRefChange(returnNumber);
          if (onReturnCreated) {
            onReturnCreated(returnNumber, returnAmount);
          }
        }}
      />
    </div>
  );
};

export default PaymentDetails;
