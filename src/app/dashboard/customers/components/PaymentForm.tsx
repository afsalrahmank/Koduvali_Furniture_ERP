"use client";

import React, { useState, useEffect, useMemo } from "react";
import { X } from "lucide-react";
import Image from "next/image";
import { useSettingsContext } from "@/app/dashboard/settings/context/SettingsContext";
import { CustomDateInput } from "@/components/CustomDateInput";

interface PaymentFormProps {
  invoiceNumber: string;
  totalAmountDue: string;
  onClose: () => void;
  onSave: (paymentData: PaymentFormData) => void;
  isLoading?: boolean;
  error?: string | null;
}

export interface PaymentFormData {
  paymentAmount: string;
  receiverName: string;
  receiverPhone: string;
  paymentMethod: string; // Can be "UPI" | "Card" | "Cash" | "Cheque" | "BNPL" | "Both" | custom method name
  notes: string;
  transactionId?: string;
  chequeDate?: string;
  chequeRefNo?: string;
  // For "both" option
  cashAmount?: string;
  upiAmount?: string;
  cardAmount?: string;
  chequeAmount?: string;
  bnplAmount?: string;
  upiTransactionId?: string;
  cardTransactionId?: string;
  chequeDateBoth?: string;
  chequeRefNoBoth?: string;
  // Custom method amounts (dynamic)
  [key: string]: string | undefined;
}

