"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Search, Plus, ArrowDownUp } from "lucide-react";
import { PaymentForm, type PaymentFormData } from "./PaymentForm";
import { fetchSalesInvoices } from "@/app/dashboard/sale/invoice/services/salesInvoiceApi";
import type { SaleInvoiceApiResponse } from "@/app/dashboard/sale/new/services/saleInvoiceApi";
import { useAuthContext } from "@/context/AuthContext";
import { useAuth } from "@/hooks/useAuth";
import { createPaymentIn } from "../services/paymentApi";
import StatusModal from "@/components/StatusModal";

interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  date: string;
  time: string;
  totalSaleAmount: string;
  paidAmount: string;
  pending: string;
}

interface CustomerReportProps {
  customerId: string;
  customerName: string;
}

export function CustomerReport({
  customerId,
  customerName,
}: CustomerReportProps) {
  const { isInitialized } = useAuthContext();
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [openPaymentFormId, setOpenPaymentFormId] = useState<string | null>(
    null
  );
  const [invoices, setInvoices] = useState<SaleInvoiceApiResponse[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSavingPayment, setIsSavingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [statusModal, setStatusModal] = useState<{
    isOpen: boolean;
    type: "success" | "error";
    message: string;
  }>({
    isOpen: false,
    type: "success",
    message: "",
  });

  // Fetch invoices from API
  const loadInvoices = useCallback(async () => {
    if (!customerId) return;

    try {
      setIsLoading(true);
      setError(null);

      const response = await fetchSalesInvoices({
        customerId,
        status: "confirmed",
      });

      setInvoices(response.data || []);
    } catch (err) {
      console.error("Error fetching sales invoices:", err);
      setError(err instanceof Error ? err.message : "Failed to load invoices");
    } finally {
      setIsLoading(false);
    }
  }, [customerId]);

  // Fetch invoices when component mounts or customerId changes
  useEffect(() => {
    if (!isInitialized) return;
    loadInvoices();
  }, [loadInvoices, isInitialized]);

  // Transform API data to component format
  const transformedInvoices: InvoiceRecord[] = useMemo(() => {
    return invoices.map((invoice) => {
      const invoiceDate = invoice.invoiceDate
        ? new Date(invoice.invoiceDate)
        : new Date();
      const invoiceTime = invoice.invoiceTime
        ? new Date(invoice.invoiceTime)
        : invoiceDate;

      return {
        id: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        date: invoiceDate.toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
        time: invoiceTime.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        }),
        totalSaleAmount: `₹ ${parseFloat(
          String(invoice.totalAmount)
        ).toLocaleString("en-IN", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`,
        paidAmount: `₹ ${parseFloat(String(invoice.paidAmount)).toLocaleString(
          "en-IN",
          { minimumFractionDigits: 2, maximumFractionDigits: 2 }
        )}`,
        pending: `₹ ${parseFloat(String(invoice.balanceAmount)).toLocaleString(
          "en-IN",
          { minimumFractionDigits: 2, maximumFractionDigits: 2 }
        )}`,
      };
    });
  }, [invoices]);

  // Filter invoices based on search query
  const filteredInvoices = transformedInvoices.filter((invoice) =>
    invoice.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handlePayNowClick = (invoiceId: string) => {
    setOpenPaymentFormId(openPaymentFormId === invoiceId ? null : invoiceId);
    // Clear payment error when opening/closing payment form
    setPaymentError(null);
  };

  const handleSavePayment = async (
    invoiceId: string,
    paymentData: PaymentFormData
  ) => {
    try {
      setIsSavingPayment(true);
      setPaymentError(null);

      // Find the invoice to get customer phone
      const invoice = invoices.find((inv) => inv.id === invoiceId);
      if (!invoice) {
        throw new Error("Invoice not found");
      }

      // Map payment method from UI format to API format
      // UI shows "Cheque" but backend expects "check"
      const mapPaymentMethodToApi = (
        method: PaymentFormData["paymentMethod"]
      ): "upi" | "card" | "cash" | "check" => {
        const methodMap: Record<
          PaymentFormData["paymentMethod"],
          "upi" | "card" | "cash" | "check"
        > = {
          UPI: "upi",
          Card: "card",
          Cash: "cash",
          Cheque: "check",
          Both: "cash", // Default to cash for "both" option
        };
        return methodMap[method];
      };

      // Get current date and time
      const now = new Date();
      const paymentDate = now.toISOString().split("T")[0]; // YYYY-MM-DD
      const paymentTime = now.toISOString(); // ISO 8601 timestamp

      // Handle "Both" payment method
      if (paymentData.paymentMethod === "Both") {
        // Build payment breakdown
        const paymentBreakdown: Array<{
          method: "upi" | "card" | "cash" | "check";
          amount: number;
          transactionId?: string;
          checkNumber?: string;
          upiId?: string;
          paymentDate?: string;
        }> = [];
        const paymentMethods: ("upi" | "card" | "cash" | "check")[] = [];

        // Process Cash
        if (paymentData.cashAmount) {
          const cashAmt = parseFloat(
            paymentData.cashAmount.replace(/[₹,\s]/g, "")
          );
          if (!isNaN(cashAmt) && cashAmt > 0) {
            paymentBreakdown.push({
              method: "cash",
              amount: cashAmt,
              paymentDate: paymentTime,
            });
            paymentMethods.push("cash");
          }
        }

        // Process UPI
        if (paymentData.upiAmount) {
          const upiAmt = parseFloat(
            paymentData.upiAmount.replace(/[₹,\s]/g, "")
          );
          if (!isNaN(upiAmt) && upiAmt > 0) {
            paymentBreakdown.push({
              method: "upi",
              amount: upiAmt,
              transactionId: paymentData.upiTransactionId,
              upiId: paymentData.upiTransactionId, // Using transactionId as upiId
              paymentDate: paymentTime,
            });
            paymentMethods.push("upi");
          }
        }

        // Process Card
        if (paymentData.cardAmount) {
          const cardAmt = parseFloat(
            paymentData.cardAmount.replace(/[₹,\s]/g, "")
          );
          if (!isNaN(cardAmt) && cardAmt > 0) {
            paymentBreakdown.push({
              method: "card",
              amount: cardAmt,
              transactionId: paymentData.cardTransactionId,
              paymentDate: paymentTime,
            });
            paymentMethods.push("card");
          }
        }

        // Process Cheque
        if (paymentData.chequeAmount) {
          const chequeAmt = parseFloat(
            paymentData.chequeAmount.replace(/[₹,\s]/g, "")
          );
          if (!isNaN(chequeAmt) && chequeAmt > 0) {
            paymentBreakdown.push({
              method: "check",
              amount: chequeAmt,
              checkNumber: paymentData.chequeRefNoBoth,
              paymentDate: paymentTime,
            });
            paymentMethods.push("check");
          }
        }

        if (paymentBreakdown.length === 0) {
          throw new Error("Please enter at least one payment amount");
        }

        // Calculate total amount
        const totalAmount = paymentBreakdown.reduce(
          (sum, item) => sum + item.amount,
          0
        );

        // Prepare API request for "both"
        const paymentRequest = {
          amount: totalAmount,
          paymentMethod: "cash" as const, // Primary method
          paymentMethods: paymentMethods,
          paymentBreakdown: paymentBreakdown,
          paymentDate,
          paymentTime,
          customerId,
          salesInvoiceId: invoiceId,
          customerName,
          customerPhone: invoice.customerPhone || "",
          receiverName: paymentData.receiverName,
          receiverPhone: paymentData.receiverPhone,
          givenBy: user?.username || "",
          givenByPhone: "",
          remarks: paymentData.notes || "",
          transactionId: undefined,
          checkNumber: undefined,
          upiId: undefined,
        };

        // Call the API
        await createPaymentIn(paymentRequest);

        // Success: close form and refresh invoices
        setOpenPaymentFormId(null);
        setPaymentError(null);
        await loadInvoices();

        // Show success message
        setStatusModal({
          isOpen: true,
          type: "success",
          message: `Payment of ₹${totalAmount.toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })} has been recorded successfully.`,
        });
      } else {
        // Single payment method
        // Validate and parse payment amount
        const amount = parseFloat(
          paymentData.paymentAmount.replace(/[₹,\s]/g, "")
        );
        if (isNaN(amount) || amount <= 0) {
          throw new Error("Please enter a valid payment amount");
        }

        // Prepare API request
        const apiPaymentMethod = mapPaymentMethodToApi(
          paymentData.paymentMethod
        );
        const paymentRequest = {
          amount,
          paymentMethod: apiPaymentMethod,
          paymentDate,
          paymentTime,
          customerId,
          salesInvoiceId: invoiceId,
          customerName,
          customerPhone: invoice.customerPhone || "",
          receiverName: paymentData.receiverName,
          receiverPhone: paymentData.receiverPhone,
          givenBy: user?.username || "",
          givenByPhone: "", // User profile doesn't include phone
          remarks: paymentData.notes || "",
          // Conditional fields based on payment method
          transactionId:
            paymentData.paymentMethod === "UPI" ||
            paymentData.paymentMethod === "Card"
              ? paymentData.transactionId
              : undefined,
          checkNumber:
            paymentData.paymentMethod === "Cheque"
              ? paymentData.chequeRefNo
              : undefined,
          upiId: undefined,
        };

        // Call the API
        await createPaymentIn(paymentRequest);

        // Success: close form and refresh invoices
        setOpenPaymentFormId(null);
        setPaymentError(null);
        await loadInvoices();

        // Show success message
        setStatusModal({
          isOpen: true,
          type: "success",
          message: `Payment of ₹${amount.toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })} has been recorded successfully.`,
        });
      }
    } catch (err) {
      console.error("Error saving payment:", err);
      const errorMessage =
        err instanceof Error ? err.message : "Failed to save payment";
      setPaymentError(errorMessage);

      // Show error message in modal
      setStatusModal({
        isOpen: true,
        type: "error",
        message: errorMessage,
      });
      // Keep form open on error so user can retry
    } finally {
      setIsSavingPayment(false);
    }
  };

  const handleClosePaymentForm = () => {
    setOpenPaymentFormId(null);
    setPaymentError(null);
  };

  const handleStatusModalClose = () => {
    setStatusModal({ isOpen: false, type: "success", message: "" });
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Search and Bulk Settlement */}
      <div className="flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-[815px]">
          <div className="absolute inset-0 rounded-[12px] bg-[rgba(148,163,184,0.1)]" />
          <Search
            className="absolute left-5 top-1/2 -translate-y-1/2 text-[#64748B]"
            size={16}
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by invoice number"
            className="relative h-[37px] w-full rounded-[12px] border-none bg-transparent pl-12 pr-4 text-[14px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none"
          />
        </div>
        <button className="inline-flex items-center justify-center gap-[6px] rounded-[41px] border border-[#4F46E5] border-opacity-60 bg-[rgba(79,70,229,0.05)] px-4 py-2 text-[14px] font-semibold text-[#4F46E5] hover:bg-[rgba(79,70,229,0.1)] transition-colors">
          <Plus size={16} />
          Bulk Settlement
        </button>
      </div>

      {/* Table */}
      <div className="flex flex-col gap-4">
        {/* Header */}
        <div className="flex items-center justify-between w-full text-[14px] font-medium text-[#94A3B8] tracking-[-0.02em] leading-[16px]">
          <div
            className="flex items-center gap-[7px]"
            style={{ width: "101px" }}
          >
            <span>Invoice No.</span>
          </div>
          <div
            className="flex items-center gap-[7px]"
            style={{ width: "141px" }}
          >
            <span>Date & Time</span>
          </div>
          <div className="flex items-center gap-2" style={{ width: "130px" }}>
            <span>Total Sale Amount</span>
            <ArrowDownUp size={14} className="text-[#94A3B8]" />
          </div>
          <div className="flex items-center gap-2" style={{ width: "140px" }}>
            <span>Paid Amount_</span>
            <ArrowDownUp size={14} className="text-[#94A3B8]" />
          </div>
          <div className="flex items-center gap-2" style={{ width: "105px" }}>
            <span>Pending</span>
            <ArrowDownUp size={14} className="text-[#94A3B8]" />
          </div>
          <div
            className="flex items-center justify-end"
            style={{ width: "90px" }}
          >
            <span>Action</span>
          </div>
        </div>

        {/* Divider */}
        <div className="h-px w-full border-b border-[#E9EDF7]" />

        {/* Body */}
        <div className="flex flex-col gap-4">
          {isLoading ? (
            <div className="rounded-[16px] border border-dashed border-[#E5E7EB] py-10 text-center text-sm text-[#9CA3AF]">
              Loading invoices...
            </div>
          ) : error ? (
            <div className="rounded-[16px] border border-dashed border-[#E5E7EB] py-10 text-center text-sm text-[#4F46E5]">
              {error}
            </div>
          ) : filteredInvoices.length === 0 ? (
            <div className="rounded-[16px] border border-dashed border-[#E5E7EB] py-10 text-center text-sm text-[#9CA3AF]">
              {searchQuery
                ? `No invoices found for "${searchQuery}".`
                : "No invoices found."}
            </div>
          ) : (
            filteredInvoices.map((invoice) => (
              <div key={invoice.id} className="flex flex-col">
                {/* Table Row */}
                <div className="flex items-center justify-between w-full text-[14px] py-2">
                  <div
                    className="font-bold leading-5 text-[#1E293B]"
                    style={{ width: "101px" }}
                  >
                    {invoice.invoiceNumber}
                  </div>
                  <div
                    className="flex flex-col gap-[2px] font-medium leading-5 text-[#1E293B]"
                    style={{ width: "141px" }}
                  >
                    <span>{invoice.date}</span>
                    <span className="text-[12px] text-[#9CA3AF]">
                      {invoice.time}
                    </span>
                  </div>
                  <div
                    className="font-bold leading-5 text-[#1E293B]"
                    style={{ width: "130px" }}
                  >
                    {invoice.totalSaleAmount}
                  </div>
                  <div
                    className="font-bold leading-5 text-[#10B981]"
                    style={{ width: "140px" }}
                  >
                    {invoice.paidAmount}
                  </div>
                  <div
                    className="font-bold leading-5 text-[#4F46E5]"
                    style={{ width: "105px" }}
                  >
                    {invoice.pending}
                  </div>
                  <div
                    className="flex items-center justify-end"
                    style={{ width: "90px" }}
                  >
                    <button
                      onClick={() => handlePayNowClick(invoice.id)}
                      disabled={
                        parseFloat(invoice.pending.replace(/[₹,\s]/g, "")) === 0
                      }
                      className="inline-flex items-center justify-center gap-[10px] rounded-[25px] bg-[#4F46E5] px-4 py-2 text-[10px] font-semibold leading-[13px] text-white hover:bg-[#4F46E5]/90 transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Pay Now
                    </button>
                  </div>
                </div>

                {/* Payment Form - Expands below the row */}
                <div
                  className={`grid transition-[grid-template-rows,opacity] duration-[400ms] ease-[cubic-bezier(0.4,0,0.2,1)] ${
                    openPaymentFormId === invoice.id
                      ? "grid-rows-[1fr] opacity-100"
                      : "grid-rows-[0fr] opacity-0"
                  }`}
                >
                  <div className="overflow-hidden min-h-0">
                    {openPaymentFormId === invoice.id && (
                      <div className="mt-4 mb-4">
                        <PaymentForm
                          invoiceNumber={invoice.invoiceNumber}
                          totalAmountDue={invoice.pending}
                          onClose={handleClosePaymentForm}
                          onSave={(paymentData) =>
                            handleSavePayment(invoice.id, paymentData)
                          }
                          isLoading={isSavingPayment}
                          error={paymentError}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Status Modal for Success/Error Messages */}
      <StatusModal
        isOpen={statusModal.isOpen}
        type={statusModal.type}
        message={statusModal.message}
        onClose={handleStatusModalClose}
        autoClose={statusModal.type === "success"}
        autoCloseDelay={3000}
        showBackdrop={false}
      />
    </div>
  );
}
