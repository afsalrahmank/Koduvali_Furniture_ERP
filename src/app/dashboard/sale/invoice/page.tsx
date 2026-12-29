"use client";

import React, { useMemo, useState, useEffect, useCallback, useRef, Suspense } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import DashboardLayout from "@/app/dashboard/components/DashboardLayout";
import DashboardHeader from "@/app/dashboard/components/DashboardHeader";
import {
  ReportSearchActions,
  CustomDateModal,
  ExportModal,
  type ExportParams,
} from "@/app/dashboard/reports/components";
import {
  generateCSV,
  generateXLS,
  generatePDF,
  type ExportData,
} from "@/app/dashboard/reports/utils/exportUtils";
import {
  InvoiceSummaryCards,
  InvoiceTable,
  SaleInvoiceFilters,
  DeleteConfirmationModal,
  GRID_TEMPLATE,
  type SaleInvoiceFilters as SaleInvoiceFiltersType,
} from "./components";

import { fillMessage, getInvoiceMessage, openWhatsApp } from "@/lib/whatsapp";
import type { InvoiceRecord, InvoiceSummaryCard } from "./types/invoiceTypes";
import {
  fetchSalesInvoices,
  deleteSaleInvoice,
  fetchSaleInvoiceById,
  type InvoiceSummary,
} from "./services/salesInvoiceApi";
import type { SaleInvoiceApiResponse } from "../new/services/saleInvoiceApi";
import { getCustomers } from "../../customers/services/customerApi";
import { useAuthContext } from "@/context/AuthContext";
import { useSettingsContext } from "@/app/dashboard/settings/context/SettingsContext";
import { printSaleInvoice } from "../new/utils/printInvoice";
import { authenticatedFetch } from "@/lib/auth";
import { SimplePagination } from "./components/SimplePagination";
import Loader from "@/components/Loader";
import { numberToWords } from "@/app/dashboard/settings/invoice-options/templates/utils/numberToWords";
import { fetchSalesReturnById, type SalesReturnItem } from "../return/services/salesReturnApi";

const periodFilters = [
  { label: "Today", value: "today" },
  { label: "Yesterday", value: "yesterday" },
  { label: "This week", value: "this_week" },
  { label: "This month", value: "this_month" },
  { label: "This year", value: "this_year" },
  { label: "Custom", value: "custom" },
];


// Extended interfaces for API response with additional fields
interface PrescriptionRow {
  sph: string;
  cyl: string;
  axis: string;
  va: string;
  pdr: string;
}

const paymentStatusMap: Record<string, "Paid" | "Partial" | "Unpaid"> = {
  paid: "Paid",
  partial: "Partial",
  unpaid: "Unpaid",
};

interface EyePrescription {
  far: PrescriptionRow;
  near: PrescriptionRow;
}

interface EyeTestApiData {
  doctorName?: string | null;
  rightSphere?: string | number | null;
  rightCylinder?: string | number | null;
  rightAxis?: string | number | null;
  rightVision?: string | null;
  rightAddSphere?: string | number | null;
  rightAddCylinder?: string | number | null;
  rightAddAxis?: string | number | null;
  rightAddVision?: string | null;
  rightAddPd?: string | number | null;
  leftSphere?: string | number | null;
  leftCylinder?: string | number | null;
  leftAxis?: string | number | null;
  leftVision?: string | null;
  leftAddSphere?: string | number | null;
  leftAddCylinder?: string | number | null;
  leftAddAxis?: string | number | null;
  leftAddVision?: string | null;
  leftAddPd?: string | number | null;
  pdRight?: string | number | null;
  pdLeft?: string | number | null;
  pdNear?: string | number | null;
}

const stringifyEyeTestValue = (value: string | number | null | undefined) =>
  value === null || value === undefined ? "" : String(value);

const mapEyeTestToOpticalPrescription = (
  eyeTest?: EyeTestApiData | null
): { left: EyePrescription; right: EyePrescription } | undefined => {
  if (!eyeTest) return undefined;

  return {
    right: {
      far: {
        sph: stringifyEyeTestValue(eyeTest.rightSphere),
        cyl: stringifyEyeTestValue(eyeTest.rightCylinder),
        axis: stringifyEyeTestValue(eyeTest.rightAxis),
        va: stringifyEyeTestValue(eyeTest.rightVision),
        pdr: stringifyEyeTestValue(eyeTest.pdRight),
      },
      near: {
        sph: stringifyEyeTestValue(eyeTest.rightAddSphere),
        cyl: stringifyEyeTestValue(eyeTest.rightAddCylinder),
        axis: stringifyEyeTestValue(eyeTest.rightAddAxis),
        va: stringifyEyeTestValue(eyeTest.rightAddVision),
        pdr: stringifyEyeTestValue(eyeTest.rightAddPd),
      },
    },
    left: {
      far: {
        sph: stringifyEyeTestValue(eyeTest.leftSphere),
        cyl: stringifyEyeTestValue(eyeTest.leftCylinder),
        axis: stringifyEyeTestValue(eyeTest.leftAxis),
        va: stringifyEyeTestValue(eyeTest.leftVision),
        pdr: stringifyEyeTestValue(eyeTest.pdLeft),
      },
      near: {
        sph: stringifyEyeTestValue(eyeTest.leftAddSphere),
        cyl: stringifyEyeTestValue(eyeTest.leftAddCylinder),
        axis: stringifyEyeTestValue(eyeTest.leftAddAxis),
        va: stringifyEyeTestValue(eyeTest.leftAddVision),
        pdr: stringifyEyeTestValue(eyeTest.leftAddPd),
      },
    },
  };
};

interface ExtendedSaleInvoiceApiResponse extends SaleInvoiceApiResponse {
  types?: string[];
  paymentMethods?: string[];
  salesmanId?: string;
  salesmanCode?: string;
  salesmanName?: string;
  salesman?: {
    id?: string;
    employeeCode?: string;
    name?: string;
  };
  saleNote?: string;
  vehicleNumber?: string;
  beforeTaxSubTotal?: string | number;
  beforeTaxDiscount1Amount?: string | number;
  beforeTaxDiscount2Amount?: string | number;
  beforeTaxAdjustment?: string | number;
  beforeTaxAddition?: string | number;
  gstPercent?: string | number;
  cgstAmount?: string | number;
  sgstAmount?: string | number;
  igstAmount?: string | number;
  afterTaxDiscount1Amount?: string | number;
  afterTaxDiscount2Amount?: string | number;
  afterTaxAdjustment?: string | number;
  afterTaxAddition?: string | number;
  freightAmount?: string | number;
  isTaxInclusive?: boolean;
  customer?: {
    address?: string;
    city?: string;
    state?: string;
    country?: string;
    pinCode?: string;
    shippingAddress?: string;
    shippingCity?: string;
    shippingState?: string;
    shippingCountry?: string;
    shippingPinCode?: string;
    phoneNumber?: string;
    gstin?: string;
    [key: string]: unknown;
  };
  customerGstin?: string;
  opticalPrescription?: {
    left?: EyePrescription;
    right?: EyePrescription;
  };
  hasEyeTest?: boolean;
  eyeTest?: EyeTestApiData | null;
  paymentStatus?: string;
}

interface ExtendedSaleInvoiceItem {
  id?: string;
  productId?: string;
  product?: {
    productCode?: string;
    productName?: string;
    category?: string;
  };
  itemName?: string;
  barcode?: string;
  hsnCode?: string;
  unit?: string;
  quantity?: string | number;
  freeQuantity?: string | number;
  rate?: string | number;
  saleRate?: string | number;
  mrp?: string | number;
  billCost?: string | number;
  purchaseCost?: string | number;
  billedCost?: string | number;
  discountAmount?: string | number;
  discountPercent?: string | number;
  adjustment?: string | number;
  rateAfterDiscountAdjustment?: string | number;
  taxPercent?: string | number;
  taxAmount?: string | number;
  estimatePercent?: string | number;
  estimateAmount?: string | number;
  purchaseAmount?: string | number;
  billedAmount?: string | number;
  saleAmount?: string | number;
  salePrice?: string | number;
  batch?: string;
  manufactureDate?: string;
  expiryDate?: string;
  category?: string;
  sequenceNumber?: string | number;
}

