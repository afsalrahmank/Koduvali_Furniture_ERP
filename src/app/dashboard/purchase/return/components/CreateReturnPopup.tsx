"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import { Minus, Plus, Search, X } from "lucide-react";
import {
  BillDetails,
  InvoiceItem,
} from "../types/purchaseReturnTypes";
import {
  createPurchaseReturn,
  searchPurchaseInvoices,
  type PurchaseReturnRequest,
  type PurchaseInvoiceApiResponse,
} from "../services/purchaseReturnApi";
import { getVendorCreditReport } from "@/app/dashboard/credit/services/vendorCreditApi";
import { getStore, getUser, authenticatedFetch } from "@/lib/auth";
import { useSettingsContext } from "@/app/dashboard/settings/context/SettingsContext";
import { numberToWords } from "@/app/dashboard/settings/invoice-options/templates/utils/numberToWords";
import { printSaleInvoice } from "@/app/dashboard/sale/new/utils/printInvoice";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") || "";
const getApiUrl = (path: string) => `${API_BASE_URL}/${path.replace(/^\/+/, "")}`;

interface CreateReturnPopupProps {
  bill?: BillDetails | null;
  onClose: () => void;
  onSave: () => void;
  onReturnCreated?: (returnNumber: string, returnAmount: number) => void;
}

type ReturnMode = "refund" | "moveToAccount";
type PaymentMethodOption = "cash" | "upi" | "card" | "cheque" | "both";

const paymentMethodOptions: PaymentMethodOption[] = [
  "cash",
  "upi",
  "card",
  "cheque",
  "both",
];

