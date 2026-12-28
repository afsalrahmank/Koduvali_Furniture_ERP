"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import { Minus, Plus, Search, X } from "lucide-react";
import {
  BillDetails,
  InvoiceItem,
} from "@/app/dashboard/sale/return/types/returnTypes";
import {
  searchSaleInvoices,
  SaleInvoiceApiResponse,
} from "@/app/dashboard/sale/return/services/saleInvoiceApi";
import {
  createSaleReturn,
  CreateSaleReturnRequest,
} from "../services/saleReturnApi";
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
  // Note: paidAmount, balanceAmount are already in SaleInvoiceApiResponse as string | number
  // isFullyPaid is covered by [key: string]: unknown in SaleInvoiceApiResponse
}

interface CreateReturnModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
  onReturnCreated?: (returnNumber: string, returnAmount: number) => void;
}

type PaymentMethodOption = "cash" | "upi" | "card" | "cheque";

export const CreateReturnModal: React.FC<CreateReturnModalProps> = ({
  isOpen,
  onClose,
  onSave,
  onReturnCreated,
}) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bill, setBill] = useState<BillDetails | null>(null);
  const [invoice, setInvoice] = useState<SaleInvoiceApiResponse | null>(null);
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SaleInvoiceApiResponse[]>(
    []
  );
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedInvoice, setSelectedInvoice] =
    useState<SaleInvoiceApiResponse | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Invoice status info
  const [invoiceIsFullyPaid, setInvoiceIsFullyPaid] = useState(false);
  const [invoicePaidAmount, setInvoicePaidAmount] = useState(0);
  const [invoiceBalanceAmount, setInvoiceBalanceAmount] = useState(0);
  const [invoiceTotalAmount, setInvoiceTotalAmount] = useState(0);

  // Account balance from customer-credits API
  const [accountBalance, setAccountBalance] = useState<number | null>(null);
  const [accountBalanceLoading, setAccountBalanceLoading] = useState(false);

  // Payment details for refund
  const [returnPaymentMethod, setReturnPaymentMethod] =
    useState<PaymentMethodOption>("cash");
  const [returnPaidAmount, setReturnPaidAmount] = useState<string>("");
  // Per-method extra fields
  const [returnUpiTransactionId, setReturnUpiTransactionId] = useState("");
  const [returnCardTransactionId, setReturnCardTransactionId] = useState("");
  const [returnChequeRefNo, setReturnChequeRefNo] = useState("");
  const [returnChequeDate, setReturnChequeDate] = useState("");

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

  // Helper function to transform invoice to bill details and load it
  const loadInvoice = useCallback(
    (inv: SaleInvoiceApiResponse) => {
      const extInv = inv as ExtendedSaleInvoice;

      // Transform API response to BillDetails format
      const transformedItems: InvoiceItem[] = (inv.items || []).map(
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
        date: inv.invoiceDate,
        invoiceNumber: inv.invoiceNumber,
        customerName: inv.customerName,
        customerPhone: inv.customerPhone || "",
        amount: Number(inv.totalAmount) || 0,
        items: transformedItems,
      };

      // Set invoice status info
      const total = Number(inv.totalAmount) || 0;
      const paid = Number(extInv.paidAmount) || 0;
      const balance = Number(extInv.balanceAmount) ?? total - paid;
      setInvoiceTotalAmount(total);
      setInvoiceIsFullyPaid(Boolean(extInv["isFullyPaid"]));
      setInvoicePaidAmount(paid);
      setInvoiceBalanceAmount(balance);

      setBill(billData);
      setInvoice(inv);
      setItems(transformedItems);
      setStep(2);
      setShowDropdown(false);
      setSearchResults([]);
      setSelectedInvoice(null);

      // Fetch account balance for this customer
      if (inv.customerName) {
        fetchAccountBalance(inv.customerName);
      }
    },
    [fetchAccountBalance]
  );

  const handleInvoiceSelect = useCallback(
    (inv: SaleInvoiceApiResponse) => {
      setSelectedInvoice(inv);
      setShowDropdown(false);
      loadInvoice(inv);
    },
    [loadInvoice]
  );

  const handleSearchBill = useCallback(
    async (query: string) => {
      // Cancel any pending debounced search to prevent duplicate API calls
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
        searchTimeoutRef.current = null;
      }

      const searchQuery = query;

      if (!searchQuery || searchQuery.trim().length < 3) {
        setSearchResults([]);
        setShowDropdown(false);
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        // Search for invoices (supports invoice number, customer name, customer number)
        const invoices = await searchSaleInvoices(searchQuery);

        if (invoices.length === 0) {
          setSearchResults([]);
          setShowDropdown(false);
          throw new Error("Invoice not found");
        }

        // Store all search results
        setSearchResults(invoices);

        // If search query looks like an invoice number (contains common prefixes or is alphanumeric),
        // check for exact match
        const looksLikeInvoiceNumber = /^[A-Z0-9-]+$/i.test(
          searchQuery.trim()
        );
        let exactMatch: SaleInvoiceApiResponse | undefined;

        if (looksLikeInvoiceNumber) {
          // Try to find exact match first
          exactMatch = invoices.find(
            (inv) =>
              inv.invoiceNumber.toUpperCase() ===
              searchQuery.trim().toUpperCase()
          );
        }

        // Determine whether to show dropdown or auto-select:
        // - If multiple results (>1): always show dropdown
        // - If single result and exact match: auto-select
        // - If single result but not exact match: show dropdown
        if (invoices.length > 1) {
          // Multiple results: show dropdown for user selection
          setShowDropdown(true);
          setSelectedInvoice(null);
        } else if (invoices.length === 1 && exactMatch) {
          // Single exact match: auto-select and load
          loadInvoice(exactMatch);
        } else {
          // Single result but not exact match: show dropdown
          setShowDropdown(true);
          setSelectedInvoice(null);
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to fetch invoice"
        );
        setSearchResults([]);
        setShowDropdown(false);
      } finally {
        setIsLoading(false);
      }
    },
    [loadInvoice]
  );

  // Debounced auto-search: trigger search 500ms after user stops typing
  useEffect(() => {
    if (step !== 1) return;
    if (invoiceNumber.trim().length < 3) {
      setSearchResults([]);
      setShowDropdown(false);
      return;
    }
    const timer = setTimeout(() => {
      handleSearchBill(invoiceNumber.trim());
    }, 500);
    return () => clearTimeout(timer);
  }, [invoiceNumber, step, handleSearchBill]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setShowDropdown(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Debounced search effect (similar to purchase return page)
  // Must be called before early return to comply with React hooks rules
  useEffect(() => {
    if (!isOpen) return; // Don't search if modal is closed
    if (!invoiceNumber.trim() || invoiceNumber.trim().length < 5) {
      setError(null);
      setSearchResults([]);
      setShowDropdown(false);
      // Clear any pending timeout
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
        searchTimeoutRef.current = null;
      }
      return;
    }

    // Clear any existing timeout before setting a new one
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    searchTimeoutRef.current = setTimeout(() => {
      handleSearchBill(invoiceNumber.trim());
      searchTimeoutRef.current = null;
    }, 400);

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
        searchTimeoutRef.current = null;
      }
    };
  }, [invoiceNumber, isOpen, handleSearchBill]);

  if (!isOpen) return null;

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
    setStep(1);
    setInvoiceNumber("");
    setError(null);
    setBill(null);
    setInvoice(null);
    setItems([]);
    setSearchQuery("");
    setIsSaving(false);
    setSearchResults([]);
    setShowDropdown(false);
    setSelectedInvoice(null);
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
      // Cast invoice to extended type to access all properties
      const extendedInvoice = invoice as ExtendedSaleInvoice;

      // Determine payment fields
      const paidAmountNum = parseFloat(returnPaidAmount) || 0;
      const isFullyPaidReturn = paidAmountNum >= totalRefundAmount;
      const paymentMethodsForReturn = returnPaymentMethod ? [returnPaymentMethod] : [];
      let paymentBreakdownForReturn: Array<{ method: string; amount: number;[key: string]: unknown }> = [];
      if (paidAmountNum > 0) {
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

      // Build return request - ensure all numbers are numbers, not strings
      const returnRequest: CreateSaleReturnRequest = {
        salesInvoiceId: invoice.id,
        types: extendedInvoice.types || ["general"],
        customerId: invoice.customerId,
        customerCode: invoice.customerCode,
        customerName: invoice.customerName,
        customerPhone: invoice.customerPhone || "",
        returnDate: new Date().toISOString().split("T")[0],
        salesmanId:
          extendedInvoice.salesmanId &&
            extendedInvoice.salesmanId.trim() !== ""
            ? extendedInvoice.salesmanId
            : undefined,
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
        saveAsDraft: false,
        returnNote:
          returnItems
            .map((item) =>
              item.reason ? `${item.productName}: ${item.reason}` : null
            )
            .filter(Boolean)
            .join("; ") || undefined,
        items: returnItems.map((item) => {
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
        }),
      };

      const response = await createSaleReturn(returnRequest);

      // Call callback with return number and amount
      if (onReturnCreated) {
        onReturnCreated(response.returnNumber, Number(response.totalAmount) || 0);
      }

      onSave();
      handleClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create return");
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

  // Build invoice status label
  const getInvoiceStatusLabel = () => {
    if (invoiceIsFullyPaid) {
      return (
        <>
          <span className="font-medium text-sm text-[#64748B]">
            Invoice status : fully paid
          </span>
          <span className="font-semibold text-lg text-[#1E293B]">
            ₹{formatCurrency(invoiceTotalAmount)}
          </span>
        </>
      );
    }
    if (invoicePaidAmount > 0) {
      return (
        <>
          <span className="font-medium text-sm text-[#64748B]">
            Invoice status : Partial
          </span>
          <span className="font-medium text-sm text-[#64748B]">
            paid amount : ₹{formatCurrency(invoicePaidAmount)}
          </span>
          <span className="font-medium text-sm text-[#64748B]">
            balance amount : ₹{formatCurrency(invoiceBalanceAmount)}
          </span>
        </>
      );
    }
    return (
      <>
        <span className="font-medium text-sm text-[#64748B]">
          Invoice status : Unpaid
        </span>
        <span className="font-semibold text-lg text-[#1E293B]">
          ₹{formatCurrency(invoiceTotalAmount)}
        </span>
      </>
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
      <>
        <span className="font-medium text-sm text-[#64748B]">
          Account balance
        </span>
        <span className="font-semibold text-lg text-[#1E293B]">
          {isCredit ? "-" : "+"}₹{formatCurrency(absAmount)}{" "}
          {isCredit ? "credit" : "debit"}
        </span>
      </>
    );
  };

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

        {step === 1 ? (
          /* Step 1: Invoice Search */
          <div className="flex flex-col items-center justify-start h-full gap-6 pt-16 pb-72 min-h-[500px]">
            <h2
              className="text-[24px] font-semibold text-black mb-4"
              style={{ fontFamily: "DM Sans", letterSpacing: "-0.02em" }}
            >
              Search Invoice
            </h2>

            <div className="w-full max-w-md flex flex-col gap-4">
              <div className="flex flex-col gap-2 relative" ref={dropdownRef}>
                <label
                  className="text-[16px] font-semibold text-[#0F172A]"
                  style={{ fontFamily: "DM Sans", letterSpacing: "-0.02em" }}
                >
                  Invoice #
                </label>
                <input
                  type="text"
                  value={invoiceNumber}
                  onChange={(e) => {
                    setInvoiceNumber(e.target.value);
                    setError(null);
                    setShowDropdown(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && invoiceNumber.trim().length >= 3) {
                      handleSearchBill(invoiceNumber.trim());
                    }
                  }}
                  placeholder="Enter Invoice #/ Customer Number / Name"
                  className="w-full h-12 px-4 bg-[rgba(217,217,217,0.16)] rounded-[14px] text-[16px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                  style={{ fontFamily: "DM Sans" }}
                  disabled={isLoading}
                />

                {/* Dropdown for invoice selection */}
                {showDropdown && searchResults.length > 0 && (
                  <div className="absolute z-50 w-full mt-2 bg-white border border-gray-200 rounded-[14px] shadow-lg max-h-60 overflow-y-auto top-full">
                    {isLoading ? (
                      <div className="px-4 py-3 text-sm text-gray-500">
                        Searching...
                      </div>
                    ) : searchResults.length === 0 ? (
                      <div className="px-4 py-3 text-sm text-gray-500">
                        No invoices found
                      </div>
                    ) : (
                      searchResults.map((inv) => (
                        <button
                          key={inv.id}
                          type="button"
                          onClick={() => handleInvoiceSelect(inv)}
                          className="w-full px-4 py-3 text-left hover:bg-gray-50 border-b border-gray-100 last:border-b-0 transition-colors"
                        >
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-[#0F172A] text-sm">
                                {inv.invoiceNumber}
                              </span>
                              <span className="font-medium text-[#1E293B] text-sm">
                                ₹ {formatCurrency(Number(inv.totalAmount))}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-xs text-[#64748B]">
                              <span>{inv.customerName}</span>
                              {inv.customerPhone && (
                                <>
                                  <span>•</span>
                                  <span>{inv.customerPhone}</span>
                                </>
                              )}
                              <span>•</span>
                              <span>{formatDate(inv.invoiceDate)}</span>
                            </div>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              {error && (
                <div className="text-red-600 text-sm font-medium">{error}</div>
              )}

              <button
                onClick={() => {
                  // If invoice is already selected from dropdown, use it
                  if (selectedInvoice) {
                    handleInvoiceSelect(selectedInvoice);
                  } else if (searchResults.length > 0 && !showDropdown) {
                    // If we have results but dropdown is closed, show it
                    setShowDropdown(true);
                  } else {
                    // Otherwise, perform search
                    handleSearchBill(invoiceNumber.trim());
                  }
                }}
                disabled={
                  isLoading ||
                  !invoiceNumber.trim() ||
                  invoiceNumber.trim().length < 3
                }
                className="w-full h-12 bg-[#4F46E5] rounded-[27px] text-white font-semibold text-base hover:bg-[#4338CA] transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
                style={{ fontFamily: "DM Sans", letterSpacing: "-0.02em" }}
              >
                {isLoading ? "Searching..." : "Search bill"}
              </button>
            </div>
          </div>
        ) : (
          /* Step 2: Return Window */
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

              {/* Invoice Status Pill */}
              <div className="flex flex-col gap-1 items-center justify-center bg-[#EEF2FF] rounded-2xl px-6 py-4 min-w-[180px] min-h-[100px]">
                {getInvoiceStatusLabel()}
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
              <div className="flex justify-end items-center gap-4">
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
        )}
      </div>
    </div>
  );
};