function InvoiceListPageContent() {
  const { isInitialized } = useAuthContext();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const {
    invoiceSettings,
    printSettings,
  } = useSettingsContext();

  // Restore state from URL only when explicitly returning from invoice detail
  const savedState = useMemo(() => {
    if (typeof window === "undefined") return null;

    const shouldRestoreFromUrl = searchParams.get("keepState") === "1";
    if (!shouldRestoreFromUrl) {
      return null;
    }

    const urlState = {
      searchQuery: searchParams.get("q") ?? "",
      filters: {
        status: searchParams.get("status") || undefined,
        paymentStatus: searchParams.get("paymentStatus") || undefined,
        customerId: searchParams.get("customerId") || undefined,
        paymentMethod: searchParams.get("paymentMethod") || undefined,
        startDate: searchParams.get("startDate") || "",
        endDate: searchParams.get("endDate") || "",
      } as SaleInvoiceFiltersType,
      selectedPeriod: searchParams.get("period") ?? "custom",
      startDate: searchParams.get("startDate") ?? "",
      endDate: searchParams.get("endDate") ?? "",
      currentPage: Math.max(1, Number(searchParams.get("page")) || 1),
      itemsPerPage: Math.max(1, Number(searchParams.get("limit")) || 10),
    };

    const hasUrlState = searchParams.toString().length > 0;
    if (hasUrlState) {
      return urlState;
    }

    return null;
  }, [searchParams]);

  const [searchQuery, setSearchQuery] = useState(savedState?.searchQuery ?? "");
  const [showFilters, setShowFilters] = useState(false);

  // Initialize filters with default period dates
  const getInitialFilters = () => {
    return {
      startDate: "",
      endDate: "",
    };
  };

  const initialFilters = getInitialFilters();
  const [filters, setFilters] =
    useState<SaleInvoiceFiltersType>(savedState?.filters ?? initialFilters);
  // Staging filters that only update on "Apply"
  const [tempFilters, setTempFilters] = useState<SaleInvoiceFiltersType>(
    savedState?.filters ?? initialFilters
  );
  // Period filter states
  const [selectedPeriod, setSelectedPeriod] = useState(savedState?.selectedPeriod ?? "custom");
  const [startDate, setStartDate] = useState(savedState?.startDate ?? "");
  const [endDate, setEndDate] = useState(savedState?.endDate ?? "");
  const [showCustomDateModal, setShowCustomDateModal] = useState(false);
  const [currentPage, setCurrentPage] = useState(savedState?.currentPage ?? 1);
  const [itemsPerPage, setItemsPerPage] = useState(savedState?.itemsPerPage ?? 10);
  const [invoices, setInvoices] = useState<ExtendedSaleInvoiceApiResponse[]>([]);
  const [pagination, setPagination] = useState<{
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage?: boolean;
    hasPreviousPage?: boolean;
  }>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPreviousPage: false,
  });
  const [summary, setSummary] = useState<InvoiceSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);
  const [invoiceToDelete, setInvoiceToDelete] = useState<{
    id: string;
    invoiceNumber: string;
  } | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [printLoading, setPrintLoading] = useState(false);
  const didMountRef = useRef(false);
  const [customers, setCustomers] = useState<
    Array<{ id: string; customerName: string; customerCode: string }>
  >([]);

  // Sync current list state to URL params
  useEffect(() => {
    const params = new URLSearchParams();

    if (searchQuery.trim()) params.set("q", searchQuery.trim());
    if (filters.status) params.set("status", filters.status);
    if (filters.paymentStatus) params.set("paymentStatus", filters.paymentStatus);
    if (filters.customerId) params.set("customerId", filters.customerId);
    if (filters.paymentMethod) params.set("paymentMethod", filters.paymentMethod);
    if (filters.startDate) params.set("startDate", filters.startDate);
    if (filters.endDate) params.set("endDate", filters.endDate);
    if (selectedPeriod && selectedPeriod !== "custom") params.set("period", selectedPeriod);
    if (currentPage > 1) params.set("page", String(currentPage));
    if (itemsPerPage !== 10) params.set("limit", String(itemsPerPage));

    const nextQuery = params.toString();
    const currentQuery = searchParams.toString();

    if (nextQuery !== currentQuery) {
      router.replace(nextQuery ? `${pathname}?${nextQuery}` : pathname, { scroll: false });
    }
  }, [
    searchQuery,
    filters,
    selectedPeriod,
    startDate,
    endDate,
    currentPage,
    itemsPerPage,
    searchParams,
    router,
    pathname,
  ]);

  // User profile data for print
  const [userProfile, setUserProfile] = useState<{
    fullName?: string;
    email?: string;
    phone?: string;
    store?: {
      storeName?: string;
      storeCode?: string;
      storeLocation?: string;
      country?: string;
    };
  } | null>(null);

  // Calculate dates from period filter
  const calculateDatesFromPeriod = useCallback(
    (period: string): { startDate: string; endDate: string } => {
      if (period === "custom") {
        return { startDate: startDate || filters.startDate || "", endDate: endDate || filters.endDate || "" };
      }

      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      let start = new Date(today);
      let end = new Date(today);

      switch (period) {
        case "today":
          start = new Date(today);
          end = new Date();
          break;
        case "yesterday":
          start.setDate(today.getDate() - 1);
          end.setDate(today.getDate() - 1);
          break;
        case "this_week":
          const day = today.getDay();
          const diff = today.getDate() - day + (day === 0 ? -6 : 1);
          start = new Date(today.getFullYear(), today.getMonth(), diff);
          end = new Date();
          break;
        case "this_month":
          start = new Date(today.getFullYear(), today.getMonth(), 1);
          end = new Date();
          break;
        case "this_year":
          start = new Date(today.getFullYear(), 0, 1);
          end = new Date();
          break;
        default:
          start = new Date(today.getFullYear(), today.getMonth(), 1);
          end = new Date();
      }

      const formatDate = (date: Date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
      };

      return {
        startDate: formatDate(start),
        endDate: formatDate(end),
      };
    },
    [startDate, endDate, filters.startDate, filters.endDate]
  );

  // Fetch invoices with filters and pagination
  const loadInvoices = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Get dates from period filter
      const periodDates = calculateDatesFromPeriod(selectedPeriod);
      const finalStartDate = periodDates.startDate;
      const finalEndDate = periodDates.endDate;

      // Format dates as ISO date strings (YYYY-MM-DD) if they exist
      const startDateFormatted = finalStartDate && finalStartDate !== ""
        ? new Date(finalStartDate).toISOString().split("T")[0]
        : undefined;
      const endDateFormatted = finalEndDate && finalEndDate !== ""
        ? new Date(finalEndDate).toISOString().split("T")[0]
        : undefined;

      const response = await fetchSalesInvoices({
        search: searchQuery || undefined,
        status: filters.status,
        paymentStatus: filters.paymentStatus,
        customerId: filters.customerId,
        paymentMethod: filters.paymentMethod,
        startDate: startDateFormatted,
        endDate: endDateFormatted,
        page: currentPage,
        limit: itemsPerPage,
      });
      // Safely handle cases where the API might not return
      // pagination metadata as expected
      const safeData = Array.isArray(response.data) ? response.data : [];
      const safePagination = response.pagination ?? {
        page: currentPage,
        limit: itemsPerPage,
        total: safeData.length,
        totalPages: 1,
      };

      setInvoices(safeData);
      setPagination(safePagination);
      // Set summary from API response if available
      if (response.summary) {
        setSummary(response.summary);
      }
    } catch (err) {
      console.error("Error fetching sales invoices:", err);
      setError(err instanceof Error ? err.message : "Failed to load invoices");
    } finally {
      setIsLoading(false);
    }
  }, [
    searchQuery,
    filters.status,
    filters.paymentStatus,
    filters.customerId,
    filters.paymentMethod,
    currentPage,
    itemsPerPage,
    selectedPeriod,
    calculateDatesFromPeriod,
  ]);

  // Fetch invoices when filters, search, or page changes
  useEffect(() => {
    if (!isInitialized) return;
    loadInvoices();
  }, [loadInvoices, isInitialized]);

  // Reset to page 1 when filters, search, period, or itemsPerPage changes
  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    setCurrentPage(1);
  }, [filters, searchQuery, selectedPeriod, itemsPerPage]);

  // Update filters with period dates when period changes
  // This keeps filters in sync for display purposes, but loadInvoices uses period dates directly
  useEffect(() => {
    if (selectedPeriod !== "custom") {
      const periodDates = calculateDatesFromPeriod(selectedPeriod);
      // Update filters to keep them in sync for the filter UI
      setFilters((prev) => ({
        ...prev,
        startDate: periodDates.startDate,
        endDate: periodDates.endDate,
      }));
      setTempFilters((prev) => ({
        ...prev,
        startDate: periodDates.startDate,
        endDate: periodDates.endDate,
      }));
    }
  }, [selectedPeriod, calculateDatesFromPeriod]);

  // Fetch customers list for filter dropdown
  useEffect(() => {
    if (!isInitialized) return;

    const loadCustomers = async () => {
      try {
        const response = await getCustomers();
        setCustomers(
          response.data.map((c) => ({
            id: c.id,
            customerName: c.customerName,
            customerCode: c.customerCode,
          }))
        );
      } catch (err) {
        console.error("Error fetching customers:", err);
        // Don't show error to user, just log it - filter will work without customer dropdown
      }
    };
    loadCustomers();
  }, [isInitialized]);

  // Fetch user profile on page load
  useEffect(() => {
    const API_BASE_URL =
      process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") || "";

    const fetchUserProfile = async () => {
      try {
        const response = await authenticatedFetch(
          `${API_BASE_URL}/auth/profile`,
          {
            method: "GET",
            headers: {
              accept: "application/json",
            },
          }
        );

        if (!response.ok) {
          console.error(
            "Failed to fetch user profile:",
            response.status,
            response.statusText
          );
          return;
        }

        const profileData = await response.json();
        setUserProfile({
          fullName: profileData.fullName,
          email: profileData.email,
          phone: profileData.phone,
          store: profileData.store
            ? {
              storeName: profileData.store.storeName,
              storeCode: profileData.store.storeCode,
              storeLocation: profileData.store.storeLocation,
              country: profileData.store.country,
            }
            : undefined,
        });
      } catch (error) {
        console.error("Error fetching user profile:", error);
      }
    };

    if (isInitialized) {
      fetchUserProfile();
    }
  }, [isInitialized]);

  const handleWhatsApp = (id: string) => {
    const invoice = invoices.find((i) => i.id === id);
    if (!invoice) return;
    const money = (v: unknown) => `₹${(Number(v) || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    const total = Number(invoice.totalAmount) || 0;
    const balance = Number(invoice.balanceAmount) || 0;
    const sent = openWhatsApp(
      invoice.customerPhone,
      fillMessage(getInvoiceMessage(), {
        customer: invoice.customerName || "Customer",
        store: printSettings?.printCompanyName || "Koduvali Furniture",
        invoice: invoice.invoiceNumber,
        date: new Date(invoice.invoiceDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
        items: (invoice.items || []).map((i) => `- ${i.itemName} x ${Number(i.quantity)}`).join("\n"),
        total: money(total),
        paid: money(total - balance),
        balance: money(balance),
      })
    );
    if (!sent) window.alert("This customer has no valid phone number for WhatsApp.");
  };

  // Transform API data to table records
  const records: InvoiceRecord[] = useMemo(() => {
    return invoices.map((invoice) => {
      const invoiceDate = new Date(invoice.invoiceDate);
      const invoiceTime = invoice.invoiceTime
        ? new Date(invoice.invoiceTime)
        : invoiceDate;

      // Map paymentStatus from API format to UI format
      // Check if paymentStatus exists in the response (it might be in the [key: string]: unknown part)
      const apiPaymentStatus =
        (invoice as SaleInvoiceApiResponse & { paymentStatus?: string })
          .paymentStatus || invoice.status;
      // If paymentStatus is not found, derive it from amounts
      let paymentStatus: "Paid" | "Partial" | "Unpaid" = "Unpaid";
      if (apiPaymentStatus && typeof apiPaymentStatus === "string") {
        paymentStatus =
          paymentStatusMap[apiPaymentStatus.toLowerCase()] || "Unpaid";
      } else {
        // Derive from amounts if paymentStatus is not available
        const balance = parseFloat(String(invoice.balanceAmount || 0));
        const total = parseFloat(String(invoice.totalAmount || 0));
        if (balance === 0) {
          paymentStatus = "Paid";
        } else if (balance < total) {
          paymentStatus = "Partial";
        } else {
          paymentStatus = "Unpaid";
        }
      }

      return {
        id: invoice.id,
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
        invoiceNumber: invoice.invoiceNumber,
        customerName: invoice.customerName || "Unknown Customer",
        customerPhone: invoice.customerPhone || "-",
        paymentStatus,
        total: `₹ ${parseFloat(String(invoice.totalAmount)).toLocaleString(
          "en-IN",
          { minimumFractionDigits: 2, maximumFractionDigits: 2 }
        )}`,
        balanceDue: `₹ ${parseFloat(
          String(invoice.balanceAmount)
        ).toLocaleString("en-IN", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`,
        status: invoice.status,
      };
    });
  }, [invoices]);

  // Use summary from API, fallback to calculating from invoices if not available
  const summaryCards: InvoiceSummaryCard[] = useMemo(() => {
    // Use API summary if available
    if (summary) {
      return [
        {
          label: "Total amount",
          value: `₹ ${summary.totalAmount.toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`,
          icon: "/totalPurchaseAmount.svg",
          accent: "#EEF2FF",
          background: "#FFFFFF",
        },
        {
          label: "Paid",
          value: `₹ ${summary.totalPaidAmount.toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`,
          icon: "/paidAmountIcon.svg",
          accent: "rgba(16, 185, 129, 0.1)",
          background: "rgba(16, 185, 129, 0.08)",
        },
        {
          label: "Unpaid",
          value: `₹ ${summary.totalBalanceAmount.toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`,
          icon: "/amountRefunded.svg",
          accent: "rgba(239, 68, 68, 0.06)",
          background: "rgba(239, 68, 68, 0.06)",
        },
      ];
    }

    // Fallback: Calculate from invoices if summary not available
    const totalAmount = invoices.reduce(
      (sum, inv) => sum + parseFloat(String(inv.totalAmount || 0)),
      0
    );
    const totalPaid = invoices.reduce(
      (sum, inv) => sum + parseFloat(String(inv.paidAmount || 0)),
      0
    );
    const totalUnpaid = invoices.reduce(
      (sum, inv) => sum + parseFloat(String(inv.balanceAmount || 0)),
      0
    );

    return [
      {
        label: "Total amount",
        value: `₹ ${totalAmount.toLocaleString("en-IN", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`,
        icon: "/totalPurchaseAmount.svg",
        accent: "#EEF2FF",
        background: "#FFFFFF",
      },
      {
        label: "Paid",
        value: `₹ ${totalPaid.toLocaleString("en-IN", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`,
        icon: "/paidAmountIcon.svg",
        accent: "rgba(16, 185, 129, 0.1)",
        background: "rgba(16, 185, 129, 0.08)",
      },
      {
        label: "Unpaid",
        value: `₹ ${totalUnpaid.toLocaleString("en-IN", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`,
        icon: "/amountRefunded.svg",
        accent: "rgba(239, 68, 68, 0.06)",
        background: "rgba(239, 68, 68, 0.06)",
      },
    ];
  }, [summary, invoices]);

  const handleClearFilters = () => {
    setTempFilters({});
    setFilters({});
    setSearchQuery("");
    setSelectedPeriod("custom");
    setStartDate("");
    setEndDate("");
    setCurrentPage(1);
  };

  const handleFilterChange = (
    key: keyof SaleInvoiceFiltersType,
    value: string
  ) => {
    setTempFilters((prev) => ({
      ...prev,
      [key]: value || undefined,
    }));
  };

  const handleApplyFilters = () => {
    setCurrentPage(1);
    setFilters({ ...tempFilters });
  };

  const handlePeriodChange = (period: string) => {
    if (period === "custom") {
      setShowCustomDateModal(true);
    } else {
      setSelectedPeriod(period);
      setCurrentPage(1);
    }
  };

  const handleCustomDateApply = (
    customStartDate: string,
    customEndDate: string
  ) => {
    setStartDate(customStartDate);
    setEndDate(customEndDate);
    setSelectedPeriod("custom");
    setFilters((prev) => ({
      ...prev,
      startDate: customStartDate,
      endDate: customEndDate,
    }));
    setTempFilters((prev) => ({
      ...prev,
      startDate: customStartDate,
      endDate: customEndDate,
    }));
    setCurrentPage(1);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleRowsPerPageChange = (rows: number) => {
    setItemsPerPage(rows);
    setCurrentPage(1); // Reset to first page when changing rows per page
  };

  const handleExportClick = () => {
    setShowExportModal(true);
  };

  const handleExportClose = () => {
    setShowExportModal(false);
  };

  const handleExport = async (params: ExportParams) => {
    try {
      setExportLoading(true);
      setError(null);

      // Determine date range for export
      const exportStartDate = params.startDate || filters.startDate;
      const exportEndDate = params.endDate || filters.endDate;

      // If no dates from params or filters, use current period dates
      const periodDates = calculateDatesFromPeriod(selectedPeriod);
      const finalStartDate = exportStartDate || periodDates.startDate;
      const finalEndDate = exportEndDate || periodDates.endDate;

      // Format dates as ISO date strings (YYYY-MM-DD)
      const startDateFormatted = finalStartDate
        ? new Date(finalStartDate).toISOString().split("T")[0]
        : undefined;
      const endDateFormatted = finalEndDate
        ? new Date(finalEndDate).toISOString().split("T")[0]
        : undefined;

      // Fetch all invoices matching filters (use large limit to get all data)
      const exportResponse = await fetchSalesInvoices({
        search: searchQuery || undefined,
        status: filters.status,
        paymentStatus: filters.paymentStatus,
        customerId: filters.customerId,
        paymentMethod: filters.paymentMethod,
        startDate: startDateFormatted,
        endDate: endDateFormatted,
        page: 1,
        limit: pagination.total || 1000,
      });

      // Get store info from localStorage
      const storeInfo = JSON.parse(localStorage.getItem("store") || "{}");
      const storeName = storeInfo.storeName || "Koduvali Furniture";

      // Format date helper
      const formatDate = (dateStr: string | undefined) => {
        if (!dateStr) return "N/A";
        const [year, month, day] = dateStr.split("-");
        return `${day}/${month}/${year}`;
      };

      // Use summary from export response or fallback to current summary
      const exportSummary = exportResponse.summary || summary;

      // Build export data
      const exportData: ExportData = {
        storeName,
        dateRange: `${formatDate(finalStartDate)} to ${formatDate(
          finalEndDate
        )}`,
        summary: exportSummary
          ? [
            {
              label: "Total Sales",
              value: `₹ ${exportSummary.totalAmount.toLocaleString("en-IN", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}`,
            },
            {
              label: "Paid Amount",
              value: `₹ ${exportSummary.totalPaidAmount.toLocaleString(
                "en-IN",
                {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                }
              )}`,
            },
            {
              label: "Unpaid Amount",
              value: `₹ ${exportSummary.totalBalanceAmount.toLocaleString(
                "en-IN",
                {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                }
              )}`,
            },
          ]
          : [],
        columns: [
          { key: "date", label: "Date & Time" },
          { key: "invoiceNumber", label: "Invoice number" },
          { key: "customer", label: "Customer Details" },
          { key: "paymentStatus", label: "Payment status" },
          { key: "total", label: "Total" },
          { key: "balanceDue", label: "Balance due" },
          { key: "status", label: "Status" },
        ],
        rows: exportResponse.data.map((invoice) => {
          const invoiceDate = new Date(
            invoice.invoiceDate || invoice.createdAt
          );
          const dateStr = invoiceDate.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
          });
          const timeStr = invoiceDate.toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          });

          // Determine payment status similarly to the main table
          const apiStatus = invoice.paymentStatus || invoice.status;
          let paymentStatus: "Paid" | "Partial" | "Unpaid" = "Unpaid";
          if (apiStatus && typeof apiStatus === "string") {
            const mapped = paymentStatusMap[apiStatus.toLowerCase()];
            if (mapped) paymentStatus = mapped;
          } else {
            const balance = parseFloat(String(invoice.balanceAmount || 0));
            const total = parseFloat(String(invoice.totalAmount || 0));
            if (balance === 0) paymentStatus = "Paid";
            else if (balance < total) paymentStatus = "Partial";
          }

          const statusStr = typeof invoice.status === "string" ? invoice.status : "";

          return {
            date: `${dateStr} ${timeStr}`,
            invoiceNumber: invoice.invoiceNumber,
            customer: `${invoice.customerName || "Unknown"} (${invoice.customerPhone || "-"
              })`,
            paymentStatus,
            total: `₹ ${parseFloat(String(invoice.totalAmount)).toLocaleString(
              "en-IN",
              { minimumFractionDigits: 2, maximumFractionDigits: 2 }
            )}`,
            balanceDue: `₹ ${parseFloat(
              String(invoice.balanceAmount)
            ).toLocaleString("en-IN", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}`,
            status: statusStr
              ? statusStr.charAt(0).toUpperCase() +
              statusStr.slice(1).toLowerCase()
              : "Confirmed",
          };
        }),
      };

      const filename = `Sale_Invoice_Report_${finalStartDate}_to_${finalEndDate}`;

      if (params.fileType === "pdf") {
        generatePDF(exportData, filename, "Sale Invoice Report");
      } else if (params.fileType === "xls") {
        generateXLS(exportData, filename);
      } else {
        generateCSV(exportData, filename);
      }

      setShowExportModal(false);
    } catch (err) {
      console.error("Error exporting invoices:", err);
      setError(
        err instanceof Error ? err.message : "Failed to export invoices"
      );
    } finally {
      setExportLoading(false);
    }
  };

  const handleDeleteClick = (invoiceId: string, invoiceNumber: string) => {
    setInvoiceToDelete({ id: invoiceId, invoiceNumber });
  };

  const handleDeleteCancel = () => {
    setInvoiceToDelete(null);
  };

  const handleDeleteConfirm = async () => {
    if (!invoiceToDelete) return;

    try {
      setDeleteLoading(true);
      setError(null);
      setSuccessMessage(null);

      await deleteSaleInvoice(invoiceToDelete.id);

      // Show success message
      setSuccessMessage("Invoice deleted successfully");

      // Refresh the invoice list
      await loadInvoices();

      // Close modal
      setInvoiceToDelete(null);

      // Auto-dismiss success message after 3 seconds
      setTimeout(() => {
        setSuccessMessage(null);
      }, 3000);
    } catch (err) {
      console.error("Error deleting invoice:", err);
      setError(err instanceof Error ? err.message : "Failed to delete invoice");
      // Don't close modal on error so user can retry
    } finally {
      setDeleteLoading(false);
    }
  };

  const handlePrint = async (invoiceId: string) => {
    try {
      setPrintLoading(true);
      // Fetch full invoice data
      const invoice = (await fetchSaleInvoiceById(
        invoiceId
      )) as ExtendedSaleInvoiceApiResponse;

      const parseSafely = (data: unknown) => {
        if (typeof data === "string") {
          try {
            return JSON.parse(data);
          } catch {
            return data;
          }
        }
        return data;
      };

      const invoiceAny = invoice as ExtendedSaleInvoiceApiResponse & Record<string, unknown>;
      const invoiceItems = (invoice.items || []) as ExtendedSaleInvoiceItem[];

      const opticalItem = invoiceItems.find((item) => {
        const itemAny = item as ExtendedSaleInvoiceItem & Record<string, unknown>;
        const productAny = (itemAny.product || {}) as Record<string, unknown>;
        const serviceAttributes = (itemAny.serviceAttributes || {}) as Record<string, unknown>;
        const serviceAttributesSnake = (itemAny.service_attributes || {}) as Record<string, unknown>;
        const productServiceAttributes = (productAny.serviceAttributes || {}) as Record<string, unknown>;
        const productServiceAttributesSnake = (productAny.service_attributes || {}) as Record<string, unknown>;

        const rawPrescription =
          productServiceAttributes.requiresPrescription ||
          serviceAttributes.requiresPrescription ||
          productServiceAttributesSnake.requires_prescription ||
          serviceAttributesSnake.requires_prescription;

        const hasPrescription = Boolean(parseSafely(rawPrescription));
        const lowerName = String(item.itemName || productAny.productName || "").toLowerCase();

        return hasPrescription || lowerName === "optical" || lowerName === "optical service";
      });

      const opticalItemAny = (opticalItem || {}) as ExtendedSaleInvoiceItem & Record<string, unknown>;
      const opticalItemProductAny = (opticalItemAny.product || {}) as Record<string, unknown>;
      const opticalItemServiceAttributes = (opticalItemAny.serviceAttributes || {}) as Record<string, unknown>;
      const opticalItemServiceAttributesSnake = (opticalItemAny.service_attributes || {}) as Record<string, unknown>;
      const opticalItemProductServiceAttributes = (opticalItemProductAny.serviceAttributes || {}) as Record<string, unknown>;
      const opticalItemProductServiceAttributesSnake = (opticalItemProductAny.service_attributes || {}) as Record<string, unknown>;

      const opticalDataFromItem = parseSafely(
        opticalItemProductServiceAttributes.requiresPrescription ||
          opticalItemServiceAttributes.requiresPrescription ||
          opticalItemProductServiceAttributesSnake.requires_prescription ||
          opticalItemServiceAttributesSnake.requires_prescription
      );

      const invoiceServiceAttributes = (invoiceAny.serviceAttributes || {}) as Record<string, unknown>;
      const invoiceServiceAttributesSnake = (invoiceAny.service_attributes || {}) as Record<string, unknown>;

      const resolvedOpticalPrescription =
        mapEyeTestToOpticalPrescription(invoice.eyeTest) ||
        (parseSafely(
          invoice.opticalPrescription ||
            opticalDataFromItem ||
            invoiceServiceAttributes.requiresPrescription ||
            invoiceServiceAttributesSnake.requires_prescription
        ) as { left?: EyePrescription; right?: EyePrescription } | undefined);

      const resolvedDoctorName = String(
        invoice.eyeTest?.doctorName ||
          opticalItemProductAny.doctorsName ||
          opticalItemAny.doctorsName ||
          opticalItemProductAny.doctors_name ||
          opticalItemAny.doctors_name ||
          ""
      );

      // Determine template based on optical service usage
      const usedOpticalService = Boolean(
        invoice.hasEyeTest ||
          (resolvedOpticalPrescription &&
            resolvedOpticalPrescription.left &&
            resolvedOpticalPrescription.right)
      );
      const configuredTemplate = (invoiceSettings?.invoiceTemplate || "template1") as Parameters<typeof printSaleInvoice>[0];
      const template = ["template2", "template5", "template6"].includes(configuredTemplate)
        ? configuredTemplate
        : (usedOpticalService ? "template2" : configuredTemplate);

      // Filter out empty items
      const activeItems = (invoice.items || []).filter(
        (item: ExtendedSaleInvoiceItem) =>
          item.itemName && item.itemName.trim() !== "" && Number(item.quantity) > 0
      );

      // Map items for printing - ensure itemName is always a string
      const printItems = activeItems
        .filter((item: ExtendedSaleInvoiceItem) => item.itemName && item.itemName.trim() !== "")
        .map((item: ExtendedSaleInvoiceItem) => {
          const quantity = parseFloat(String(item.quantity || 0));
          const rate = parseFloat(String(item.rate || 0)); // Base rate
          const taxPercent = item.taxPercent ? parseFloat(String(item.taxPercent)) : 0;

          // Calculate item amount based on tax mode
          let itemAmount = rate * quantity;
          if (!invoice.isTaxInclusive && taxPercent > 0) {
            // In tax exclusive mode, add item-level tax to the amount
            const itemTax = (rate * quantity * taxPercent) / 100;
            itemAmount += itemTax;
          }

          return {
            itemName: item.itemName || "", // Ensure it's always a string
            quantity: quantity,
            rate: rate,
            amount: itemAmount, // Item amount with item-level tax (if exclusive), no bill-level adjustments
            hsnCode: item.hsnCode,
            taxPercent: taxPercent,
            mrp: item.mrp ? parseFloat(String(item.mrp)) : undefined,
            discountAmount: item.discountAmount
              ? parseFloat(String(item.discountAmount))
              : undefined,
            discountPct: item.discountPercent
              ? parseFloat(String(item.discountPercent))
              : undefined,
            adjustment: item.adjustment
              ? parseFloat(String(item.adjustment))
              : undefined,
          };
        });

      // Get the first selected payment method for display
      const paymentMethods = invoice.paymentMethods || ["cash"];
      const paymentMethodDisplay =
        paymentMethods.length > 0
          ? String(paymentMethods[0]).toUpperCase()
          : "Cash";

      // Use GST amounts from API response
      const cgstAmount = Number(invoice.cgstAmount) || 0;
      const sgstAmount = Number(invoice.sgstAmount) || 0;
      const igstAmount = Number(invoice.igstAmount) || 0;

      // Use stored gstType if available, otherwise infer from amounts
      let inferredGstType: "inState" | "outState" = igstAmount > 0 ? "outState" : "inState";
      if (invoice.gstType) {
        inferredGstType = invoice.gstType === "IGST" ? "outState" : "inState";
      }

      // Helper function to convert base64 logo to data URL if needed
      const getLogoDataUrl = (logoBase64?: string): string | undefined => {
        if (!logoBase64) return undefined;
        if (logoBase64.startsWith("data:")) return logoBase64;
        return `data:image/png;base64,${logoBase64}`;
      };

      // Map column visibility from invoice settings
      const getVisibleColumns = (): string[] => {
        // If optical service is used, use specific columns
        if (usedOpticalService) {
          return [
            "itemName",
            "hsn",
            "taxPct",
            "mrp",
            "discountAmount",
            "qty",
            "totalAmount",
          ];
        }

        // Priority 1: Use invoicePrintTableColumns if available
        if (invoiceSettings?.invoicePrintTableColumns) {
          const printColumns = Object.keys(
            invoiceSettings.invoicePrintTableColumns
          ).filter(
            (key) =>
              (invoiceSettings.invoicePrintTableColumns as Record<
                string,
                boolean
              >)[key]
          );

          if (printColumns.length > 0) {
            return printColumns;
          }
        }

        // Priority 2: Try to get columns from salesInvoiceItemColumnVisibility
        if (
          invoiceSettings?.salesInvoiceItemColumnVisibility?.columnVisibility
        ) {
          const columnVisibility =
            invoiceSettings.salesInvoiceItemColumnVisibility.columnVisibility;
          const columnKeyMapping: { [key: string]: string } = {
            hsnCode: "hsn",
            discountPercent: "discountPct",
            estimateAmount: "estAmount",
            taxAmount: "taxPct",
            rateAfterDiscountAdjustment: "sRate",
          };

          const visibleColumns: string[] = [];
          Object.entries(columnVisibility).forEach(([apiKey, isVisible]) => {
            if (isVisible) {
              const uiKey = columnKeyMapping[apiKey] || apiKey;
              if (
                [
                  "itemName",
                  "qty",
                  "rate",
                  "totalAmount",
                  "hsn",
                  "mrp",
                  "discountAmount",
                  "discountPct",
                  "adjustment",
                  "taxPct",
                ].includes(uiKey)
              ) {
                visibleColumns.push(uiKey);
              }
            }
          });

          if (visibleColumns.length > 0) {
            return visibleColumns;
          }
        }

        // Fallback to default columns
        return ["itemName", "qty", "rate", "totalAmount"];
      };

      // Map invoice data into invoice print props
      const endingNoteForPrint = (() => {
        const settingsEndingNote = (invoiceSettings?.invoiceEndingNote || "").trim();
        if (template !== "template4") {
          return settingsEndingNote;
        }

        const customerNoteText = (invoice.saleNote || "").trim();
        if (!settingsEndingNote || !customerNoteText) {
          return settingsEndingNote;
        }

        return `${settingsEndingNote}\n${customerNoteText}`;
      })();

      const invoiceProps = {
        // Optional fields - only include if they have values
        ...(invoiceSettings?.invoicePrimaryColor && {
          primaryColor: invoiceSettings.invoicePrimaryColor,
        }),
        ...((template === "template5" || template === "template6") && {
          paperSize: "A5",
          orientation: "landscape" as const,
        }),
        ...((template !== "template5" && template !== "template6") && printSettings?.printPaperSize && {
          paperSize: printSettings.printPaperSize,
        }),
        ...((template !== "template5" && template !== "template6") && printSettings?.printOrientation && {
          orientation: printSettings.printOrientation as "portrait" | "landscape",
        }),
        ...(printSettings?.printInvoiceTextSize && {
          invoiceTextSize: printSettings.printInvoiceTextSize,
        }),
        ...(printSettings?.printCompanyNameTextSize && {
          companyNameTextSize: printSettings.printCompanyNameTextSize,
        }),
        visibleColumns: getVisibleColumns(),
        ...(endingNoteForPrint && {
          endingNote: endingNoteForPrint,
        }),
        ...(invoiceSettings?.invoicePaperType && {
          paperType: invoiceSettings.invoicePaperType,
        }),
        ...(invoiceSettings?.invoiceExtraSpaceTop !== undefined && {
          extraSpaceTop: invoiceSettings.invoiceExtraSpaceTop,
        }),
        ...(invoiceSettings?.invoicePrintTableColumns && {
          printTableColumns: invoiceSettings.invoicePrintTableColumns,
        }),
        ...(printSettings?.bankDetails && {
          bankDetails: printSettings.bankDetails,
        }),
        // Company information from invoice settings - only include if show flag is true
        ...(invoiceSettings?.saleInvoiceShowCompanyName &&
          (printSettings?.printCompanyName || userProfile?.store?.storeName) && {
          companyName:
            printSettings?.printCompanyName ||
            userProfile?.store?.storeName,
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
        invoiceNumber: invoice.invoiceNumber,
        invoiceDate: invoice.invoiceDate,
        customerName: invoice.customerName,
        customerPhone: invoice.customerPhone,
        customerGstin: (invoice.customer?.gstin || invoice.customerGstin || "") as string,
        salesmanName:
          invoice.salesmanName ||
          invoice.salesman?.name ||
          "Staff",
        items: printItems,
        // Use calculated subTotal from items, not API beforeTaxSubTotal
        subTotal: printItems.reduce(
          (sum, item) => sum + (item.amount || 0),
          0
        ),
        adjustment: 0, // Not used in templates
        // Use totalAmount from API, but recalculate if there are discounts/adjustments in tax-inclusive mode
        total: (() => {
          const apiTotal = Number(invoice.totalAmount) || 0;
          // Check if we need to recalculate
          const hasBeforeTaxAdjustments =
            Number(invoice.beforeTaxDiscount1Amount || 0) > 0 ||
            Number(invoice.beforeTaxDiscount2Amount || 0) > 0 ||
            Number(invoice.beforeTaxAdjustment || 0) !== 0 ||
            Number(invoice.beforeTaxAddition || 0) > 0;
          const hasAfterTaxAdjustments =
            Number(invoice.afterTaxDiscount1Amount || 0) > 0 ||
            Number(invoice.afterTaxDiscount2Amount || 0) > 0 ||
            Number(invoice.afterTaxAdjustment || 0) !== 0 ||
            Number(invoice.afterTaxAddition || 0) > 0 ||
            Number(invoice.freightAmount || 0) > 0;
          const isTaxInclusive = invoice.isTaxInclusive === true;

          // If tax-inclusive with adjustments, recalculate total
          if (isTaxInclusive && (hasBeforeTaxAdjustments || hasAfterTaxAdjustments)) {
            const baseSubTotal = Number(invoice.beforeTaxSubTotal) || printItems.reduce(
              (sum, item) => sum + (item.amount || 0),
              0
            );
            const gstPercent = Number(invoice.gstPercent) || 0;

            // Calculate base without tax
            let baseTotalWithoutTax = baseSubTotal;
            if (gstPercent > 0) {
              baseTotalWithoutTax = baseSubTotal; // Already tax-inclusive amount
            }

            // Apply before-tax adjustments
            const afterBeforeTaxAdjustments = baseTotalWithoutTax -
              Number(invoice.beforeTaxDiscount1Amount || 0) -
              Number(invoice.beforeTaxDiscount2Amount || 0) -
              Number(invoice.beforeTaxAdjustment || 0) +
              Number(invoice.beforeTaxAddition || 0);

            // Apply after-tax adjustments
            const finalTotal = afterBeforeTaxAdjustments -
              Number(invoice.afterTaxDiscount1Amount || 0) -
              Number(invoice.afterTaxDiscount2Amount || 0) -
              Number(invoice.afterTaxAdjustment || 0) +
              Number(invoice.afterTaxAddition || 0) +
              Number(invoice.freightAmount || 0);

            return finalTotal;
          }

          return apiTotal;
        })(),
        totalInWords: numberToWords((() => {
          const apiTotal = Number(invoice.totalAmount) || 0;
          const hasBeforeTaxAdjustments =
            Number(invoice.beforeTaxDiscount1Amount || 0) > 0 ||
            Number(invoice.beforeTaxDiscount2Amount || 0) > 0 ||
            Number(invoice.beforeTaxAdjustment || 0) !== 0 ||
            Number(invoice.beforeTaxAddition || 0) > 0;
          const hasAfterTaxAdjustments =
            Number(invoice.afterTaxDiscount1Amount || 0) > 0 ||
            Number(invoice.afterTaxDiscount2Amount || 0) > 0 ||
            Number(invoice.afterTaxAdjustment || 0) !== 0 ||
            Number(invoice.afterTaxAddition || 0) > 0 ||
            Number(invoice.freightAmount || 0) > 0;
          const isTaxInclusive = invoice.isTaxInclusive === true;

          if (isTaxInclusive && (hasBeforeTaxAdjustments || hasAfterTaxAdjustments)) {
            const baseSubTotal = Number(invoice.beforeTaxSubTotal) || printItems.reduce(
              (sum, item) => sum + (item.amount || 0),
              0
            );
            const afterBeforeTaxAdjustments = baseSubTotal -
              Number(invoice.beforeTaxDiscount1Amount || 0) -
              Number(invoice.beforeTaxDiscount2Amount || 0) -
              Number(invoice.beforeTaxAdjustment || 0) +
              Number(invoice.beforeTaxAddition || 0);
            const finalTotal = afterBeforeTaxAdjustments -
              Number(invoice.afterTaxDiscount1Amount || 0) -
              Number(invoice.afterTaxDiscount2Amount || 0) -
              Number(invoice.afterTaxAdjustment || 0) +
              Number(invoice.afterTaxAddition || 0) +
              Number(invoice.freightAmount || 0);
            return finalTotal;
          }
          return apiTotal;
        })()),
        paymentMade: Number(invoice.paidAmount) || 0,
        balanceDue: Number(invoice.balanceAmount) || 0,
        paymentMode: paymentMethodDisplay,
        remarks: invoice.saleNote || "NA",
        vehicleNumber: invoice.vehicleNumber,
        // Tax-related fields - use API values
        cgstAmount: cgstAmount,
        sgstAmount: sgstAmount,
        igstAmount: igstAmount,
        gstPercent: Number(invoice.gstPercent) || 0,
        gstType: inferredGstType,
        isTaxInclusive: invoice.isTaxInclusive ?? false,
        customerAddress: invoice.customer
          ? [
            invoice.customer.address,
            invoice.customer.city,
            invoice.customer.state,
            invoice.customer.country,
            invoice.customer.pinCode
          ].filter(Boolean).join(', ')
          : '',
        shippingAddress: invoice.customer?.shippingAddress || invoice.customer?.address,
        shippingCity: invoice.customer?.shippingCity || invoice.customer?.city,
        shippingState: invoice.customer?.shippingState || invoice.customer?.state,
        shippingCountry: invoice.customer?.shippingCountry || invoice.customer?.country,
        shippingPinCode: invoice.customer?.shippingPinCode || invoice.customer?.pinCode,
        customerShippingAddress: (invoice.customer?.shippingAddress || invoice.customer?.address)
          ? [
            invoice.customer?.shippingAddress || invoice.customer?.address,
            invoice.customer?.shippingCity || invoice.customer?.city,
            invoice.customer?.shippingState || invoice.customer?.state,
            invoice.customer?.shippingCountry || invoice.customer?.country,
            invoice.customer?.shippingPinCode || invoice.customer?.pinCode
          ].filter(Boolean).join(', ')
          : '',
        // Before tax discount and adjustment fields - use API values
        beforeTaxDiscount1:
          Number(invoice.beforeTaxDiscount1Amount) || 0,
        beforeTaxDiscount2:
          Number(invoice.beforeTaxDiscount2Amount) || 0,
        beforeTaxAdjustment: Number(invoice.beforeTaxAdjustment) || 0,
        beforeTaxAddition: Number(invoice.beforeTaxAddition) || 0,
        // After tax discount and adjustment fields - use API values
        afterTaxDiscount1: Number(invoice.afterTaxDiscount1Amount) || 0,
        afterTaxDiscount2: Number(invoice.afterTaxDiscount2Amount) || 0,
        afterTaxAdjustment: Number(invoice.afterTaxAdjustment) || 0,
        afterTaxAddition: Number(invoice.afterTaxAddition) || 0,
        freightAmount: Number(invoice.freightAmount) || 0,
        opticalPrescription:
          usedOpticalService &&
            resolvedOpticalPrescription &&
            resolvedOpticalPrescription.left &&
            resolvedOpticalPrescription.right
            ? {
              ophthalmologist: resolvedDoctorName || "",
              left: resolvedOpticalPrescription.left,
              right: resolvedOpticalPrescription.right,
            }
            : undefined,
      };

      // Fetch return data if returnNumber exists
      let returnDataProps = {};
      if (invoice.returnNumber) {
        try {
          const salesReturn = await fetchSalesReturnById(invoice.returnNumber);
          returnDataProps = {
            returnNumber: salesReturn.returnNumber,
            originalInvoiceNumber: salesReturn.salesInvoiceNumber || salesReturn.invoiceNumber,
            returnAmountApplied: salesReturn.totalAmount ? Number(salesReturn.totalAmount) : 0,
            returnPaidAmount: salesReturn.paidAmount ? Number(salesReturn.paidAmount) : 0,
            returnPaymentMode: salesReturn.paymentBreakdown?.[0]?.method || salesReturn.paymentMethods?.[0] || "",
            returnTransactionId: salesReturn.paymentBreakdown?.[0]?.transactionId || salesReturn.paymentBreakdown?.[0]?.checkNumber || "",
            returnItems: salesReturn.items.map((item: SalesReturnItem) => ({
              itemName: item.itemName || "",
              quantity: parseFloat(String(item.quantity || 0)),
              rate: parseFloat(String(item.rate || 0)),
              amount: parseFloat(String(item.totalAmount || 0)),
              hsnCode: item.hsnCode || undefined,
              unit: item.unit,
              sRate: item.rateAfterDiscountAdjustment ? parseFloat(String(item.rateAfterDiscountAdjustment)) : undefined,
              mrp: item.mrp ? parseFloat(String(item.mrp)) : undefined,
              discountPct: item.discountPercent ? parseFloat(String(item.discountPercent)) : undefined,
              discountAmount: item.discountAmount ? parseFloat(String(item.discountAmount)) : undefined,
              taxPercent: item.taxPercent ? parseFloat(String(item.taxPercent)) : undefined,
            })),
          };
        } catch (err) {
          console.error("Error fetching return data in list handlePrint:", err);
        }
      }

      const finalInvoiceProps = {
        ...invoiceProps,
        ...returnDataProps,
      };

      // Open print window
      printSaleInvoice(template, finalInvoiceProps);
      // Hide loader after a short delay to ensure print dialog is ready
      setTimeout(() => {
        setPrintLoading(false);
      }, 500);
    } catch (error) {
      console.error("Error printing invoice:", error);
      setError(
        error instanceof Error
          ? error.message
          : "Failed to print invoice. Please try again."
      );
      setPrintLoading(false);
    }
  };

  // Sync tempFilters when filters change externally (e.g., clear all)
  useEffect(() => {
    setTempFilters({ ...filters });
  }, [filters]);

  const hasActiveFilters = Boolean(
    filters.status ||
    filters.paymentStatus ||
    filters.customerId ||
    filters.startDate ||
    filters.endDate
  );

  return (
    <DashboardLayout>
      <DashboardHeader />
      <div className="flex flex-col gap-6 pb-10">
        {/* Title and Period Filters */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-col items-start gap-3 lg:flex-row lg:items-center lg:justify-between">
            <h2 className="text-[26px] font-bold text-[#0F172A]">
              Sale Invoice
            </h2>
            <div className="flex max-w-full items-center gap-4 overflow-x-auto no-scrollbar">
              <div className="flex items-center gap-2">
                {periodFilters.map((period) => (
                  <button
                    key={period.value}
                    onClick={() => handlePeriodChange(period.value)}
                    className={`px-3 py-1 text-xs font-medium rounded-full transition-colors whitespace-nowrap ${selectedPeriod === period.value
                      ? "bg-[#EEF2FF] text-[#4F46E5] border border-[#E0E7FF]"
                      : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-50"
                      }`}
                  >
                    {period.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Summary Cards */}
        <InvoiceSummaryCards cards={summaryCards} />

        {/* Success Message */}
        {successMessage && (
          <div className="mx-auto w-full max-w-[1180px] rounded-lg bg-green-50 border border-green-200 px-4 py-3">
            <p className="text-sm font-medium text-green-800">
              {successMessage}
            </p>
          </div>
        )}

        {/* Invoice Table Card */}
        <div className="mx-auto mt-[24px] mb-[48px] relative flex w-full max-w-[1180px] flex-col gap-[26px] rounded-2xl bg-white px-12 pb-8 pt-10 shadow-[0_10px_30px_rgba(15,23,42,0.05)]">
          {/* Simple Pagination - Top Right */}
          <SimplePagination
            currentPage={pagination.page}
            totalPages={pagination.totalPages}
            rowsPerPage={itemsPerPage}
            onPageChange={handlePageChange}
            onRowsPerPageChange={handleRowsPerPageChange}
            hasNextPage={pagination.hasNextPage}
            hasPreviousPage={pagination.hasPreviousPage}
          />

          <ReportSearchActions
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            placeholder="Search by invoice number, customer name or phone"
            onFilterClick={() => setShowFilters((prev) => !prev)}
            onExportClick={handleExportClick}
            isFilterActive={hasActiveFilters || showFilters}
            showActionButton={true}
            actionButtonHref="/dashboard/sale/new"
            actionButtonLabel="Add New Invoice"
          />

          {/* Filters */}
          <div
            className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] ${showFilters
              ? "grid-rows-[1fr] opacity-100"
              : "grid-rows-[0fr] opacity-0"
              }`}
          >
            <div
              className={`flex flex-col gap-5 pb-2 min-h-0 ${showFilters ? "" : "overflow-hidden"
                }`}
            >
              <div
                className={`h-px w-full border-b border-[#E9EDF7] transition-opacity duration-500 ${showFilters ? "opacity-100" : "opacity-0"
                  }`}
              />
              <SaleInvoiceFilters
                filters={tempFilters}
                onFilterChange={handleFilterChange}
                onApply={handleApplyFilters}
                onClear={handleClearFilters}
                customers={customers}
              />
            </div>
          </div>

          {/* Loading State */}
          {isLoading && (
            <div className="flex flex-col gap-6 overflow-x-auto">
              {/* Header */}
              <div
                className={`grid w-full items-center gap-6 text-[14px] font-medium text-[#94A3B8] tracking-[-0.02em] leading-[16px] ${GRID_TEMPLATE}`}
              >
                <div className="flex items-center justify-start text-left">
                  <div className="h-4 w-24 rounded shimmer-effect" />
                </div>
                <div className="flex items-center justify-start text-left">
                  <div className="h-4 w-24 rounded shimmer-effect" />
                </div>
                <div className="flex items-center justify-start text-left">
                  <div className="h-4 w-24 rounded shimmer-effect" />
                </div>
                <div className="flex items-center justify-center text-center">
                  <div className="h-4 w-24 rounded shimmer-effect" />
                </div>
                <div className="flex items-center justify-center text-center">
                  <div className="h-4 w-24 rounded shimmer-effect" />
                </div>
                <div className="flex items-center justify-center text-center">
                  <div className="h-4 w-24 rounded shimmer-effect" />
                </div>
                <div className="flex items-center justify-end text-right">
                  <div className="h-4 w-24 rounded shimmer-effect" />
                </div>
              </div>

              {/* Divider */}
              <div className="h-px w-full border-b border-[#E9EDF7]" />

              {/* Skeleton Rows */}
              <div className="flex flex-col gap-6">
                {Array.from({ length: itemsPerPage }).map((_, i) => (
                  <div key={i} className="border-b border-[#F3F4F6] pb-4">
                    <div
                      className={`grid w-full items-center gap-6 ${GRID_TEMPLATE}`}
                    >
                      {/* Date & Time */}
                      <div className="flex flex-col gap-[2px]">
                        <div className="h-4 w-20 rounded shimmer-effect" />
                        <div className="h-3 w-16 rounded shimmer-effect" />
                      </div>
                      {/* Invoice number */}
                      <div className="flex flex-col gap-[2px]">
                        <div className="h-4 w-24 rounded shimmer-effect" />
                        <div className="h-5 w-16 rounded-full shimmer-effect" />
                      </div>
                      {/* Customer Details */}
                      <div className="flex flex-col gap-[2px]">
                        <div className="h-4 w-32 rounded shimmer-effect" />
                        <div className="h-3 w-24 rounded shimmer-effect" />
                      </div>
                      {/* Payment status */}
                      <div className="flex items-center justify-center">
                        <div className="h-6 w-20 rounded-full shimmer-effect" />
                      </div>
                      {/* Total */}
                      <div className="flex items-center justify-center">
                        <div className="h-4 w-24 rounded shimmer-effect" />
                      </div>
                      {/* Balance due */}
                      <div className="flex items-center justify-center">
                        <div className="h-4 w-24 rounded shimmer-effect" />
                      </div>
                      {/* Action */}
                      <div className="flex items-center justify-end gap-4">
                        <div className="h-4 w-4 rounded shimmer-effect" />
                        <div className="h-4 w-4 rounded shimmer-effect" />
                        <div className="h-4 w-4 rounded shimmer-effect" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Error State */}
          {error && !isLoading && (
            <div className="rounded-[16px] border border-dashed border-red-200 bg-red-50 py-10 text-center text-sm text-red-600">
              {error}
            </div>
          )}

          {/* Table */}
          {!isLoading && !error && (
            <>
              <InvoiceTable
                records={records}
                emptyMessage={
                  searchQuery || hasActiveFilters
                    ? "No sales invoices found matching your criteria."
                    : "No sales invoices found."
                }
                userRole="staff" // change to Padmin to see delete
                onDelete={handleDeleteClick}
                onPrint={handlePrint}
                onWhatsApp={handleWhatsApp}
              />
            </>
          )}
        </div>
        <CustomDateModal
          isOpen={showCustomDateModal}
          onClose={() => setShowCustomDateModal(false)}
          initialStartDate={startDate || filters.startDate}
          initialEndDate={endDate || filters.endDate}
          onApply={handleCustomDateApply}
        />
        <ExportModal
          isOpen={showExportModal}
          onClose={handleExportClose}
          onExport={handleExport}
          loading={exportLoading}
          showDateFilters={true}
        />
        <DeleteConfirmationModal
          isOpen={invoiceToDelete !== null}
          onClose={handleDeleteCancel}
          onConfirm={handleDeleteConfirm}
          invoiceNumber={invoiceToDelete?.invoiceNumber || ""}
          loading={deleteLoading}
        />
        {printLoading && <Loader message="Preparing invoice for printing..." />}
      </div>
    </DashboardLayout>
  );
}

export default function InvoiceListPage() {
  return (
    <Suspense
      fallback={
        <DashboardLayout>
          <DashboardHeader />
          <div className="flex h-screen items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#4F46E5] border-t-transparent shadow-lg" />
          </div>
        </DashboardLayout>
      }
    >
      <InvoiceListPageContent />
    </Suspense>
  );
}
