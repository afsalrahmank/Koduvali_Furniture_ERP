"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { CustomDateInput } from "@/components/CustomDateInput";

export type PaymentMethod = 'upi' | 'cash' | 'card' | 'cheque' | 'bnpl' | 'both' | string;

export interface PaymentBreakdown {
  method: PaymentMethod;
  amount: number;
  transactionId?: string;
  checkNumber?: string;
  bnplTransactionId?: string;
  bnplPaymentDate?: string;
  receivedBy?: string;
  notes?: string;
  paymentDate?: string;
}

interface PaymentDetailsProps {
  selectedPaymentMethods: PaymentMethod[];
  onPaymentMethodsChange: (methods: PaymentMethod[]) => void;
  advanceAmount: number;
  onAdvanceAmountChange: (value: number) => void;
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
}

export const PaymentDetails: React.FC<PaymentDetailsProps> = ({
  selectedPaymentMethods,
  onPaymentMethodsChange,
  advanceAmount = 0,
  onAdvanceAmountChange,
  totalBillAmount = 0,
  paymentBreakdown: _paymentBreakdown = [],
  onPaymentBreakdownChange,
  paymentMethodSettings,
  disabled = false,
}) => {
  // Suppress unused variable warning - paymentBreakdown is part of the interface
  void _paymentBreakdown;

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

  // Helper to get/set custom method amount
  const getCustomMethodAmount = (method: string): string => {
    return customMethodAmounts[method] || "";
  };

  const setCustomMethodAmount = (method: string, value: string) => {
    setCustomMethodAmounts((prev) => ({ ...prev, [method]: value }));
  };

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
  const balanceAmount = totalBillAmount - advanceAmount;

  // Initialize payment method fields from paymentBreakdown prop (when loading existing order)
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
      });
    }
  }, [_paymentBreakdown, selectedPaymentMethods]);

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
        });
      }
      if (cardAmount && parseFloat(cardAmount) > 0) {
        breakdown.push({
          method: "card",
          amount: parseFloat(cardAmount),
          transactionId: cardTransactionId || undefined,
          paymentDate: now,
        });
      }
      if (chequeAmount && parseFloat(chequeAmount) > 0) {
        breakdown.push({
          method: "cheque",
          amount: parseFloat(chequeAmount),
          checkNumber: chequeRefNo || undefined,
          paymentDate: chequeDate || now,
        });
      }
      if (bnplAmount && parseFloat(bnplAmount) > 0) {
        breakdown.push({
          method: "bnpl",
          amount: parseFloat(bnplAmount),
          bnplTransactionId: bnplTransactionId || undefined,
          bnplPaymentDate: bnplPaymentDate || undefined,
          paymentDate: now,
        });
      }
      // Add custom methods
      Object.entries(customMethodAmounts).forEach(([method, amount]) => {
        if (amount && parseFloat(amount) > 0) {
          breakdown.push({
            method: method as PaymentMethod,
            amount: parseFloat(amount),
            paymentDate: now,
          });
        }
      });
    } else if (selectedMethod && advanceAmount > 0) {
      // Single payment method with advance amount
      if (selectedMethod === "upi") {
        breakdown.push({
          method: "upi",
          amount: advanceAmount,
          transactionId: upiTransactionId || undefined,
          paymentDate: now,
        });
      } else if (selectedMethod === "card") {
        breakdown.push({
          method: "card",
          amount: advanceAmount,
          transactionId: cardTransactionId || undefined,
          paymentDate: now,
        });
      } else if (selectedMethod === "cheque") {
        breakdown.push({
          method: "cheque",
          amount: advanceAmount,
          checkNumber: chequeRefNo || undefined,
          paymentDate: chequeDate || now,
        });
      } else if (selectedMethod === "bnpl") {
        breakdown.push({
          method: "bnpl",
          amount: advanceAmount,
          bnplTransactionId: bnplTransactionId || undefined,
          bnplPaymentDate: bnplPaymentDate || undefined,
          paymentDate: now,
        });
      } else if (selectedMethod === "cash") {
        breakdown.push({
          method: "cash",
          amount: advanceAmount,
          paymentDate: now,
        });
      } else {
        // Custom method
        breakdown.push({
          method: selectedMethod,
          amount: advanceAmount,
          paymentDate: now,
        });
      }
    }

    if (onPaymentBreakdownChange) {
      onPaymentBreakdownChange(breakdown);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    selectedMethod,
    advanceAmount,
    upiTransactionId,
    cardTransactionId,
    chequeRefNo,
    chequeDate,
    cashAmount,
    upiAmount,
    cardAmount,
    chequeAmount,
    bnplAmount,
    bnplTransactionId,
    bnplPaymentDate,
    customMethodAmounts,
    isBaseMethod,
  ]);

  return (
    <div className="flex flex-col gap-8 w-[496px]">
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
              disabled={disabled}
              className={`border rounded-xl px-4 py-[11px] transition-all ${
                selectedPaymentMethods.includes(method)
                  ? "bg-[#4F46E5] border-[#4F46E5]"
                  : "bg-[rgba(79,70,229,0.05)] border-[rgba(79,70,229,0.5)]"
              } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
            >
              <span
                className={`font-semibold text-base uppercase ${
                  selectedPaymentMethods.includes(method)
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
          </div>
        )}

        {selectedMethod === "cheque" && (
          <div className="flex flex-col gap-2 mt-2">
            <div className="flex flex-col gap-1">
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
                className="outline-none bg-[#F5F5F5] rounded-lg h-12 px-4 text-sm text-[#1E293B]"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[#1E293B] font-semibold text-sm">
                Cheque Ref. No.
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
                className="outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-12 px-4 text-sm text-[#1E293B]"
              />
            </div>
          </div>
        )}

        {selectedMethod === "bnpl" && (
          <div className="flex flex-col gap-2 mt-2">
            <div className="flex flex-col gap-1">
              <label className="text-[#1E293B] font-semibold text-sm">
                BNPL Transaction ID
              </label>
              <input
                type="text"
                placeholder="Enter BNPL Transaction ID"
                value={bnplTransactionId}
                onChange={(e) => {
                  if (disabled) return;
                  setBnplTransactionId(e.target.value);
                }}
                disabled={disabled}
                className="outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-12 px-4 text-sm text-[#1E293B]"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[#1E293B] font-semibold text-sm">
                Payment Date
              </label>
              <CustomDateInput
                value={bnplPaymentDate}
                onChange={(e) => {
                  if (disabled) return;
                  setBnplPaymentDate(e.target.value);
                }}
                disabled={disabled}
                className="outline-none bg-[#F5F5F5] rounded-lg h-12 px-4 text-sm text-[#1E293B]"
              />
            </div>
          </div>
        )}

        {selectedMethod === "both" && (
          <div className="flex flex-col gap-3 mt-2">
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
                    <div className="flex flex-col gap-1">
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
                        className="outline-none bg-[#F5F5F5] rounded-lg h-12 px-4 text-sm text-[#1E293B]"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[#1E293B] font-semibold text-sm">
                        Cheque Ref. No.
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
                        className="outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-12 px-4 text-sm text-[#1E293B]"
                      />
                    </div>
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
                    <div className="flex flex-col gap-1">
                      <label className="text-[#1E293B] font-semibold text-sm">
                        BNPL Transaction ID
                      </label>
                      <input
                        type="text"
                        placeholder="Enter BNPL Transaction ID"
                        value={bnplTransactionId}
                        onChange={(e) => {
                          if (disabled) return;
                          setBnplTransactionId(e.target.value);
                        }}
                        disabled={disabled}
                        className="outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-12 px-4 text-sm text-[#1E293B]"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[#1E293B] font-semibold text-sm">
                        Payment Date
                      </label>
                      <CustomDateInput
                        value={bnplPaymentDate}
                        onChange={(e) => {
                          if (disabled) return;
                          setBnplPaymentDate(e.target.value);
                        }}
                        disabled={disabled}
                        className="outline-none bg-[#F5F5F5] rounded-lg h-12 px-4 text-sm text-[#1E293B]"
                      />
                    </div>
                  </>
                )}
              </>
            )}
            {/* Custom Methods */}
            {paymentMethods.filter((m) => !isBaseMethod(m) && m !== "both").map((customMethod) => (
              <div key={customMethod} className="flex flex-col gap-1">
                <label className="text-[#1E293B] font-semibold text-sm">
                  {customMethod.toUpperCase()} Amount
                </label>
                <input
                  type="number"
                  placeholder={`Enter ${customMethod.toUpperCase()} Amount`}
                  value={getCustomMethodAmount(customMethod)}
                  onChange={(e) => {
                    if (disabled) return;
                    setCustomMethodAmount(customMethod, e.target.value);
                  }}
                  disabled={disabled}
                  onWheel={(e) => e.currentTarget.blur()}
                  className="outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-12 px-4 text-sm text-[#1E293B]"
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Advance Amount Input */}
      {selectedMethod && selectedMethod !== "both" && (
        <div className="flex flex-col gap-2">
          <div className="flex flex-col gap-1">
            <label className="text-[#1E293B] font-semibold text-sm">
              Advance Amount
            </label>
            <input
              type="number"
              placeholder="Enter Advance Amount"
              value={advanceAmount || ""}
              disabled={disabled}
              onChange={(e) => {
                if (disabled) return;
                onAdvanceAmountChange(parseFloat(e.target.value) || 0);
              }}
              onWheel={(e) => e.currentTarget.blur()}
              className={`outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-12 px-4 text-sm text-[#1E293B] ${
                disabled ? "cursor-not-allowed opacity-60" : ""
              }`}
            />
          </div>
          {/* Balance Amount Display */}
          <div className="text-sm font-medium text-[#22C55E]">
            Balance Amount: ₹{balanceAmount.toFixed(2)}
          </div>
        </div>
      )}
    </div>
  );
};