export function PaymentForm({
  invoiceNumber,
  totalAmountDue,
  onClose,
  onSave,
  isLoading = false,
  error,
}: PaymentFormProps) {
  const { paymentMethodSettings } = useSettingsContext();
  
  // Build payment methods list based on settings
  const paymentMethods = useMemo(() => {
    const methods: string[] = [];
    const baseMethods: string[] = [];
    
    if (paymentMethodSettings?.paymentMethodEnableCash !== false) {
      methods.push("Cash");
      baseMethods.push("Cash");
    }
    if (paymentMethodSettings?.paymentMethodEnableUPI !== false) {
      methods.push("UPI");
      baseMethods.push("UPI");
    }
    if (paymentMethodSettings?.paymentMethodEnableCard !== false) {
      methods.push("Card");
      baseMethods.push("Card");
    }
    if (paymentMethodSettings?.paymentMethodEnableCheque !== false) {
      methods.push("Cheque");
      baseMethods.push("Cheque");
    }
    if (paymentMethodSettings?.paymentMethodEnableBNPL !== false) {
      methods.push("BNPL");
      baseMethods.push("BNPL");
    }
    
    // Add custom methods (keep original case for display)
    if (paymentMethodSettings?.paymentMethodCustomMethods && paymentMethodSettings.paymentMethodCustomMethods.length > 0) {
      paymentMethodSettings.paymentMethodCustomMethods.forEach((customMethod) => {
        if (!baseMethods.includes(customMethod) && customMethod !== "Both") {
          methods.push(customMethod);
        }
      });
    }
    
    // "both" option is always available if multiple methods are enabled
    if (methods.length > 1) {
      methods.push("Both");
    }

    // If no settings, use defaults
    if (methods.length === 0) {
      methods.push("UPI", "Card", "Cash", "Cheque", "BNPL", "Both");
      baseMethods.push("UPI", "Card", "Cash", "Cheque", "BNPL");
    }
    
    return { methods, baseMethods };
  }, [paymentMethodSettings]);
  
  // Helper to check if a method is a base method
  const isBaseMethod = (method: string): boolean => {
    return paymentMethods.baseMethods.includes(method);
  };

  const [formData, setFormData] = useState<PaymentFormData>({
    paymentAmount: "",
    receiverName: "",
    receiverPhone: "",
    paymentMethod: paymentMethods.methods[0] || "UPI",
    notes: "",
  });
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [transactionId, setTransactionId] = useState("");
  const [chequeDate, setChequeDate] = useState("");
  const [chequeRefNo, setChequeRefNo] = useState("");

  // For "both" option - base methods
  const [cashAmount, setCashAmount] = useState("");
  const [upiAmount, setUpiAmount] = useState("");
  const [cardAmount, setCardAmount] = useState("");
  const [chequeAmount, setChequeAmount] = useState("");
  const [bnplAmount, setBnplAmount] = useState("");
  const [upiTransactionId, setUpiTransactionId] = useState("");
  const [cardTransactionId, setCardTransactionId] = useState("");
  const [chequeDateBoth, setChequeDateBoth] = useState("");
  const [chequeRefNoBoth, setChequeRefNoBoth] = useState("");
  
  // For "both" option - custom methods (dynamic state)
  const [customMethodAmounts, setCustomMethodAmounts] = useState<Record<string, string>>({});
  
  // Helper to get/set custom method amount
  const getCustomMethodAmount = (method: string): string => {
    return customMethodAmounts[method] || "";
  };
  
  const setCustomMethodAmount = (method: string, value: string) => {
    setCustomMethodAmounts((prev) => ({ ...prev, [method]: value }));
  };

  // Auto-calculate payment amount when "Both" is selected
  useEffect(() => {
    if (formData.paymentMethod === "Both") {
      const baseAmounts = [cashAmount, upiAmount, cardAmount, chequeAmount, bnplAmount].map(
        (amt) => {
          const num = parseFloat(amt.replace(/[₹,\s]/g, "") || "0");
          return isNaN(num) ? 0 : num;
        }
      );
      
      const customAmounts = Object.values(customMethodAmounts).map(
        (amt) => {
          const num = parseFloat(amt.replace(/[₹,\s]/g, "") || "0");
          return isNaN(num) ? 0 : num;
        }
      );

      const total = [...baseAmounts, ...customAmounts].reduce((sum, amt) => sum + amt, 0);

      // Update payment amount with the sum
      if (total > 0) {
        setFormData((prev) => ({
          ...prev,
          paymentAmount: total.toFixed(2),
        }));
      } else {
        setFormData((prev) => ({
          ...prev,
          paymentAmount: "",
        }));
      }
    }
  }, [cashAmount, upiAmount, cardAmount, chequeAmount, bnplAmount, customMethodAmounts, formData.paymentMethod]);

  const handlePaymentMethodChange = (method: string) => {
    // Clear conditional fields when payment method changes
    setTransactionId("");
    setChequeDate("");
    setChequeRefNo("");
    setCashAmount("");
    setUpiAmount("");
    setCardAmount("");
    setChequeAmount("");
    setBnplAmount("");
    setUpiTransactionId("");
    setCardTransactionId("");
    setChequeDateBoth("");
    setChequeRefNoBoth("");
    setCustomMethodAmounts({});
    setFormData({ ...formData, paymentMethod: method, paymentAmount: "" });
  };

  const handlePaymentAmountChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const value = e.target.value;
    // Only allow numbers and decimal point
    const numericValue = value.replace(/[^0-9.]/g, "");
    // Prevent multiple decimal points
    const parts = numericValue.split(".");
    const formattedValue =
      parts.length > 2
        ? parts[0] + "." + parts.slice(1).join("")
        : numericValue;
    setFormData({ ...formData, paymentAmount: formattedValue });
  };

  const handleReceiverNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Only allow alphabets and spaces
    const alphabeticValue = value.replace(/[^a-zA-Z\s]/g, "");
    setFormData({ ...formData, receiverName: alphabeticValue });
  };

  const handlePhoneNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Only allow digits, limit to 10 digits
    const numericValue = value.replace(/\D/g, "").slice(0, 10);
    setFormData({ ...formData, receiverPhone: numericValue });
    // Clear error when user types
    if (phoneError) {
      setPhoneError(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Validate phone number if it has a value
    if (formData.receiverPhone && formData.receiverPhone.length !== 10) {
      setPhoneError("Enter valid phone number");
      return;
    }

    // Clear any previous errors
    setPhoneError(null);

    // Include conditional fields in the payment data
    const paymentData: PaymentFormData = {
      ...formData,
      ...(formData.paymentMethod === "UPI" || formData.paymentMethod === "Card"
        ? { transactionId: transactionId || undefined }
        : {}),
      ...(formData.paymentMethod === "Cheque"
        ? {
            chequeDate: chequeDate || undefined,
            chequeRefNo: chequeRefNo || undefined,
          }
        : {}),
      ...(formData.paymentMethod === "Both"
        ? {
            cashAmount: cashAmount || undefined,
            upiAmount: upiAmount || undefined,
            cardAmount: cardAmount || undefined,
            chequeAmount: chequeAmount || undefined,
            bnplAmount: bnplAmount || undefined,
            upiTransactionId: upiTransactionId || undefined,
            cardTransactionId: cardTransactionId || undefined,
            chequeDateBoth: chequeDateBoth || undefined,
            chequeRefNoBoth: chequeRefNoBoth || undefined,
            ...Object.fromEntries(
              Object.entries(customMethodAmounts).map(([key, value]) => [
                `${key.toLowerCase()}Amount`,
                value || undefined,
              ])
            ),
          }
        : {}),
    };

    onSave(paymentData);
  };

  return (
    <div className="relative w-full bg-white rounded-[50px] border border-[rgba(15,23,42,0.05)] shadow-lg overflow-hidden">
      {/* Close Button */}
      <button
        onClick={onClose}
        className="absolute top-[34px] right-[44px] w-8 h-8 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors z-10"
        aria-label="Close"
      >
        <X size={20} className="text-[#171717]" strokeWidth={1.5} />
      </button>

      {/* Form Content */}
      <div className="px-11 py-4">
        <h3 className="text-[17px] font-semibold text-[#1E293B] leading-6 tracking-[-0.02em] mb-8">
          Record Payment for Invoice No {invoiceNumber}
        </h3>

        {error && (
          <div className="mb-4 rounded-[12px] bg-red-50 border border-red-200 px-4 py-3">
            <p className="text-[14px] font-medium text-red-600">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-8">
          {/* Total Amount Due Card and Payment Amount */}
          <div className="flex items-end justify-between gap-[211px]">
            {/* Total Amount Due Card */}
            <div
              className="flex items-center gap-4 rounded-2xl p-4"
              style={{
                width: "285px",
                height: "97px",
                background: "rgba(79, 70, 229, 0.06)",
              }}
            >
              <Image
                src="/totalPurchaseAmount.svg"
                alt="Total Amount Due"
                width={56}
                height={56}
              />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="font-[500] text-[14px] leading-6 text-[#64748B] whitespace-nowrap">
                  Total Amount Due
                </span>
                <span className="font-bold text-[24px] leading-8 tracking-[-0.02em] text-[#1E293B]">
                  {totalAmountDue}
                </span>
              </div>
            </div>

            {/* Payment Amount Input */}
            <div className="flex flex-col gap-1" style={{ width: "473px" }}>
              <label className="text-[16px] font-semibold leading-[21px] tracking-[-0.02em] text-[#0F172A]">
                Payment Amount
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={formData.paymentAmount}
                onChange={handlePaymentAmountChange}
                disabled={formData.paymentMethod === "Both"}
                placeholder={
                  formData.paymentMethod === "Both"
                    ? "Auto-calculated from payment methods"
                    : "Enter the amount paid"
                }
                className={`h-12 w-full rounded-[12px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20 ${
                  formData.paymentMethod === "Both"
                    ? "cursor-not-allowed opacity-60"
                    : ""
                }`}
              />
            </div>
          </div>

          {/* Receiver Name and Phone */}
          <div className="flex items-start justify-between gap-6">
            <div className="flex flex-col gap-1" style={{ width: "473px" }}>
              <label className="text-[16px] font-semibold leading-[21px] tracking-[-0.02em] text-[#0F172A]">
                Payment Receiver Name
              </label>
              <input
                type="text"
                value={formData.receiverName}
                onChange={handleReceiverNameChange}
                placeholder="Enter the receiver name"
                className="h-12 w-full rounded-[12px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20"
              />
            </div>
            <div className="flex flex-col gap-1" style={{ width: "473px" }}>
              <label className="text-[16px] font-semibold leading-[21px] tracking-[-0.02em] text-[#0F172A]">
                Receiver Phone number
              </label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={formData.receiverPhone}
                onChange={handlePhoneNumberChange}
                placeholder="Enter the receiver phone number"
                className={`h-12 w-full rounded-[12px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20 ${
                  phoneError ? "border border-red-500" : ""
                }`}
              />
              {phoneError && (
                <p className="text-[14px] font-medium text-red-600 mt-1">
                  {phoneError}
                </p>
              )}
            </div>
          </div>

          {/* Payment Method and Notes */}
          <div className="flex items-start justify-between gap-6">
            {/* Payment Method */}
            <div className="flex flex-col gap-2" style={{ width: "327px" }}>
              <label className="text-[16px] font-semibold leading-[21px] tracking-[-0.02em] text-[#0F172A]">
                Payment Method
              </label>
              <div className="flex items-center gap-3 flex-wrap">
                {paymentMethods.methods.map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => handlePaymentMethodChange(method)}
                    className={`px-4 py-[11px] rounded-[12px] text-[16px] font-semibold leading-[21px] tracking-[-0.02em] transition-colors ${
                      formData.paymentMethod === method
                        ? "bg-[#4F46E5] text-white border border-[#4F46E5]"
                        : "bg-[rgba(79,70,229,0.05)] text-[#4F46E5] border border-[rgba(79,70,229,0.5)]"
                    }`}
                  >
                    {method}
                  </button>
                ))}
              </div>

              {/* Conditional Fields Based on Payment Method */}
              {formData.paymentMethod === "UPI" && (
                <div className="flex flex-col gap-1 mt-2">
                  <label className="text-[16px] font-semibold leading-[21px] tracking-[-0.02em] text-[#0F172A]">
                    UPI Transaction ID
                  </label>
                  <input
                    type="text"
                    placeholder="Enter Transaction Reference Number"
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                    className="h-12 w-full rounded-[12px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20"
                  />
                </div>
              )}

              {formData.paymentMethod === "Card" && (
                <div className="flex flex-col gap-1 mt-2">
                  <label className="text-[16px] font-semibold leading-[21px] tracking-[-0.02em] text-[#0F172A]">
                    Transaction ID
                  </label>
                  <input
                    type="text"
                    placeholder="Enter Transaction Reference Number"
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                    className="h-12 w-full rounded-[12px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20"
                  />
                </div>
              )}

              {formData.paymentMethod === "Cheque" && (
                <div className="flex gap-3 mt-2">
                  <div className="flex flex-col gap-1 flex-1">
                    <label className="text-[16px] font-semibold leading-[21px] tracking-[-0.02em] text-[#0F172A]">
                      Cheque Date
                    </label>
                    <CustomDateInput
                      value={chequeDate}
                      onChange={(e) => setChequeDate(e.target.value)}
                      className="h-12 w-full rounded-[12px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20"
                    />
                  </div>
                  <div className="flex flex-col gap-1 flex-1">
                    <label className="text-[16px] font-semibold leading-[21px] tracking-[-0.02em] text-[#0F172A]">
                      Cheque Ref No.
                    </label>
                    <input
                      type="text"
                      placeholder="Enter Cheque Reference Number"
                      value={chequeRefNo}
                      onChange={(e) => setChequeRefNo(e.target.value)}
                      className="h-12 w-full rounded-[12px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20"
                    />
                  </div>
                </div>
              )}

              {formData.paymentMethod === "Both" && (
                <div className="flex flex-col gap-3 mt-2">
                  {/* Base method amounts */}
                  {paymentMethods.baseMethods.includes("Cash") && (
                    <div className="flex flex-col gap-1">
                      <label className="text-[16px] font-semibold leading-[21px] tracking-[-0.02em] text-[#0F172A]">
                        Cash Amount
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        placeholder="Enter Cash Amount"
                        value={cashAmount}
                        onChange={(e) => {
                          const value = e.target.value;
                          const numericValue = value.replace(/[^0-9.]/g, "");
                          const parts = numericValue.split(".");
                          const formattedValue =
                            parts.length > 2
                              ? parts[0] + "." + parts.slice(1).join("")
                              : numericValue;
                          setCashAmount(formattedValue);
                        }}
                        onWheel={(e) => e.currentTarget.blur()}
                        className="h-12 w-full rounded-[12px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20"
                      />
                    </div>
                  )}
                  {paymentMethods.baseMethods.includes("UPI") && (
                    <>
                      <div className="flex flex-col gap-1">
                        <label className="text-[16px] font-semibold leading-[21px] tracking-[-0.02em] text-[#0F172A]">
                          UPI Amount
                        </label>
                        <input
                          type="text"
                          inputMode="decimal"
                          placeholder="Enter UPI Amount"
                          value={upiAmount}
                          onChange={(e) => {
                            const value = e.target.value;
                            const numericValue = value.replace(/[^0-9.]/g, "");
                            const parts = numericValue.split(".");
                            const formattedValue =
                              parts.length > 2
                                ? parts[0] + "." + parts.slice(1).join("")
                                : numericValue;
                            setUpiAmount(formattedValue);
                          }}
                          onWheel={(e) => e.currentTarget.blur()}
                          className="h-12 w-full rounded-[12px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20"
                        />
                      </div>
                      {upiAmount &&
                        parseFloat(upiAmount.replace(/[₹,\s]/g, "")) > 0 && (
                          <div className="flex flex-col gap-1">
                            <label className="text-[16px] font-semibold leading-[21px] tracking-[-0.02em] text-[#0F172A]">
                              UPI Transaction ID
                            </label>
                            <input
                              type="text"
                              placeholder="Enter Transaction Reference Number"
                              value={upiTransactionId}
                              onChange={(e) => setUpiTransactionId(e.target.value)}
                              className="h-12 w-full rounded-[12px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20"
                            />
                          </div>
                        )}
                    </>
                  )}
                  {paymentMethods.baseMethods.includes("Card") && (
                    <>
                      <div className="flex flex-col gap-1">
                        <label className="text-[16px] font-semibold leading-[21px] tracking-[-0.02em] text-[#0F172A]">
                          Card Amount
                        </label>
                        <input
                          type="text"
                          inputMode="decimal"
                          placeholder="Enter Card Amount"
                          value={cardAmount}
                          onChange={(e) => {
                            const value = e.target.value;
                            const numericValue = value.replace(/[^0-9.]/g, "");
                            const parts = numericValue.split(".");
                            const formattedValue =
                              parts.length > 2
                                ? parts[0] + "." + parts.slice(1).join("")
                                : numericValue;
                            setCardAmount(formattedValue);
                          }}
                          onWheel={(e) => e.currentTarget.blur()}
                          className="h-12 w-full rounded-[12px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20"
                        />
                      </div>
                      {cardAmount &&
                        parseFloat(cardAmount.replace(/[₹,\s]/g, "")) > 0 && (
                          <div className="flex flex-col gap-1">
                            <label className="text-[16px] font-semibold leading-[21px] tracking-[-0.02em] text-[#0F172A]">
                              Card Transaction ID
                            </label>
                            <input
                              type="text"
                              placeholder="Enter Transaction Reference Number"
                              value={cardTransactionId}
                              onChange={(e) => setCardTransactionId(e.target.value)}
                              className="h-12 w-full rounded-[12px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20"
                            />
                          </div>
                        )}
                    </>
                  )}
                  {paymentMethods.baseMethods.includes("Cheque") && (
                    <>
                      <div className="flex flex-col gap-1">
                        <label className="text-[16px] font-semibold leading-[21px] tracking-[-0.02em] text-[#0F172A]">
                          Cheque Amount
                        </label>
                        <input
                          type="text"
                          inputMode="decimal"
                          placeholder="Enter Cheque Amount"
                          value={chequeAmount}
                          onChange={(e) => {
                            const value = e.target.value;
                            const numericValue = value.replace(/[^0-9.]/g, "");
                            const parts = numericValue.split(".");
                            const formattedValue =
                              parts.length > 2
                                ? parts[0] + "." + parts.slice(1).join("")
                                : numericValue;
                            setChequeAmount(formattedValue);
                          }}
                          onWheel={(e) => e.currentTarget.blur()}
                          className="h-12 w-full rounded-[12px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20"
                        />
                      </div>
                      {chequeAmount &&
                        parseFloat(chequeAmount.replace(/[₹,\s]/g, "")) > 0 && (
                          <div className="flex gap-3">
                            <div className="flex flex-col gap-1 flex-1">
                              <label className="text-[16px] font-semibold leading-[21px] tracking-[-0.02em] text-[#0F172A]">
                                Cheque Date
                              </label>
                              <CustomDateInput
                                value={chequeDateBoth}
                                onChange={(e) => setChequeDateBoth(e.target.value)}
                                className="h-12 w-full rounded-[12px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20"
                              />
                            </div>
                            <div className="flex flex-col gap-1 flex-1">
                              <label className="text-[16px] font-semibold leading-[21px] tracking-[-0.02em] text-[#0F172A]">
                                Cheque Ref No.
                              </label>
                              <input
                                type="text"
                                placeholder="Enter Cheque Reference Number"
                                value={chequeRefNoBoth}
                                onChange={(e) => setChequeRefNoBoth(e.target.value)}
                                className="h-12 w-full rounded-[12px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20"
                              />
                            </div>
                          </div>
                        )}
                    </>
                  )}
                  {paymentMethods.baseMethods.includes("BNPL") && (
                    <div className="flex flex-col gap-1">
                      <label className="text-[16px] font-semibold leading-[21px] tracking-[-0.02em] text-[#0F172A]">
                        BNPL Amount
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        placeholder="Enter BNPL Amount"
                        value={bnplAmount}
                        onChange={(e) => {
                          const value = e.target.value;
                          const numericValue = value.replace(/[^0-9.]/g, "");
                          const parts = numericValue.split(".");
                          const formattedValue =
                            parts.length > 2
                              ? parts[0] + "." + parts.slice(1).join("")
                              : numericValue;
                          setBnplAmount(formattedValue);
                        }}
                        onWheel={(e) => e.currentTarget.blur()}
                        className="h-12 w-full rounded-[12px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20"
                      />
                    </div>
                  )}
                  {/* Custom method amounts */}
                  {paymentMethods.methods
                    .filter((method) => method !== "Both" && !isBaseMethod(method))
                    .map((method) => (
                      <div key={method} className="flex flex-col gap-1">
                        <label className="text-[16px] font-semibold leading-[21px] tracking-[-0.02em] text-[#0F172A]">
                          {method} Amount
                        </label>
                        <input
                          type="text"
                          inputMode="decimal"
                          placeholder={`Enter ${method} Amount`}
                          value={getCustomMethodAmount(method)}
                          onChange={(e) => {
                            const value = e.target.value;
                            const numericValue = value.replace(/[^0-9.]/g, "");
                            const parts = numericValue.split(".");
                            const formattedValue =
                              parts.length > 2
                                ? parts[0] + "." + parts.slice(1).join("")
                                : numericValue;
                            setCustomMethodAmount(method, formattedValue);
                          }}
                          onWheel={(e) => e.currentTarget.blur()}
                          className="h-12 w-full rounded-[12px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20"
                        />
                      </div>
                    ))}
                </div>
              )}
            </div>

            {/* Notes */}
            <div className="flex flex-col gap-1" style={{ width: "473px" }}>
              <label className="text-[16px] font-semibold leading-[21px] tracking-[-0.02em] text-[#0F172A]">
                Notes
              </label>
              <textarea
                value={formData.notes}
                onChange={(e) =>
                  setFormData({ ...formData, notes: e.target.value })
                }
                placeholder="Notes (If any)"
                rows={3}
                className="w-full rounded-[12px] bg-[rgba(217,217,217,0.16)] px-6 py-3 text-[16px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20 resize-none"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div
            className="flex items-end justify-end gap-4"
            style={{ width: "517px", marginLeft: "auto" }}
          >
            <button
              type="button"
              onClick={onClose}
              className="px-8 py-[10px] rounded-[27px] bg-[rgba(148,163,184,0.2)] text-[16px] font-semibold leading-5 tracking-[-0.02em] text-[#94A3B8] hover:bg-[rgba(148,163,184,0.35)] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-8 py-[10px] rounded-[27px] bg-[#4F46E5] text-[16px] font-semibold leading-5 tracking-[-0.02em] text-white hover:bg-[#4F46E5]/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? "Saving..." : "Save Payment"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