export default function CreateReturnPopup({
  bill: initialBill,
  onClose,
  onSave,
  onReturnCreated,
}: CreateReturnPopupProps) {
  const [step, setStep] = useState<1 | 2>(initialBill ? 2 : 1);
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bill, setBill] = useState<BillDetails | null>(initialBill || null);
  const [items, setItems] = useState<InvoiceItem[]>(initialBill?.items || []);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<
    PurchaseInvoiceApiResponse[]
  >([]);
  const [showDropdown, setShowDropdown] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Accounts for accounting dropdowns
  const [accounts, setAccounts] = useState<Array<{ id: string; code: string; name: string }>>([]);
  const [selectedAccountCode, setSelectedAccountCode] = useState("");
  const [depositAccountCode, setDepositAccountCode] = useState("");
  const [isAccountDropdownOpen, setIsAccountDropdownOpen] = useState(false);
  const accountDropdownRef = useRef<HTMLDivElement>(null);
  const [accountSearch, setAccountSearch] = useState("");
  const [isDepositDropdownOpen, setIsDepositDropdownOpen] = useState(false);
  const depositDropdownRef = useRef<HTMLDivElement>(null);
  const [depositSearch, setDepositSearch] = useState("");

  // Vendor status info
  const [invoiceIsFullyPaid, setInvoiceIsFullyPaid] = useState(false);
  const [invoicePaidAmount, setInvoicePaidAmount] = useState(0);
  const [invoiceBalanceAmount, setInvoiceBalanceAmount] = useState(0);
  const [invoiceTotalAmount, setInvoiceTotalAmount] = useState(0);

  // Account balance (Placeholder for merchant credits if available)
  const [accountBalance, setAccountBalance] = useState<number | null>(null);

  // Payment details for refund
  const [returnMode, setReturnMode] = useState<ReturnMode>("refund");
  const [returnPaymentMethod, setReturnPaymentMethod] =
    useState<PaymentMethodOption>("cash");
  const [returnPaidAmount, setReturnPaidAmount] = useState<string>("");
  const [returnUpiTransactionId, setReturnUpiTransactionId] = useState("");
  const [returnCardTransactionId, setReturnCardTransactionId] = useState("");
  const [returnChequeRefNo, setReturnChequeRefNo] = useState("");
  const [returnChequeDate, setReturnChequeDate] = useState("");

  // "Both" option amounts
  const [returnCashAmount, setReturnCashAmount] = useState<string>("");
  const [returnUpiAmount, setReturnUpiAmount] = useState<string>("");
  const [returnCardAmount, setReturnCardAmount] = useState<string>("");
  const [returnChequeAmount, setReturnChequeAmount] = useState<string>("");

  const { invoiceSettings, printSettings } = useSettingsContext();

  // Fetch accounts list + account-mapping on popup mount
  useEffect(() => {
    const fetchAccountsAndMapping = async () => {
      try {
        const accountsRes = await authenticatedFetch(
          getApiUrl("accounting/accounts"),
          { method: "GET", headers: { accept: "application/json" } }
        );
        if (accountsRes.ok) {
          const data = await accountsRes.json();
          const mapped = (Array.isArray(data) ? data : []).map(
            (a: { id: string; code: string; name: string }) => ({
              id: a.id,
              code: a.code,
              name: a.name,
            })
          );
          setAccounts(mapped);
        }
      } catch (err) {
        console.error("Error fetching accounts:", err);
      }

      try {
        const mappingRes = await authenticatedFetch(
          getApiUrl("accounting/account-mapping"),
          { method: "GET", headers: { accept: "application/json" } }
        );
        if (mappingRes.ok) {
          const mapping = await mappingRes.json();
          if (mapping.accountsReceivable) {
            setSelectedAccountCode(mapping.accountsReceivable);
          }
          if (mapping.purchaseReturnAccount) {
            setDepositAccountCode(mapping.purchaseReturnAccount);
          }
        }
      } catch (err) {
        console.error("Error fetching account-mapping:", err);
      }
    };
    fetchAccountsAndMapping();
  }, []);

  // Handler: Accounts dropdown (accountsReceivable)
  const handleAccountSelect = async (accountCode: string) => {
    setSelectedAccountCode(accountCode);
    try {
      await authenticatedFetch(
        getApiUrl("accounting/account-mapping"),
        {
          method: "PUT",
          headers: { accept: "application/json", "Content-Type": "application/json" },
          body: JSON.stringify({ accountsReceivable: accountCode }),
        }
      );
    } catch (err) {
      console.error("Error updating account mapping (accountsReceivable):", err);
    }
  };

  // Handler: Deposit to dropdown (purchaseReturnAccount)
  const handleDepositAccountSelect = async (accountCode: string) => {
    setDepositAccountCode(accountCode);
    try {
      await authenticatedFetch(
        getApiUrl("accounting/account-mapping"),
        {
          method: "PUT",
          headers: { accept: "application/json", "Content-Type": "application/json" },
          body: JSON.stringify({ purchaseReturnAccount: accountCode }),
        }
      );
    } catch (err) {
      console.error("Error updating account mapping (purchaseReturnAccount):", err);
    }
  };

  // Fetch account balance for a vendor
  const fetchAccountBalance = useCallback(async (vendorId: string) => {
    if (!vendorId) return;
    try {
      const data = await getVendorCreditReport({ vendorId });
      if (data.vendors && data.vendors.length > 0) {
        const vendorRow = data.vendors.find((v) => v.vendorId === vendorId);
        if (vendorRow) {
          setAccountBalance(Number(vendorRow.availableCredits) || 0);
        }
      }
    } catch (err) {
      console.error("Failed to fetch vendor credit balance:", err);
      setAccountBalance(null);
    }
  }, []);

  // Load initial data if bill is provided
  useEffect(() => {
    if (initialBill) {
      setBill(initialBill);
      setItems(initialBill.items || []);
      setInvoiceTotalAmount(initialBill.amount || 0);
      setStep(2);
      if (initialBill.vendorId) {
        fetchAccountBalance(initialBill.vendorId);
      }
    }
  }, [initialBill, fetchAccountBalance]);

  // Transform API invoice to BillDetails format
  const loadInvoice = useCallback((inv: PurchaseInvoiceApiResponse) => {
    const transformedItems: InvoiceItem[] = (inv.items || []).map(
      (item, index) => {
        const itemId = item.id || item.productId || `item-${index}`;
        return {
          id: itemId,
          productId: item.productId || item.product?.id || item.proId || "",
          productCode: item.product?.productCode || item.proCode || "",
          productName: item.itemName || item.proName || "",
          barcode: item.barcode || "",
          originalQty: Number(item.quantity) || 0,
          maxReturnQty: Number(item.remainingReturnableQuantity ?? item.quantity) || 0,
          returnQuantity: 0,
          sRate: Number(item.purchaseRate || item.rate || 0),
          rate: Number(item.rate || 0),
          purchasePrice: Number(item.product?.purchasePrice || item.purchaseRate || item.rate || 0),
          gstRate: Number(item.product?.gstRate || item.taxPercent || 0),
          reason: "",
          originalItem: item,
        } as InvoiceItem & { originalItem?: typeof item };
      }
    );

    const billData: BillDetails = {
      date: inv.invoiceDate,
      invoiceNumber: inv.invoiceNumber,
      invoiceId: inv.id,
      vendorId: inv.vendorId,
      vendorCode: inv.vendorCode,
      vendorName:
        inv.vendorName && inv.vendorName !== "Unknown Vendor"
          ? inv.vendorName
          : inv.vendor?.vendorName || "Unknown Vendor",
      vendorPhone:
        inv.vendorPhone && inv.vendorPhone !== "N/A"
          ? inv.vendorPhone
          : inv.vendor?.contactNumber || "",
      vendorAddress: String(inv.vendor?.address || ""),
      vendorGstin: String(inv.vendor?.gstin || ""),
      amount: Number(inv.totalAmount) || 0,
      items: transformedItems,
    };

    const total = Number(inv.totalAmount) || 0;
    const paid = Number(inv.paidAmount) || 0;
    const balance =
      inv.balanceAmount !== undefined && inv.balanceAmount !== null
        ? Number(inv.balanceAmount)
        : total - paid;

    setInvoiceTotalAmount(total);
    setInvoiceIsFullyPaid(balance <= 0 && total > 0);
    setInvoicePaidAmount(paid);
    setInvoiceBalanceAmount(balance);

    setBill(billData);
    setItems(transformedItems);
    setStep(2);
    setShowDropdown(false);
    setSearchResults([]);

    if (inv.vendorId) {
      fetchAccountBalance(inv.vendorId);
    }
  }, [fetchAccountBalance]);

  const handleInvoiceSelect = useCallback(
    (inv: PurchaseInvoiceApiResponse) => {
      setShowDropdown(false);
      loadInvoice(inv);
    },
    [loadInvoice]
  );

  const handleSearchBill = useCallback(
    async (query: string) => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
        searchTimeoutRef.current = null;
      }

      if (!query || query.trim().length < 3) {
        setSearchResults([]);
        setShowDropdown(false);
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const invoices = await searchPurchaseInvoices(query.trim());

        if (invoices.length === 0) {
          setSearchResults([]);
          setShowDropdown(false);
          throw new Error("Invoice not found");
        }

        setSearchResults(invoices);

        const looksLikeInvoiceNumber = /^[A-Z0-9-]+$/i.test(query.trim());
        let exactMatch: PurchaseInvoiceApiResponse | undefined;

        if (looksLikeInvoiceNumber) {
          exactMatch = invoices.find(
            (inv) =>
              inv.invoiceNumber.toUpperCase() === query.trim().toUpperCase()
          );
        }

        if (invoices.length > 1) {
          setShowDropdown(true);
        } else if (invoices.length === 1 && exactMatch) {
          loadInvoice(exactMatch);
        } else {
          setShowDropdown(true);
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

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setShowDropdown(false);
      }
      if (
        accountDropdownRef.current &&
        !accountDropdownRef.current.contains(event.target as Node)
      ) {
        setIsAccountDropdownOpen(false);
        setAccountSearch("");
      }
      if (
        depositDropdownRef.current &&
        !depositDropdownRef.current.contains(event.target as Node)
      ) {
        setIsDepositDropdownOpen(false);
        setDepositSearch("");
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleQuantityChange = (id: string, change: number) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const limit = typeof item.maxReturnQty === "number" ? item.maxReturnQty : item.originalQty;

          if (change > 0 && item.returnQuantity >= limit) {
            return item;
          }

          const newQty = Math.max(
            0,
            Math.min(limit, item.returnQuantity + change)
          );
          return { ...item, returnQuantity: newQty };
        }
        return item;
      })
    );
  };

  const handleReasonChange = (id: string, reason: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, reason } : item))
    );
  };

  const handleClose = () => {
    setStep(1);
    setInvoiceNumber("");
    setError(null);
    setBill(null);
    setItems([]);
    setSearchQuery("");
    setIsSaving(false);
    setSearchResults([]);
    setShowDropdown(false);
    onClose();
  };

  const toNumber = (value: string | number | null | undefined): number => {
    if (value === null || value === undefined || value === "") return 0;
    if (typeof value === "number") return isNaN(value) ? 0 : value;
    const num = parseFloat(String(value).replace(/[^\d.-]/g, ""));
    return isNaN(num) ? 0 : num;
  };

  const getLogoDataUrl = (logoBase64?: string): string | undefined => {
    if (!logoBase64) return undefined;
    if (logoBase64.startsWith("data:")) return logoBase64;
    return `data:image/png;base64,${logoBase64}`;
  };

  const getVisibleColumns = (): string[] => {
    if (invoiceSettings?.invoicePrintTableColumns) {
      const printColumns = Object.keys(
        invoiceSettings.invoicePrintTableColumns
      ).filter(
        (key) =>
          (invoiceSettings.invoicePrintTableColumns as Record<string, boolean>)[
            key
          ]
      );
      if (printColumns.length > 0) return printColumns;
    }
    return ["itemName", "qty", "rate", "totalAmount"];
  };

  const handleSaveAndPrint = async () => {
    if (!bill) {
      setError("Invoice data not available");
      return;
    }

    const returnItems = items.filter((item) => item.returnQuantity > 0);
    if (returnItems.length === 0) {
      setError("Please select at least one item to return");
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      const store = getStore();
      const user = getUser();
      if (!store || !user) {
        throw new Error("Authentication required. Please sign in again.");
      }

      const now = new Date();
      const returnDate = now.toISOString().split("T")[0];
      const returnTime = now.toISOString();

      const totalRefundValue = returnItems.reduce(
        (sum, item) => sum + item.returnQuantity * item.sRate,
        0
      );

      const paidAmountNum =
        returnMode === "refund" ? parseFloat(returnPaidAmount) || 0 : 0;
      const paymentBreakdownForReturn: Array<{
        method: string;
        amount: number;
        [key: string]: unknown;
      }> = [];

      if (returnMode === "refund") {
        if (returnPaymentMethod === "both") {
          if (parseFloat(returnCashAmount) > 0) {
            paymentBreakdownForReturn.push({
              method: "cash",
              amount: parseFloat(returnCashAmount),
            });
          }
          if (parseFloat(returnUpiAmount) > 0) {
            paymentBreakdownForReturn.push({
              method: "upi",
              amount: parseFloat(returnUpiAmount),
              transactionId: returnUpiTransactionId || undefined,
            });
          }
          if (parseFloat(returnCardAmount) > 0) {
            paymentBreakdownForReturn.push({
              method: "card",
              amount: parseFloat(returnCardAmount),
              transactionId: returnCardTransactionId || undefined,
            });
          }
          if (parseFloat(returnChequeAmount) > 0) {
            paymentBreakdownForReturn.push({
              method: "cheque",
              amount: parseFloat(returnChequeAmount),
              checkNumber: returnChequeRefNo || undefined,
              checkDate: returnChequeDate ? new Date(returnChequeDate).toISOString() : undefined,
            });
          }
        } else if (paidAmountNum > 0) {
          const entry: {
            method: string;
            amount: number;
            [key: string]: unknown;
          } = {
            method: returnPaymentMethod,
            amount: paidAmountNum,
          };
          if (returnPaymentMethod === "upi" && returnUpiTransactionId)
            entry.transactionId = returnUpiTransactionId;
          else if (returnPaymentMethod === "card" && returnCardTransactionId)
            entry.transactionId = returnCardTransactionId;
          else if (returnPaymentMethod === "cheque") {
            if (returnChequeRefNo) entry.checkNumber = returnChequeRefNo;
            if (returnChequeDate)
              entry.checkDate = new Date(returnChequeDate).toISOString();
          }
          paymentBreakdownForReturn.push(entry);
        }
      }

      const finalPaidAmount = returnPaymentMethod === "both"
        ? (parseFloat(returnCashAmount) || 0) +
          (parseFloat(returnUpiAmount) || 0) +
          (parseFloat(returnCardAmount) || 0) +
          (parseFloat(returnChequeAmount) || 0)
        : paidAmountNum;

      const payload: PurchaseReturnRequest = {
        originalPurchaseInvoiceId: bill.invoiceId || "",
        originalPurchaseInvoiceNumber: bill.invoiceNumber,
        vendorId: bill.vendorId || "",
        vendorCode: bill.vendorCode || "",
        vendorName: bill.vendorName,
        vendorPhone: bill.vendorPhone,
        returnDate,
        returnTime,
        isTaxInclusive: false,
        showBeforeTax: true,
        showAfterTax: true,
        returnType: "refund",
        paymentMethods: returnMode === "refund" ? [returnPaymentMethod] : [],
        paymentBreakdown: paymentBreakdownForReturn,
        isFullyPaid: returnMode === "refund" && finalPaidAmount >= totalRefundValue,
        paidAmount: finalPaidAmount,
        items: returnItems.map((item, idx) => ({
          productId: item.productId,
          itemName: item.productName,
          barcode: item.barcode,
          quantity: toNumber(item.originalQty),
          rate: toNumber(item.rate),
          purchaseRate: toNumber(item.sRate),
          rateAfterDiscountAdjustment: toNumber(item.rate),
          billedCost: toNumber(item.sRate),
          purchaseAmount: toNumber(item.returnQuantity * item.sRate),
          billedAmount: toNumber(item.returnQuantity * item.sRate),
          saleAmount: toNumber(item.returnQuantity * item.rate),
          returnQuantity: toNumber(item.returnQuantity),
          reason: item.reason || "",
          sequenceNumber: idx + 1,
        })),
        storeId: store.id,
        createdBy: user.id,
        saveAsDraft: true,
      };

      const createdReturn = await createPurchaseReturn(payload);

      if (onReturnCreated) {
        onReturnCreated(
          createdReturn.returnNumber,
          Number(totalRefundValue) || 0
        );
      }

      type CreatedItem = { product?: { purchasePrice?: string | number; gstRate?: string | number }; itemName?: string; returnQuantity?: string | number; purchaseRate?: string | number; rate?: string | number; hsnCode?: string; mrp?: string | number; [key: string]: unknown };
      const createdItems = (createdReturn.items as CreatedItem[] | undefined) || [];
      const printItems = createdItems.map((item) => {
        const purchasePrice = parseFloat(String(item.product?.purchasePrice || item.purchaseRate || item.rate || 0));
        const purchaseRate = parseFloat(String(item.purchaseRate || item.rate || 0));
        const gstRate = parseFloat(String(item.product?.gstRate || 0));
        const qty = parseFloat(String(item.returnQuantity || 0));
        const amount = qty * purchaseRate;
        const discountAmt = Math.max(0, purchasePrice - purchaseRate) * qty;
        return {
          itemName: item.itemName || "",
          quantity: qty,
          rate: purchasePrice,
          sRate: purchaseRate,
          amount,
          hsnCode: item.hsnCode,
          taxPercent: gstRate,
          mrp: parseFloat(String(item.mrp || 0)),
          discountAmount: discountAmt,
          discountPct: 0,
        };
      });

      const printSubTotal = printItems.reduce((sum, i) => sum + i.amount, 0);
      const printTotal = printSubTotal;

      const template = (invoiceSettings?.invoiceTemplate || "template1") as
        | "template0"
        | "template1"
        | "template2";

      const invoiceProps = {
        ...(invoiceSettings?.saleInvoiceShowCompanyName &&
          invoiceSettings?.saleInvoicePrintCompanyName && {
          companyName: invoiceSettings.saleInvoicePrintCompanyName,
        }),
        ...(invoiceSettings?.saleInvoiceShowCompanyLogo &&
          invoiceSettings?.saleInvoicePrintCompanyLogo && {
          companyLogo: getLogoDataUrl(
            invoiceSettings.saleInvoicePrintCompanyLogo
          ),
        }),
        ...(invoiceSettings?.saleInvoiceShowCompanyAddress &&
          invoiceSettings?.saleInvoicePrintCompanyAddress && {
          companyAddress: invoiceSettings.saleInvoicePrintCompanyAddress,
        }),
        ...(invoiceSettings?.saleInvoiceShowCompanyEmail &&
          invoiceSettings?.saleInvoicePrintCompanyEmail && {
          companyEmail: invoiceSettings.saleInvoicePrintCompanyEmail,
        }),
        ...(invoiceSettings?.saleInvoiceShowCompanyPhone &&
          invoiceSettings?.saleInvoicePrintCompanyPhone && {
          companyPhone: invoiceSettings.saleInvoicePrintCompanyPhone,
        }),
        ...(invoiceSettings?.saleInvoiceShowCompanyGstNumber &&
          invoiceSettings?.saleInvoicePrintCompanyGstNumber && {
          companyGstin: invoiceSettings.saleInvoicePrintCompanyGstNumber,
        }),
        ...(invoiceSettings?.invoicePrimaryColor && {
          primaryColor: invoiceSettings.invoicePrimaryColor,
        }),
        ...(printSettings?.printPaperSize && {
          paperSize: printSettings.printPaperSize,
        }),
        ...(printSettings?.printOrientation && {
          orientation: printSettings.printOrientation as
            | "portrait"
            | "landscape",
        }),
        ...(invoiceSettings?.invoiceEndingNote && {
          endingNote: invoiceSettings.invoiceEndingNote,
        }),
        ...(invoiceSettings?.invoicePaperType && {
          paperType: invoiceSettings.invoicePaperType,
        }),
        ...(invoiceSettings?.invoiceExtraSpaceTop !== undefined && {
          extraSpaceTop: invoiceSettings.invoiceExtraSpaceTop,
        }),
        visibleColumns: getVisibleColumns(),
        documentTitle: "PURCHASE RETURN",
        invoiceNumber: createdReturn.returnNumber || `PR-${Date.now()}`,
        invoiceDate: returnDate,
        customerName: bill.vendorName,
        customerPhone: bill.vendorPhone,
        customerAddress: String(bill.vendorAddress || ""),
        customerGstin: String(bill.vendorGstin || ""),
        items: printItems,
        subTotal: printSubTotal,
        total: printTotal,
        totalInWords: numberToWords(printTotal),
        paymentMade: finalPaidAmount,
        balanceDue: printTotal - finalPaidAmount,
        cgstAmount: 0,
        sgstAmount: 0,
        igstAmount: 0,
        gstPercent: printItems[0]?.taxPercent || 0,
        isTaxInclusive: false,
        remarks: `Original Invoice: ${bill.invoiceNumber}`,
      };

      printSaleInvoice(template, invoiceProps, () => {
        onSave();
        handleClose();
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save purchase return"
      );
    } finally {
      setIsSaving(false);
    }
  };

  const totalRefundAmount = items.reduce(
    (sum, item) => sum + item.returnQuantity * item.sRate,
    0
  );

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);

  const calculateDaysAgo = (dateString: string): string => {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
      return "some time ago";
    }
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    return `${diffDays} days ago`;
  };

  const formatDateLabel = (dateString: string): string => {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
      return dateString;
    }
    return date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const filteredItemsList = items.filter((item) => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return (
      item.productCode.toLowerCase().includes(query) ||
      item.productName.toLowerCase().includes(query) ||
      item.barcode.toLowerCase().includes(query)
    );
  });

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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
      <div className="relative bg-white rounded-2xl w-full max-w-[1107px] flex flex-col p-10 overflow-hidden shadow-2xl max-h-[95vh]">
        {/* Close Button */}
        <button
          onClick={handleClose}
          className="absolute top-6 right-6 w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors z-10"
        >
          <X className="w-5 h-5 text-gray-500" />
        </button>

        {step === 1 ? (
          /* Step 1: Search Invoice */
          <div className="flex flex-col items-center justify-center py-12 px-6">
            <div className="w-full max-w-md flex flex-col gap-6">
              <div className="text-center">
                <h2 className="text-2xl font-bold text-[#1E293B] mb-2">
                  Create Purchase Return
                </h2>
                <p className="text-sm text-[#64748B]">
                  Enter the invoice number or vendor name to search
                </p>
              </div>

              <div className="relative" ref={dropdownRef}>
                <div className="relative">
                  <input
                    type="text"
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    placeholder="Enter Invoice Number or Vendor Name"
                    className="w-full h-12 bg-[rgba(217,217,217,0.16)] rounded-[14px] px-4 pr-10 text-sm text-[#1E293B] placeholder-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                  />
                  <Search className="absolute right-3 top-3.5 w-5 h-5 text-[#94A3B8]" />
                </div>

                {/* Dropdown with search results */}
                {showDropdown && searchResults.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-[14px] shadow-lg border border-gray-100 max-h-60 overflow-y-auto z-20">
                    {searchResults.map((inv) => (
                      <button
                        key={inv.id}
                        onClick={() => handleInvoiceSelect(inv)}
                        className="w-full px-4 py-3 text-left hover:bg-gray-50 border-b border-gray-50 last:border-0 transition-colors flex items-center justify-between"
                      >
                        <div>
                          <div className="font-semibold text-sm text-[#1E293B]">
                            {inv.invoiceNumber}
                            <span className="ml-2 text-xs font-normal text-gray-400">
                              (₹{Number(inv.totalAmount || 0).toFixed(2)})
                            </span>
                          </div>
                          <div className="text-xs text-[#64748B]">
                            {inv.vendorName} • {formatDateLabel(inv.invoiceDate)}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {error && (
                <div className="text-red-600 text-sm font-medium">{error}</div>
              )}

              <button
                onClick={() => handleSearchBill(invoiceNumber)}
                disabled={isLoading || invoiceNumber.trim().length < 3}
                className="w-full h-12 bg-[#4F46E5] rounded-[27px] text-white font-semibold text-base hover:bg-[#4338CA] transition-colors disabled:bg-gray-300"
              >
                {isLoading ? "Searching..." : "Search Bill"}
              </button>
            </div>
          </div>
        ) : (
          /* Step 2: Return Details */
          <div
            className="flex flex-col gap-0 overflow-y-auto"
            style={{ maxHeight: "calc(95vh - 120px)" }}
          >
            {/* Header section with vendor details card */}
            <div className="flex flex-row gap-4 items-start mb-5 flex-shrink-0">
              {/* Vendor Summary Card - Reduced width */}
              <div className="flex flex-row items-center gap-4 bg-white rounded-2xl p-4 border-l-[8px] border-[#4F46E5] shadow-sm min-w-[380px]">
                <div className="relative w-[72px] h-[72px] flex-shrink-0">
                  <Image
                    src="/customerDetailsIcon.svg"
                    alt="Vendor Details"
                    width={72}
                    height={72}
                    className="w-full h-full"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <h3 className="font-semibold text-[18px] text-[#1E293B]">
                    {bill?.vendorName}
                  </h3>
                  <p className="text-sm text-[#64748B]">{bill?.vendorPhone}</p>
                  <p className="text-sm text-[#64748B]">
                    Invoice: {bill?.invoiceNumber}
                  </p>
                  <div className="flex flex-row items-center gap-2">
                    <p className="text-xs text-[#64748B]">
                      Purchased on {bill ? formatDateLabel(bill.date) : ""}
                    </p>
                    {bill && (
                      <div className="flex items-center justify-center px-2 py-0.5 bg-[#EEF2FF] rounded-xl">
                        <span className="text-xs text-[#4F46E5]">
                          {calculateDaysAgo(bill.date)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Invoice Status Card - Proper Width */}
              <div className="flex flex-col gap-1 items-center justify-center bg-[#EEF2FF] rounded-2xl px-6 py-4 w-[240px] min-h-[100px] shadow-sm">
                {getInvoiceStatusLabel()}
              </div>

              {/* Account Balance Card - Proper Width */}
              <div className="flex flex-col gap-1 items-center justify-center bg-[#EEF2FF] rounded-2xl px-6 py-4 w-[240px] min-h-[100px] shadow-sm">
                <span className="font-medium text-sm text-[#64748B]">Account Balance</span>
                <p className={`text-xl font-bold ${Number(accountBalance ?? 0) > 0 ? "text-[#DC2626]" : "text-[#94A3B8]"}`}>
                  {accountBalance !== null ? `₹ ${formatCurrency(accountBalance)}` : "₹ 0.00"}
                </p>
              </div>
            </div>

            {/* Search items bar */}
            <div className="relative w-full h-[48px] mb-4 flex-shrink-0">
              <div className="absolute inset-0 bg-[rgba(148,163,184,0.1)] rounded-xl"></div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search product code or name"
                className="absolute inset-0 w-full h-full bg-transparent px-12 text-[#0F172A] text-sm focus:outline-none"
              />
              <Search className="absolute left-5 top-3.5 w-[18px] h-[18px] text-[#64748B]" />
            </div>

            {/* Table layout matching Sale Return */}
            <div className="w-full flex flex-col gap-0 flex-shrink-0">
              <div className="hidden md:grid grid-cols-[110px_140px_130px_90px_150px_70px_70px_1fr] gap-4 px-4 items-end mb-2 min-w-[1000px]">
                <span className="text-[#94A3B8] text-sm font-medium">Product Code</span>
                <span className="text-[#94A3B8] text-sm font-medium">Product Name</span>
                <span className="text-[#94A3B8] text-sm font-medium">Barcode</span>
                <span className="text-[#94A3B8] text-sm font-medium">Original Qty</span>
                <span className="text-[#94A3B8] text-sm font-medium">Return Quantity</span>
                <span className="text-[#94A3B8] text-sm font-medium">P.Rate</span>
                <span className="text-[#94A3B8] text-sm font-medium">Rate</span>
                <span className="text-[#94A3B8] text-sm font-medium">Reason</span>
              </div>
              <div className="w-full h-[1px] bg-[#E9EDF7]"></div>
            </div>

            {/* Fixed height scrollable area for items */}
            <div className="overflow-y-auto mb-4 flex-grow min-h-[150px]" style={{ maxHeight: "300px" }}>
              <div className="flex flex-col">
                {filteredItemsList.map((item) => {
                  const isMaxQtyReached = item.returnQuantity >= (item.maxReturnQty ?? item.originalQty);
                  return (
                    <div
                      key={item.id}
                      className="grid grid-cols-[110px_140px_130px_90px_150px_70px_70px_1fr] gap-4 px-4 items-center py-3 border-b border-[#E9EDF7]/50 hover:bg-gray-50 min-w-[1000px]"
                    >
                      <span className="text-[#1E293B] font-semibold text-sm">{item.productCode}</span>
                      <span className="text-[#1E293B] font-bold text-sm">{item.productName}</span>
                      <span className="text-[#1E293B] text-sm">{item.barcode}</span>
                      <span className="text-[#1E293B] font-bold text-sm pl-4">{item.originalQty}</span>

                      <div className="flex flex-row items-center gap-2">
                        <button
                          onClick={() => handleQuantityChange(item.id, -1)}
                          className="w-8 h-8 bg-[#1E293B] rounded flex items-center justify-center hover:bg-black transition-colors"
                        >
                          <Minus className="text-white w-4 h-4" />
                        </button>
                        <div className="w-10 h-8 bg-[rgba(217,217,217,0.16)] rounded flex items-center justify-center">
                          <span className="text-[#0F172A] font-medium">{item.returnQuantity}</span>
                        </div>
                        <button
                          onClick={() => handleQuantityChange(item.id, 1)}
                          disabled={isMaxQtyReached}
                          className={`w-8 h-8 rounded flex items-center justify-center transition-colors ${
                            isMaxQtyReached
                              ? "bg-gray-300 cursor-not-allowed"
                              : "bg-[#1E293B] hover:bg-black"
                          }`}
                        >
                          <Plus className="text-white w-4 h-4" />
                        </button>
                      </div>

                      <span className="text-[#1E293B] font-bold text-sm">{item.sRate.toFixed(2)}</span>
                      <span className="text-[#1E293B] text-sm">{item.rate.toFixed(2)}</span>

                      <input
                        type="text"
                        value={item.reason}
                        onChange={(e) => handleReasonChange(item.id, e.target.value)}
                        placeholder="Reason (Optional)"
                        className="w-full h-8 bg-[rgba(217,217,217,0.16)] rounded-lg px-3 text-sm text-[#1E293B] focus:outline-none"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom section with accounting dropdowns and refund options */}
            <div className="flex-shrink-0 border-t border-[#E9EDF7] pt-4">
              {/* Accounts & Deposit To Row */}
              <div className="flex flex-row gap-6 items-center mb-4">
                {/* Accounts Dropdown */}
                <div className="flex items-center gap-3">
                  <span className="text-[#0F172A] font-semibold text-base whitespace-nowrap">Accounts</span>
                  <div className="relative" ref={accountDropdownRef}>
                    <div
                      className="bg-[rgba(217,217,217,0.16)] rounded-[12px] h-[42px] px-4 flex items-center justify-between gap-2 w-[220px] cursor-pointer"
                      onClick={() => {
                        setIsAccountDropdownOpen(!isAccountDropdownOpen);
                        if (!isAccountDropdownOpen) setAccountSearch("");
                      }}
                    >
                      <span className="text-[#1E293B] font-semibold text-sm truncate">
                        {accounts.find((a) => a.code === selectedAccountCode)
                          ? `${accounts.find((a) => a.code === selectedAccountCode)!.code} - ${accounts.find((a) => a.code === selectedAccountCode)!.name}`
                          : "Select account"}
                      </span>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="text-[#64748B] flex-shrink-0" style={{ transform: isAccountDropdownOpen ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s ease" }}>
                        <path d="M6 8.59L12 14.59L18 8.59" stroke="currentColor" strokeWidth="2" />
                      </svg>
                    </div>
                    {isAccountDropdownOpen && (
                      <div className="absolute bottom-full left-0 mb-2 w-[280px] bg-white rounded-[14px] shadow-xl border border-[rgba(148,163,184,0.3)] overflow-hidden z-30">
                        <div className="px-3 py-2 border-b border-[rgba(148,163,184,0.15)]">
                          <input type="text" autoFocus placeholder="Search accounts..." value={accountSearch} onChange={(e) => setAccountSearch(e.target.value)} onClick={(e) => e.stopPropagation()} className="w-full bg-[#F5F5F5] rounded-lg px-3 py-2 text-sm text-[#1E293B] placeholder:text-[#94A3B8] outline-none focus:ring-2 focus:ring-[rgba(79,70,229,0.3)]" />
                        </div>
                        <div className="max-h-[200px] overflow-y-auto">
                          {accounts.length === 0 ? (
                            <div className="px-4 py-3 text-[#94A3B8] text-sm">Loading accounts...</div>
                          ) : (() => {
                            const filtered = accounts.filter((a) => accountSearch.trim() === "" || a.code.toLowerCase().includes(accountSearch.toLowerCase()) || a.name.toLowerCase().includes(accountSearch.toLowerCase()));
                            return filtered.length === 0 ? (
                              <div className="px-4 py-3 text-[#94A3B8] text-sm">No accounts found</div>
                            ) : (
                              filtered.map((account) => (
                                <div key={account.id} className={`px-4 py-3 cursor-pointer transition-colors border-b border-[rgba(148,163,184,0.1)] last:border-b-0 ${selectedAccountCode === account.code ? "bg-[rgba(79,70,229,0.05)]" : "hover:bg-[rgba(217,217,217,0.16)]"}`} onClick={() => { handleAccountSelect(account.code); setIsAccountDropdownOpen(false); setAccountSearch(""); }}>
                                  <span className="text-[#1E293B] font-medium text-sm">{account.code} - {account.name}</span>
                                </div>
                              ))
                            );
                          })()}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Deposit To Dropdown */}
                <div className="flex items-center gap-3">
                  <span className="text-[#0F172A] font-semibold text-base whitespace-nowrap">Deposit to</span>
                  <div className="relative" ref={depositDropdownRef}>
                    <div
                      className="bg-[rgba(217,217,217,0.16)] rounded-[12px] h-[42px] px-4 flex items-center justify-between gap-2 w-[220px] cursor-pointer"
                      onClick={() => {
                        setIsDepositDropdownOpen(!isDepositDropdownOpen);
                        if (!isDepositDropdownOpen) setDepositSearch("");
                      }}
                    >
                      <span className="text-[#1E293B] font-semibold text-sm truncate">
                        {accounts.find((a) => a.code === depositAccountCode)
                          ? `${accounts.find((a) => a.code === depositAccountCode)!.code} - ${accounts.find((a) => a.code === depositAccountCode)!.name}`
                          : "Select account"}
                      </span>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="text-[#64748B] flex-shrink-0" style={{ transform: isDepositDropdownOpen ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s ease" }}>
                        <path d="M6 8.59L12 14.59L18 8.59" stroke="currentColor" strokeWidth="2" />
                      </svg>
                    </div>
                    {isDepositDropdownOpen && (
                      <div className="absolute bottom-full left-0 mb-2 w-[280px] bg-white rounded-[14px] shadow-xl border border-[rgba(148,163,184,0.3)] overflow-hidden z-30">
                        <div className="px-3 py-2 border-b border-[rgba(148,163,184,0.15)]">
                          <input type="text" autoFocus placeholder="Search accounts..." value={depositSearch} onChange={(e) => setDepositSearch(e.target.value)} onClick={(e) => e.stopPropagation()} className="w-full bg-[#F5F5F5] rounded-lg px-3 py-2 text-sm text-[#1E293B] placeholder:text-[#94A3B8] outline-none focus:ring-2 focus:ring-[rgba(79,70,229,0.3)]" />
                        </div>
                        <div className="max-h-[200px] overflow-y-auto">
                          {accounts.length === 0 ? (
                            <div className="px-4 py-3 text-[#94A3B8] text-sm">Loading accounts...</div>
                          ) : (() => {
                            const filtered = accounts.filter((a) => depositSearch.trim() === "" || a.code.toLowerCase().includes(depositSearch.toLowerCase()) || a.name.toLowerCase().includes(depositSearch.toLowerCase()));
                            return filtered.length === 0 ? (
                              <div className="px-4 py-3 text-[#94A3B8] text-sm">No accounts found</div>
                            ) : (
                              filtered.map((account) => (
                                <div key={account.id} className={`px-4 py-3 cursor-pointer transition-colors border-b border-[rgba(148,163,184,0.1)] last:border-b-0 ${depositAccountCode === account.code ? "bg-[rgba(79,70,229,0.05)]" : "hover:bg-[rgba(217,217,217,0.16)]"}`} onClick={() => { handleDepositAccountSelect(account.code); setIsDepositDropdownOpen(false); setDepositSearch(""); }}>
                                  <span className="text-[#1E293B] font-medium text-sm">{account.code} - {account.name}</span>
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

              <div className="flex flex-row items-center justify-between mb-4">
                <div className="flex flex-col gap-3">
                  <div className="flex items-center bg-[rgba(148,163,184,0.12)] rounded-[14px] p-1 w-fit">
                    <button
                      onClick={() => setReturnMode("refund")}
                      className={`px-5 py-2 rounded-[10px] text-sm font-semibold transition-all ${
                        returnMode === "refund"
                          ? "bg-[#4F46E5] text-white"
                          : "text-[#64748B]"
                      }`}
                    >
                      Refund
                    </button>
                    <button
                      onClick={() => setReturnMode("moveToAccount")}
                      className={`px-5 py-2 rounded-[10px] text-sm font-semibold transition-all ${
                        returnMode === "moveToAccount"
                          ? "bg-[#4F46E5] text-white"
                          : "text-[#64748B]"
                      }`}
                    >
                      Move to Account
                    </button>
                  </div>

                  {returnMode === "refund" && (
                    <div className="flex flex-col gap-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        {paymentMethodOptions.map((method) => (
                          <button
                            key={method}
                            onClick={() => setReturnPaymentMethod(method)}
                            className={`border rounded-xl px-4 py-2 text-sm font-semibold uppercase transition-all ${
                              returnPaymentMethod === method
                                ? "bg-[#4F46E5] border-[#4F46E5] text-white shadow-sm"
                                : "bg-[rgba(79,70,229,0.05)] border-[rgba(79,70,229,0.5)] text-[#4F46E5]"
                            }`}
                          >
                            {method}
                          </button>
                        ))}
                      </div>

                      <div className="flex flex-col gap-3 max-h-[250px] overflow-y-auto pr-2 custom-scrollbar">
                        {returnPaymentMethod !== "both" ? (
                          <div className="flex items-center gap-4">
                            <div className="flex flex-col gap-1">
                              <label className="text-xs font-semibold text-[#64748B]">Paid Amount</label>
                              <input
                                type="number"
                                value={returnPaidAmount}
                                onChange={(e) => setReturnPaidAmount(e.target.value)}
                                placeholder="0.00"
                                className="bg-[#F5F5F5] rounded-lg h-10 px-4 text-sm w-36 focus:outline-none focus:ring-1 focus:ring-[#4F46E5]"
                              />
                            </div>

                            {returnPaymentMethod === "upi" && (
                              <div className="flex flex-col gap-1">
                                <label className="text-xs font-semibold text-[#64748B]">Transaction ID</label>
                                <input
                                  type="text"
                                  value={returnUpiTransactionId}
                                  onChange={(e) => setReturnUpiTransactionId(e.target.value)}
                                  placeholder="Enter Transaction ID"
                                  className="bg-[#F5F5F5] rounded-lg h-10 px-4 text-sm w-64 focus:outline-none focus:ring-1 focus:ring-[#4F46E5]"
                                />
                              </div>
                            )}
                            {returnPaymentMethod === "card" && (
                              <div className="flex flex-col gap-1">
                                <label className="text-xs font-semibold text-[#64748B]">Card Ref #</label>
                                <input
                                  type="text"
                                  value={returnCardTransactionId}
                                  onChange={(e) => setReturnCardTransactionId(e.target.value)}
                                  placeholder="Enter Card Ref #"
                                  className="bg-[#F5F5F5] rounded-lg h-10 px-4 text-sm w-64 focus:outline-none focus:ring-1 focus:ring-[#4F46E5]"
                                />
                              </div>
                            )}
                            {returnPaymentMethod === "cheque" && (
                              <div className="flex items-center gap-3">
                                <div className="flex flex-col gap-1">
                                  <label className="text-xs font-semibold text-[#64748B]">Cheque #</label>
                                  <input
                                    type="text"
                                    value={returnChequeRefNo}
                                    onChange={(e) => setReturnChequeRefNo(e.target.value)}
                                    placeholder="Enter Cheque Ref #"
                                    className="bg-[#F5F5F5] rounded-lg h-10 px-4 text-sm w-48 focus:outline-none focus:ring-1 focus:ring-[#4F46E5]"
                                  />
                                </div>
                                <div className="flex flex-col gap-1">
                                  <label className="text-xs font-semibold text-[#64748B]">Cheque Date</label>
                                  <input
                                    type="date"
                                    value={returnChequeDate}
                                    onChange={(e) => setReturnChequeDate(e.target.value)}
                                    className="bg-[#F5F5F5] rounded-lg h-10 px-4 text-sm w-48 focus:outline-none focus:ring-1 focus:ring-[#4F46E5]"
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        ) : (
                          /* Both Mode Fields */
                          <div className="flex flex-col gap-4">
                            <div className="grid grid-cols-2 gap-x-6 gap-y-3">
                              {/* Cash */}
                              <div className="flex flex-col gap-1">
                                <label className="text-xs font-semibold text-[#64748B]">Cash Amount</label>
                                <input
                                  type="number"
                                  value={returnCashAmount}
                                  onChange={(e) => setReturnCashAmount(e.target.value)}
                                  placeholder="0.00"
                                  className="bg-[#F5F5F5] rounded-lg h-10 px-4 text-sm w-full focus:outline-none focus:ring-1 focus:ring-[#4F46E5]"
                                />
                              </div>

                              {/* UPI */}
                              <div className="flex flex-col gap-1">
                                <label className="text-xs font-semibold text-[#64748B]">UPI Amount</label>
                                <div className="flex gap-2">
                                  <input
                                    type="number"
                                    value={returnUpiAmount}
                                    onChange={(e) => setReturnUpiAmount(e.target.value)}
                                    placeholder="0.00"
                                    className={`bg-[#F5F5F5] rounded-lg h-10 px-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#4F46E5] ${
                                      parseFloat(returnUpiAmount) > 0 ? "w-32" : "w-full"
                                    }`}
                                  />
                                  {parseFloat(returnUpiAmount) > 0 && (
                                    <input
                                      type="text"
                                      value={returnUpiTransactionId}
                                      onChange={(e) => setReturnUpiTransactionId(e.target.value)}
                                      placeholder="Transaction ID"
                                      className="bg-[#F5F5F5] rounded-lg h-10 px-4 text-sm flex-1 focus:outline-none focus:ring-1 focus:ring-[#4F46E5]"
                                    />
                                  )}
                                </div>
                              </div>

                              {/* Card */}
                              <div className="flex flex-col gap-1">
                                <label className="text-xs font-semibold text-[#64748B]">Card Amount</label>
                                <div className="flex gap-2">
                                  <input
                                    type="number"
                                    value={returnCardAmount}
                                    onChange={(e) => setReturnCardAmount(e.target.value)}
                                    placeholder="0.00"
                                    className={`bg-[#F5F5F5] rounded-lg h-10 px-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#4F46E5] ${
                                      parseFloat(returnCardAmount) > 0 ? "w-32" : "w-full"
                                    }`}
                                  />
                                  {parseFloat(returnCardAmount) > 0 && (
                                    <input
                                      type="text"
                                      value={returnCardTransactionId}
                                      onChange={(e) => setReturnCardTransactionId(e.target.value)}
                                      placeholder="Card Ref #"
                                      className="bg-[#F5F5F5] rounded-lg h-10 px-4 text-sm flex-1 focus:outline-none focus:ring-1 focus:ring-[#4F46E5]"
                                    />
                                  )}
                                </div>
                              </div>

                              {/* Cheque */}
                              <div className="flex flex-col gap-1">
                                <label className="text-xs font-semibold text-[#64748B]">Cheque Amount</label>
                                <div className="flex flex-col gap-2">
                                  <div className="flex gap-2">
                                    <input
                                      type="number"
                                      value={returnChequeAmount}
                                      onChange={(e) => setReturnChequeAmount(e.target.value)}
                                      placeholder="0.00"
                                      className="bg-[#F5F5F5] rounded-lg h-10 px-4 text-sm w-full focus:outline-none focus:ring-1 focus:ring-[#4F46E5]"
                                    />
                                  </div>
                                  {parseFloat(returnChequeAmount) > 0 && (
                                    <div className="flex gap-2">
                                      <input
                                        type="text"
                                        value={returnChequeRefNo}
                                        onChange={(e) => setReturnChequeRefNo(e.target.value)}
                                        placeholder="Cheque #"
                                        className="bg-[#F5F5F5] rounded-lg h-10 px-4 text-sm flex-1 focus:outline-none focus:ring-1 focus:ring-[#4F46E5]"
                                      />
                                      <input
                                        type="date"
                                        value={returnChequeDate}
                                        onChange={(e) => setReturnChequeDate(e.target.value)}
                                        className="bg-[#F5F5F5] rounded-lg h-10 px-3 text-xs w-40 focus:outline-none focus:ring-1 focus:ring-[#4F46E5]"
                                      />
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {returnMode === "moveToAccount" && (
                    <div className="text-sm text-[#64748B] bg-[#EEF2FF] px-4 py-3 rounded-xl border border-[rgba(79,70,229,0.2)]">
                      The return amount of <span className="font-bold text-[#4F46E5]">₹{formatCurrency(totalRefundAmount)}</span> will be credited to vendor&apos;s account balance.
                    </div>
                  )}
                </div>

                <div className="flex flex-col items-end gap-1">
                  <span className="font-medium text-base text-[#64748B]">Total Refund Amount</span>
                  <span className="text-[#1E293B] font-bold text-[32px] leading-tight">
                    ₹ {formatCurrency(totalRefundAmount)}
                  </span>
                </div>
              </div>

              {error && (
                <div className="text-right text-sm text-red-600 mb-4">{error}</div>
              )}

              <div className="flex justify-end gap-4 mt-2 mb-2">
                <button
                  onClick={handleClose}
                  className="px-8 py-2.5 bg-gray-100 text-[#1E293B] rounded-[27px] font-semibold hover:bg-gray-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveAndPrint}
                  disabled={isSaving}
                  className="px-8 py-2.5 bg-[#4F46E5] text-white rounded-[27px] font-semibold hover:bg-[#4338CA] transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed shadow-md"
                >
                  {isSaving ? "Saving..." : "Save and Print"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}