"use client";

import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import Image from "next/image";
import { Minus, Plus, Search, X } from "lucide-react";
import { BillDetails, InvoiceItem } from "../types/returnTypes";
import { SaleInvoiceApiResponse } from "../services/saleInvoiceApi";
import {
  createSaleReturn,
  CreateSaleReturnRequest,
} from "@/app/dashboard/sale/new/services/saleReturnApi";
import { authenticatedFetch } from "@/lib/auth";
import { CustomDateInput } from "@/components/CustomDateInput";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") || "";

// Extended invoice type with all properties needed for return creation
interface ExtendedSaleInvoice extends SaleInvoiceApiResponse {
  types?: string[];
  salesmanId?: string;
  salesmanCode?: string;
  salesmanName?: string;
  isTaxInclusive?: boolean;
  showBeforeTax?: boolean;
  showAfterTax?: boolean;
  beforeTaxDiscount1Percent?: string | number;
  beforeTaxDiscount2Percent?: string | number;
  beforeTaxAdjustment?: string | number;
  beforeTaxAddition?: string | number;
  gstPercent?: string | number;
  estimatePercent?: string | number;
  afterTaxDiscount1Percent?: string | number;
  afterTaxDiscount2Percent?: string | number;
  afterTaxAdjustment?: string | number;
  afterTaxAddition?: string | number;
  freightAmount?: string | number;
  paymentMethods?: string[];
  paymentBreakdown?: Array<{
    method?: string;
    amount?: string | number;
    [key: string]: unknown;
  }>;
}

interface CreateReturnModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
  invoice: SaleInvoiceApiResponse | null;
  onReturnCreated?: (returnNumber: string, returnAmount: number) => void;
  onReturnError?: (errorMessage: string) => void;
}

type ReturnMode = "refund" | "moveToAccount";
type PaymentMethodOption = "cash" | "upi" | "card" | "cheque";

export const CreateReturnModal: React.FC<CreateReturnModalProps> = ({
  isOpen,
  onClose,
  onSave,
  invoice,
  onReturnCreated,
  onReturnError,
}) => {
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bill, setBill] = useState<BillDetails | null>(null);
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  // Invoice status info
  const [invoiceIsFullyPaid, setInvoiceIsFullyPaid] = useState(false);
  const [invoicePaidAmount, setInvoicePaidAmount] = useState(0);
  const [invoiceBalanceAmount, setInvoiceBalanceAmount] = useState(0);
  const [invoiceTotalAmount, setInvoiceTotalAmount] = useState(0);

  // Account balance from customer-credits API
  const [accountBalance, setAccountBalance] = useState<number | null>(null);
  const [accountBalanceLoading, setAccountBalanceLoading] = useState(false);

  // Return mode: refund or move to account
  const [returnMode, setReturnMode] = useState<ReturnMode>("refund");

  // Payment details for refund
  const [returnPaymentMethod, setReturnPaymentMethod] =
    useState<PaymentMethodOption>("cash");
  const [returnPaidAmount, setReturnPaidAmount] = useState<string>("");
  // Per-method extra fields
  const [returnUpiTransactionId, setReturnUpiTransactionId] = useState("");
  const [returnCardTransactionId, setReturnCardTransactionId] = useState("");
  const [returnChequeRefNo, setReturnChequeRefNo] = useState("");
  const [returnChequeDate, setReturnChequeDate] = useState("");
 
  // Account Mapping states
  const [accounts, setAccounts] = useState<Array<{ id: string; code: string; name: string }>>([]);
  const [selectedAccountCode, setSelectedAccountCode] = useState("");
  const [depositAccountCode, setDepositAccountCode] = useState("");
  const [accountSearch, setAccountSearch] = useState("");
  const [depositSearch, setDepositSearch] = useState("");
  const [showAccountDropdown, setShowAccountDropdown] = useState(false);
  const [showDepositDropdown, setShowDepositDropdown] = useState(false);

  const accountDropdownRef = useRef<HTMLDivElement>(null);
  const depositDropdownRef = useRef<HTMLDivElement>(null);

  // Fetch accounts and mapping on open
  useEffect(() => {
    if (!isOpen) return;
    const fetchAccountsAndMapping = async () => {
      try {
        const accountsRes = await authenticatedFetch(`${API_BASE_URL}/accounting/accounts`, { 
          method: "GET",
          headers: { accept: "application/json" }
        });
        if (accountsRes.ok) {
          const data = await accountsRes.json();
          setAccounts((data || []).map((a: { id: string; code: string; name: string }) => ({ id: a.id, code: a.code, name: a.name })));
        }
        
        const mappingRes = await authenticatedFetch(`${API_BASE_URL}/accounting/account-mapping`, { 
          method: "GET",
          headers: { accept: "application/json" }
        });
        if (mappingRes.ok) {
          const mapping = await mappingRes.json();
          if (mapping.accountsPayable) setSelectedAccountCode(mapping.accountsPayable);
          if (mapping.salesReturnAccount) setDepositAccountCode(mapping.salesReturnAccount);
        }
      } catch (err) {
        console.error("Error fetching accounts/mapping:", err);
      }
    };
    fetchAccountsAndMapping();
  }, [isOpen]);

  // Click outside handler
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (accountDropdownRef.current && !accountDropdownRef.current.contains(event.target as Node)) {
        setShowAccountDropdown(false);
      }
      if (depositDropdownRef.current && !depositDropdownRef.current.contains(event.target as Node)) {
        setShowDepositDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleAccountSelect = async (accountCode: string) => {
    setSelectedAccountCode(accountCode);
    setShowAccountDropdown(false);
    try {
      await authenticatedFetch(`${API_BASE_URL}/accounting/account-mapping`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", accept: "application/json" },
        body: JSON.stringify({ accountsPayable: accountCode }),
      });
    } catch (err) {
      console.error("Error updating account mapping:", err);
    }
  };

  const handleDepositAccountSelect = async (accountCode: string) => {
    setDepositAccountCode(accountCode);
    setShowDepositDropdown(false);
    try {
      await authenticatedFetch(`${API_BASE_URL}/accounting/account-mapping`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", accept: "application/json" },
        body: JSON.stringify({ salesReturnAccount: accountCode }),
      });
    } catch (err) {
      console.error("Error updating deposit mapping:", err);
    }
  };

  const filteredAccounts = useMemo(() => 
    accounts.filter(a => a.code.toLowerCase().includes(accountSearch.toLowerCase()) || a.name.toLowerCase().includes(accountSearch.toLowerCase())),
    [accounts, accountSearch]
  );
  
  const filteredDepositAccounts = useMemo(() => 
    accounts.filter(a => a.code.toLowerCase().includes(depositSearch.toLowerCase()) || a.name.toLowerCase().includes(depositSearch.toLowerCase())),
    [accounts, depositSearch]
  );

  // Helper function to fetch account balance for a customer
  const fetchAccountBalance = useCallback(async (customerName: string) => {
    if (!customerName) return;
    setAccountBalanceLoading(true);
    try {
      const url = `${API_BASE_URL}/sales/customer-credits?search=${encodeURIComponent(customerName)}`;
      const response = await authenticatedFetch(url, {
        method: "GET",
        headers: { accept: "application/json" },
      });
      if (!response.ok) return;
      const data = await response.json();
      const customers = data?.customers || [];
      if (customers.length > 0) {
        setAccountBalance(Number(customers[0].netPosition) || 0);
      } else {
        setAccountBalance(null);
      }
    } catch {
      setAccountBalance(null);
    } finally {
      setAccountBalanceLoading(false);
    }
  }, []);

  // Transform invoice to bill and items when invoice changes
  useEffect(() => {
    if (invoice) {
      const extInv = invoice as ExtendedSaleInvoice;

      // Transform API response to BillDetails format
      const transformedItems: InvoiceItem[] = (invoice.items || []).map(
        (item, index) => {
          const itemId = item.id || item.productId || `item-${index}`;
          return {
            id: itemId,
            productCode: item.product?.productCode || "",
            productName: item.itemName || "",
            barcode: item.barcode || "",
            originalQty: Number(item.quantity) || 0,
            returnQuantity: 0,
            sRate: Number(item.saleRate || item.rate) || 0,
            rate: Number(item.rate) || 0,
            reason: "",
            // Store original item data for later use
            originalItem: item,
          } as InvoiceItem & { originalItem?: typeof item };
        }
      );

      const billData: BillDetails = {
        date: invoice.invoiceDate,
        invoiceNumber: invoice.invoiceNumber,
        customerName: invoice.customerName,
        customerPhone: invoice.customerPhone || "",
        amount: Number(invoice.totalAmount) || 0,
        items: transformedItems,
      };

      // Set invoice status info
      const total = Number(invoice.totalAmount) || 0;
      const paid = Number(extInv.paidAmount) || 0;
      const balance = Number(extInv.balanceAmount) ?? total - paid;
      setInvoiceTotalAmount(total);
      setInvoiceIsFullyPaid(Boolean(extInv["isFullyPaid"]));
      setInvoicePaidAmount(paid);
      setInvoiceBalanceAmount(balance);

      setBill(billData);
      setItems(transformedItems);

      // Fetch account balance for this customer
      if (invoice.customerName) {
        fetchAccountBalance(invoice.customerName);
      }
    }
  }, [invoice, fetchAccountBalance]);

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

  const handleClose = () => {
    setError(null);
    setItems([]);
    setSearchQuery("");
    setIsSaving(false);
    // Reset state
    setReturnMode("refund");
    setReturnPaymentMethod("cash");
    setReturnPaidAmount("");
    setReturnUpiTransactionId("");
    setReturnCardTransactionId("");
    setReturnChequeRefNo("");
    setReturnChequeDate("");
    setAccountBalance(null);
    setAccountBalanceLoading(false);
    setInvoiceIsFullyPaid(false);
    setInvoicePaidAmount(0);
    setInvoiceBalanceAmount(0);
    setInvoiceTotalAmount(0);
    onClose();
  };

  const handleSave = async () => {
    if (!invoice) {
      setError("Invoice data not available");
      return;
    }

    // Filter items with returnQuantity > 0
    const returnItems = items.filter((item) => item.returnQuantity > 0);

    if (returnItems.length === 0) {
      setError("Please select at least one item to return");
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      // Validate required UUID fields
      if (!invoice.id || invoice.id.trim() === "") {
        setError("Invoice ID is missing. Cannot create return.");
        setIsSaving(false);
        return;
      }

      if (!invoice.customerId || invoice.customerId.trim() === "") {
        setError("Customer ID is missing. Cannot create return.");
        setIsSaving(false);
        return;
      }

      // Cast invoice to extended type to access all properties
      const extendedInvoice = invoice as ExtendedSaleInvoice;

      // Determine payment fields based on return mode
      const paidAmountNum =
        returnMode === "refund" ? parseFloat(returnPaidAmount) || 0 : 0;
      const isFullyPaidReturn =
        returnMode === "refund" && paidAmountNum >= totalRefundAmount;
      const paymentMethodsForReturn =
        returnMode === "refund" && returnPaymentMethod
          ? [returnPaymentMethod]
          : [];

      let paymentBreakdownForReturn: Array<{ method: string; amount: number;[key: string]: unknown }> = [];
      if (returnMode === "refund" && paidAmountNum > 0) {
        const entry: { method: string; amount: number;[key: string]: unknown } = {
          method: returnPaymentMethod,
          amount: paidAmountNum,
        };
        if (returnPaymentMethod === "upi" && returnUpiTransactionId) {
          entry.transactionId = returnUpiTransactionId;
        } else if (returnPaymentMethod === "card" && returnCardTransactionId) {
          entry.transactionId = returnCardTransactionId;
        } else if (returnPaymentMethod === "cheque") {
          if (returnChequeRefNo) entry.checkNumber = returnChequeRefNo;
          if (returnChequeDate) entry.checkDate = new Date(returnChequeDate).toISOString();
        }
        paymentBreakdownForReturn = [entry];
      }

      // Validate and map return items - ensure all have valid productId
      const validatedReturnItems = returnItems.map((item) => {
        // Get original item data stored in the transformed item
        const itemWithOriginal = item as InvoiceItem & {
          originalItem?: NonNullable<typeof invoice.items>[number];
        };
        const originalItem =
          itemWithOriginal.originalItem ||
          invoice.items?.find(
            (invItem) =>
              invItem.id === item.id ||
              invItem.productId === item.id ||
              (invItem.productId && item.id.includes(invItem.productId))
          );

        // Validate productId - it's required and must be a valid UUID
        const productId = originalItem?.productId;
        if (!productId || productId.trim() === "") {
          throw new Error(
            `Product ID is missing for item: ${item.productName}. Cannot create return.`
          );
        }

        return {
          productId: productId,
          itemName: item.productName,
          barcode: item.barcode || undefined,
          hsnCode:
            (originalItem?.hsnCode as string | null | undefined) || undefined,
          unit: (originalItem?.unit as string) || "pcs",
          quantity: Number(item.returnQuantity),
          rate: Number(item.sRate),
          mrp: originalItem?.mrp ? Number(originalItem.mrp) : undefined,
          billCost: originalItem?.billCost
            ? Number(originalItem.billCost)
            : undefined,
          discountAmount: originalItem?.discountAmount
            ? Number(originalItem.discountAmount)
            : undefined,
          discountPercent: originalItem?.discountPercent
            ? Number(originalItem.discountPercent)
            : undefined,
          adjustment: originalItem?.adjustment
            ? Number(originalItem.adjustment)
            : undefined,
          taxPercent: originalItem?.taxPercent
            ? Number(originalItem.taxPercent)
            : undefined,
          manufactureDate:
            (originalItem?.manufactureDate as string | null | undefined) ||
            undefined,
          expiryDate:
            (originalItem?.expiryDate as string | null | undefined) ||
            undefined,
        };
      });

      // Build return request - ensure all numbers are numbers, not strings
      const returnRequest: CreateSaleReturnRequest = {
        salesInvoiceId: invoice.id,
        types: extendedInvoice.types || ["general"],
        customerId: invoice.customerId,
        customerCode: invoice.customerCode,
        customerName: invoice.customerName,
        customerPhone: invoice.customerPhone || "",
        returnDate: new Date().toISOString().split("T")[0],
        salesmanId: (extendedInvoice.salesmanId && extendedInvoice.salesmanId.trim() !== "") ? extendedInvoice.salesmanId : undefined,
        salesmanCode: extendedInvoice.salesmanCode || "",
        salesmanName: extendedInvoice.salesmanName || "",
        isTaxInclusive: Boolean(extendedInvoice.isTaxInclusive) || false,
        showBeforeTax: Boolean(extendedInvoice.showBeforeTax ?? true),
        showAfterTax: Boolean(extendedInvoice.showAfterTax ?? true),
        beforeTaxDiscount1Percent:
          Number(extendedInvoice.beforeTaxDiscount1Percent) || 0,
        beforeTaxDiscount2Percent:
          Number(extendedInvoice.beforeTaxDiscount2Percent) || 0,
        beforeTaxAdjustment: Number(extendedInvoice.beforeTaxAdjustment) || 0,
        beforeTaxAddition: Number(extendedInvoice.beforeTaxAddition) || 0,
        gstPercent: Number(extendedInvoice.gstPercent) || 0,
        estimatePercent: Number(extendedInvoice.estimatePercent) || 0,
        afterTaxDiscount1Percent:
          Number(extendedInvoice.afterTaxDiscount1Percent) || 0,
        afterTaxDiscount2Percent:
          Number(extendedInvoice.afterTaxDiscount2Percent) || 0,
        afterTaxAdjustment: Number(extendedInvoice.afterTaxAdjustment) || 0,
        afterTaxAddition: Number(extendedInvoice.afterTaxAddition) || 0,
        freightAmount: Number(extendedInvoice.freightAmount) || 0,
        paymentMethods: paymentMethodsForReturn,
        paymentBreakdown: paymentBreakdownForReturn,
        isFullyPaid: isFullyPaidReturn,
        paidAmount: paidAmountNum,
        saveAsDraft: true,
        returnNote:
          returnItems
            .map((item) =>
              item.reason ? `${item.productName}: ${item.reason}` : null
            )
            .filter(Boolean)
            .join("; ") || undefined,
        items: validatedReturnItems,
      };

      const response = await createSaleReturn(returnRequest);

      // Call callback with return number and amount
      if (onReturnCreated) {
        onReturnCreated(
          response.returnNumber,
          Number(response.totalAmount) || 0
        );
      }

      onSave();
      handleClose();
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to create return";
      setError(errorMessage);

      // Notify parent component about the error
      if (onReturnError) {
        onReturnError(errorMessage);
      }
    } finally {
      setIsSaving(false);
    }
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

  const calculateDaysAgo = (dateString: string): string => {
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffTime = Math.abs(now.getTime() - date.getTime());
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      return `${diffDays} days ago`;
    } catch {
      return "0 days ago";
    }
  };

  const formatDate = (dateString: string): string => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch {
      return dateString;
    }
  };

  // Build invoice status label
  const getInvoiceStatusLabel = () => {
    if (invoiceIsFullyPaid) {
      return (
        <div className="flex flex-col">
          <span className="font-medium text-sm text-[#64748B]">
            Invoice status : fully paid
          </span>
          <span className="font-semibold text-lg text-[#1E293B]">
            ₹{formatCurrency(invoiceTotalAmount)}
          </span>
        </div>
      );
    }
    if (invoicePaidAmount > 0) {
      return (
        <div className="flex flex-col">
          <span className="font-medium text-sm text-[#64748B]">
            Invoice status : Partial
          </span>
          <span className="font-medium text-xs text-[#64748B]">
            paid amount : ₹{formatCurrency(invoicePaidAmount)}
          </span>
          <span className="font-medium text-xs text-[#64748B]">
            balance amount : ₹{formatCurrency(invoiceBalanceAmount)}
          </span>
        </div>
      );
    }
    return (
      <div className="flex flex-col">
        <span className="font-medium text-sm text-[#64748B]">
          Invoice status : Unpaid
        </span>
        <span className="font-semibold text-lg text-[#1E293B]">
          ₹{formatCurrency(invoiceTotalAmount)}
        </span>
      </div>
    );
  };

  // Build account balance label
  const getAccountBalanceLabel = () => {
    if (accountBalanceLoading) {
      return (
        <span className="font-medium text-sm text-[#64748B]">Loading...</span>
      );
    }
    if (accountBalance === null) return null;
    if (accountBalance === 0) return null;
    const isCredit = accountBalance < 0;
    const absAmount = Math.abs(accountBalance);
    return (
      <div className="flex flex-col">
        <span className="font-medium text-sm text-[#64748B]">
          Account balance
        </span>
        <span className="font-semibold text-lg text-[#1E293B]">
          {isCredit ? "-" : "+"}₹{formatCurrency(absAmount)}{" "}
          <span className="text-xs font-normal">
            {isCredit ? "credit" : "debit"}
          </span>
        </span>
      </div>
    );
  };

  // Filter items based on search query
  const filteredItems = items.filter((item) => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return (
      item.productCode.toLowerCase().includes(query) ||
      item.productName.toLowerCase().includes(query) ||
      item.barcode.toLowerCase().includes(query)
    );
  });

  if (!isOpen || !invoice) return null;

  const paymentMethodOptions: PaymentMethodOption[] = [
    "cash",
    "upi",
    "card",
    "cheque",
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
      <div className="relative bg-white rounded-2xl w-full max-w-[1107px] flex flex-col p-10 overflow-hidden shadow-2xl max-h-[95vh]">
        {/* Close Button */}
        <button
          onClick={handleClose}
          className="absolute top-6 right-6 w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors z-10"
        >
          <X className="w-5 h-5 text-gray-600" />
        </button>

        {/* Return Window */}
        <div className="flex flex-col gap-0 overflow-hidden" style={{ maxHeight: "calc(90vh - 80px)" }}>
          {/* Header Section */}
          <div className="flex flex-row gap-4 items-start mb-5 flex-shrink-0">
            {/* Customer Card */}
            <div className="flex flex-row items-center gap-4 bg-white rounded-2xl p-4 border-l-[8px] border-[#4F46E5] shadow-sm min-w-[300px]">
              {/* Icon Container */}
              <div className="relative w-[72px] h-[72px] flex-shrink-0">
                <Image
                  src="/customerDetailsIcon.svg"
                  alt="Customer Details"
                  width={72}
                  height={72}
                  className="w-full h-full"
                />
              </div>

              {/* Text Info */}
              <div className="flex flex-col gap-1">
                <h3 className="font-['Inter'] font-semibold text-[20px] leading-7 tracking-[-0.01em] text-[#1E293B]">
                  {bill?.customerName}
                </h3>
                <p className="font-['DM_Sans'] font-medium text-sm leading-5 tracking-[-0.02em] text-[#64748B]">
                  {bill?.customerPhone}
                </p>
                <p className="font-['DM_Sans'] font-medium text-sm leading-5 tracking-[-0.02em] text-[#64748B]">
                  Invoice: {bill?.invoiceNumber}
                </p>
                <div className="flex flex-row items-center gap-2">
                  <p className="font-['DM_Sans'] font-medium text-xs leading-5 tracking-[-0.02em] text-[#64748B]">
                    Purchased on {bill ? formatDate(bill.date) : ""}
                  </p>
                  {bill && (
                    <div className="flex items-center justify-center px-2 py-0.5 bg-[#EEF2FF] rounded-xl">
                      <span className="font-['DM_Sans'] font-medium text-xs text-[#4F46E5]">
                        {calculateDaysAgo(bill.date)}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Invoice Status Pill & Accounts Dropdown Column */}
            <div className="flex flex-col gap-2">
              <div className="flex flex-col gap-1 items-center justify-center bg-[#EEF2FF] rounded-2xl px-6 py-4 min-w-[180px] min-h-[100px]">
                {getInvoiceStatusLabel()}
              </div>

              {/* Accounts Dropdown (accountsPayable) */}
              <div className="relative" ref={accountDropdownRef}>
                <button
                  type="button"
                  onClick={() => setShowAccountDropdown(!showAccountDropdown)}
                  className="flex w-full items-center justify-between"
                  style={{
                    height: "46px",
                    background: "rgba(217, 217, 217, 0.16)",
                    borderRadius: "12px",
                    padding: "0 16px",
                    fontFamily: "DM Sans",
                    fontWeight: 600,
                    fontSize: "14px",
                    color: "#1E293B",
                    border: "none",
                    cursor: "pointer",
                    minWidth: "180px"
                  }}
                >
                  <span className="truncate">
                    {accounts.find((a) => a.code === selectedAccountCode)
                      ? `${accounts.find((a) => a.code === selectedAccountCode)?.code} - ${
                          accounts.find((a) => a.code === selectedAccountCode)?.name
                        }`
                      : accounts.length > 0
                      ? "Select account"
                      : "Accounts"}
                  </span>
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    className="text-[#64748B] flex-shrink-0"
                    style={{
                      transform: showAccountDropdown ? "rotate(180deg)" : "rotate(0deg)",
                      transition: "transform 0.2s ease",
                    }}
                  >
                    <path d="M6 8.59L12 14.59L18 8.59" stroke="currentColor" strokeWidth="2" />
                  </svg>
                </button>

                {showAccountDropdown && (
                  <div
                    className="absolute left-0 right-0 z-50 mt-2 flex flex-col bg-white rounded-[14px] shadow-xl border border-[rgba(148,163,184,0.3)] overflow-hidden"
                    style={{ top: "100%" }}
                  >
                    <div className="p-3 border-b border-[rgba(148,163,184,0.15)]">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                        <input
                          autoFocus
                          type="text"
                          placeholder="Search..."
                          value={accountSearch}
                          onChange={(e) => setAccountSearch(e.target.value)}
                          className="w-full bg-[#F5F5F5] rounded-lg pl-10 pr-4 py-2 text-sm text-[#1E293B] placeholder:text-[#94A3B8] outline-none focus:ring-2 focus:ring-[rgba(79,70,229,0.3)]"
                        />
                      </div>
                    </div>
                    <div className="max-h-[200px] overflow-y-auto">
                      {filteredAccounts.length > 0 ? (
                        filteredAccounts.map((account) => (
                          <div
                            key={account.id}
                            className={`px-4 py-3 cursor-pointer transition-colors border-b border-[rgba(148,163,184,0.1)] last:border-b-0 ${
                              selectedAccountCode === account.code
                                ? "bg-[rgba(79,70,229,0.05)] text-red-600 font-medium"
                                : "text-[#1E293B] hover:bg-[rgba(217,217,217,0.16)]"
                            }`}
                            onClick={() => handleAccountSelect(account.code)}
                          >
                            <span className="text-sm">
                              {account.code} - {account.name}
                            </span>
                          </div>
                        ))
                      ) : (
                        <div className="px-4 py-4 text-center text-sm text-[#94A3B8]">No results</div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Account Balance Pill */}
            {(accountBalanceLoading || accountBalance !== null) && (
              <div className="flex flex-col gap-1 items-center justify-center bg-[#EEF2FF] rounded-2xl px-6 py-4 min-w-[160px] min-h-[100px]">
                {getAccountBalanceLabel()}
              </div>
            )}
          </div>

          {/* Search Bar */}
          <div className="relative w-full h-[48px] mb-4 flex-shrink-0">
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
          <div className="w-full flex flex-col gap-0 flex-shrink-0">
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
          <div className="overflow-y-auto mb-4" style={{ maxHeight: "200px" }}>
            <div className="overflow-x-auto md:overflow-x-hidden">
              {filteredItems.length === 0 ? (
                <div className="flex items-center justify-center py-8 text-gray-500">
                  No products found
                </div>
              ) : (
                filteredItems.map((item) => (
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
                      {item.sRate.toFixed(2)}
                    </span>
                    <span className="text-[#1E293B] font-['DM_Sans'] font-bold text-sm">
                      {item.rate.toFixed(2)}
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
                ))
              )}
            </div>
          </div>

          {/* Bottom Section: Refund/Move-to-Account toggle + footer */}
          <div className="flex-shrink-0 border-t border-[#E9EDF7] pt-4">
            {/* Refund / Move to Account Toggle + Total Refund Amount row */}
            <div className="flex items-start justify-between mb-4">
              {/* Left: Toggle + payment section */}
              <div className="flex flex-col gap-3">
                {/* Segmented Toggle */}
                {/* Segmented Toggle & Deposit Dropdown row */}
                <div className="flex items-center gap-4">
                  <div className="flex items-center bg-[rgba(148,163,184,0.12)] rounded-[14px] p-1 w-fit">
                    <button
                      onClick={() => setReturnMode("refund")}
                      className={`px-5 py-2 rounded-[10px] text-sm font-semibold transition-all ${returnMode === "refund"
                        ? "bg-[#4F46E5] text-white shadow-sm"
                        : "text-[#64748B] hover:text-[#1E293B]"
                        }`}
                    >
                      Refund
                    </button>
                    <button
                      onClick={() => setReturnMode("moveToAccount")}
                      className={`px-5 py-2 rounded-[10px] text-sm font-semibold transition-all ${returnMode === "moveToAccount"
                        ? "bg-[#4F46E5] text-white shadow-sm"
                        : "text-[#64748B] hover:text-[#1E293B]"
                        }`}
                    >
                      Move to Account
                    </button>
                  </div>

                  {/* Deposit to Dropdown (salesReturnAccount) */}
                  <div className="relative" ref={depositDropdownRef}>
                    <button
                      type="button"
                      onClick={() => setShowDepositDropdown(!showDepositDropdown)}
                      className="flex items-center justify-between gap-2"
                      style={{
                        height: "42px",
                        background: "rgba(217, 217, 217, 0.16)",
                        borderRadius: "12px",
                        padding: "0 16px",
                        fontFamily: "DM Sans",
                        fontWeight: 600,
                        fontSize: "14px",
                        color: "#1E293B",
                        border: "none",
                        cursor: "pointer",
                        minWidth: "180px"
                      }}
                    >
                      <span className="truncate">
                        {accounts.find((a) => a.code === depositAccountCode)
                          ? `Deposit: ${accounts.find((a) => a.code === depositAccountCode)?.name}`
                          : "Deposit to"}
                      </span>
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        className="text-[#64748B] flex-shrink-0"
                        style={{
                          transform: showDepositDropdown ? "rotate(180deg)" : "rotate(0deg)",
                          transition: "transform 0.2s ease",
                        }}
                      >
                        <path d="M6 8.59L12 14.59L18 8.59" stroke="currentColor" strokeWidth="2" />
                      </svg>
                    </button>

                    {showDepositDropdown && (
                      <div
                        className="absolute left-0 z-50 mb-2 flex flex-col bg-white rounded-[14px] shadow-xl border border-[rgba(148,163,184,0.3)] overflow-hidden"
                        style={{ bottom: "100%", width: "240px" }}
                      >
                        <div className="p-3 border-b border-[rgba(148,163,184,0.15)]">
                          <div className="relative">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                            <input
                              autoFocus
                              type="text"
                              placeholder="Search..."
                              value={depositSearch}
                              onChange={(e) => setDepositSearch(e.target.value)}
                              className="w-full bg-[#F5F5F5] rounded-lg pl-10 pr-4 py-2 text-sm text-[#1E293B] placeholder:text-[#94A3B8] outline-none focus:ring-2 focus:ring-[rgba(79,70,229,0.3)]"
                            />
                          </div>
                        </div>
                        <div className="max-h-[200px] overflow-y-auto">
                          {filteredDepositAccounts.length > 0 ? (
                            filteredDepositAccounts.map((account) => (
                              <div
                                key={account.id}
                                className={`px-4 py-3 cursor-pointer transition-colors border-b border-[rgba(148,163,184,0.1)] last:border-b-0 ${
                                  depositAccountCode === account.code
                                    ? "bg-[rgba(79,70,229,0.05)] text-red-600 font-medium"
                                    : "text-[#1E293B] hover:bg-[rgba(217,217,217,0.16)]"
                                }`}
                                onClick={() => handleDepositAccountSelect(account.code)}
                              >
                                <span className="text-sm">
                                  {account.code} - {account.name}
                                </span>
                              </div>
                            ))
                          ) : (
                            <div className="px-4 py-4 text-center text-sm text-[#94A3B8]">No results</div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Payment section — only shown for Refund */}
                {returnMode === "refund" && (
                  <div className="flex flex-col gap-3">
                    {/* Payment method buttons */}
                    <div className="flex items-center gap-2 flex-wrap">
                      {paymentMethodOptions.map((method) => (
                        <button
                          key={method}
                          onClick={() => setReturnPaymentMethod(method)}
                          className={`border rounded-xl px-4 py-2 text-sm font-semibold uppercase transition-all ${returnPaymentMethod === method
                            ? "bg-[#4F46E5] border-[#4F46E5] text-white"
                            : "bg-[rgba(79,70,229,0.05)] border-[rgba(79,70,229,0.5)] text-[#4F46E5]"
                            }`}
                        >
                          {method.toUpperCase()}
                        </button>
                      ))}
                    </div>

                    {/* Paid Amount */}
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-semibold text-[#1E293B]">
                        Paid Amount
                      </label>
                      <input
                        type="number"
                        placeholder="Enter amount"
                        value={returnPaidAmount}
                        onChange={(e) => setReturnPaidAmount(e.target.value)}
                        onWheel={(e) => e.currentTarget.blur()}
                        className="outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-10 px-4 text-sm text-[#1E293B] w-36"
                      />
                    </div>

                    {/* UPI Transaction ID */}
                    {returnPaymentMethod === "upi" && (
                      <div className="flex flex-col gap-1">
                        <label className="text-xs font-semibold text-[#1E293B]">
                          UPI Transaction ID
                        </label>
                        <input
                          type="text"
                          placeholder="Enter UPI Transaction ID"
                          value={returnUpiTransactionId}
                          onChange={(e) => setReturnUpiTransactionId(e.target.value)}
                          className="outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-10 px-4 text-sm text-[#1E293B] w-64"
                        />
                      </div>
                    )}

                    {/* Card Transaction ID */}
                    {returnPaymentMethod === "card" && (
                      <div className="flex flex-col gap-1">
                        <label className="text-xs font-semibold text-[#1E293B]">
                          Card Transaction ID
                        </label>
                        <input
                          type="text"
                          placeholder="Enter Card Transaction ID"
                          value={returnCardTransactionId}
                          onChange={(e) => setReturnCardTransactionId(e.target.value)}
                          className="outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-10 px-4 text-sm text-[#1E293B] w-64"
                        />
                      </div>
                    )}

                    {/* Cheque fields */}
                    {returnPaymentMethod === "cheque" && (
                      <div className="flex items-center gap-4 flex-wrap">
                        <div className="flex flex-col gap-1">
                          <label className="text-xs font-semibold text-[#1E293B]">
                            Cheque Ref No.
                          </label>
                          <input
                            type="text"
                            placeholder="Enter Cheque Ref No."
                            value={returnChequeRefNo}
                            onChange={(e) => setReturnChequeRefNo(e.target.value)}
                            className="outline-none placeholder:text-[#94A3B8] bg-[#F5F5F5] rounded-lg h-10 px-4 text-sm text-[#1E293B] w-44"
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-xs font-semibold text-[#1E293B]">
                            Cheque Date
                          </label>
                          <CustomDateInput
                            value={returnChequeDate}
                            onChange={(e) => setReturnChequeDate(e.target.value)}
                            className="outline-none bg-[#F5F5F5] rounded-lg h-10 px-3 text-sm text-[#1E293B] w-40"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Right: Total Refund Amount */}
              <div className="flex items-center gap-3 self-start pt-2">
                <span className="text-black font-['DM_Sans'] font-medium text-base">
                  Total Refund Amount
                </span>
                <span className="text-[#1E293B] font-['Inter'] font-medium text-[28px]">
                  ₹ {formatCurrency(totalRefundAmount)}
                </span>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="text-red-600 text-sm font-medium text-center mb-3">
                {error}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex justify-end items-center gap-4 py-2">
              <button
                onClick={handleClose}
                className="px-8 py-2.5 bg-[rgba(148,163,184,0.2)] rounded-[27px] hover:bg-gray-300 transition-colors"
              >
                <span className="text-[#94A3B8] font-['DM_Sans'] font-semibold text-base">
                  Cancel
                </span>
              </button>
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="px-8 py-2.5 bg-[#4F46E5] rounded-[27px] hover:bg-[#4338CA] transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
              >
                <span className="text-[#F6F7FB] font-['DM_Sans'] font-semibold text-base">
                  {isSaving ? "Creating Return..." : "Save and Create Return"}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
