"use client";

import React, { useMemo, useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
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
  SaleOrdersTable,
  SimplePagination,
  SaleOrderFilters,
  type SaleOrderFilters as SaleOrderFiltersType,
} from "./components";
import type { SaleOrderRecord } from "./types/saleOrderTypes";
import {
  fetchSalesOrders,
  convertOrderToInvoice,
} from "./services/salesOrderApi";
import type { SalesOrderApiResponse } from "../return/services/saleOrderApi";
import { getCustomers } from "../../customers/services/customerApi";
import { useAuthContext } from "@/context/AuthContext";

const periodFilters = [
  { label: "Today", value: "today" },
  { label: "Yesterday", value: "yesterday" },
  { label: "This week", value: "this_week" },
  { label: "This month", value: "this_month" },
  { label: "This year", value: "this_year" },
  { label: "Custom", value: "custom" },
];

export default function SaleOrdersPage() {
  const { isInitialized } = useAuthContext();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  // Initialize filters with default period dates
  const getInitialFilters = () => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const start = new Date(today);
    const end = new Date();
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
  };

  const initialFilters = getInitialFilters();
  const [filters, setFilters] =
    useState<SaleOrderFiltersType>(initialFilters);
  // Staging filters that only update on "Apply"
  const [tempFilters, setTempFilters] = useState<SaleOrderFiltersType>({
    ...initialFilters,
  });
  // Period filter states
  const [selectedPeriod, setSelectedPeriod] = useState("today");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [showCustomDateModal, setShowCustomDateModal] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [orders, setOrders] = useState<SalesOrderApiResponse[]>([]);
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
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);
  const [customers, setCustomers] = useState<
    Array<{ id: string; customerName: string; customerCode: string }>
  >([]);
  const [convertingOrderId, setConvertingOrderId] = useState<string | null>(
    null
  );
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    type: "success" | "error";
  }>({
    open: false,
    message: "",
    type: "success",
  });

  // Calculate dates from period filter
  const calculateDatesFromPeriod = useCallback(
    (period: string): { startDate: string; endDate: string } => {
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
        case "custom":
          // Use custom dates from state, otherwise use current month
          if (startDate && endDate) {
            return { startDate, endDate };
          }
          start = new Date(today.getFullYear(), today.getMonth(), 1);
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
    [startDate, endDate]
  );

  // Fetch orders with filters and pagination
  const loadOrders = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Get dates from period filter - always use period dates when period is not custom
      // For custom period, use custom dates from state or filter dates
      const periodDates = calculateDatesFromPeriod(selectedPeriod);
      const finalStartDate =
        selectedPeriod === "custom"
          ? startDate || filters.startDate || periodDates.startDate
          : periodDates.startDate;
      const finalEndDate =
        selectedPeriod === "custom"
          ? endDate || filters.endDate || periodDates.endDate
          : periodDates.endDate;

      // Format dates as ISO date strings (YYYY-MM-DD)
      const startDateFormatted = finalStartDate
        ? new Date(finalStartDate).toISOString().split("T")[0]
        : undefined;
      const endDateFormatted = finalEndDate
        ? new Date(finalEndDate).toISOString().split("T")[0]
        : undefined;

      // Note: API uses customerID (capital ID), not customerId
      const response = await fetchSalesOrders({
        search: searchQuery || undefined,
        status: filters.status,
        customerID: filters.customerId, // Map customerId to customerID for API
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
        hasNextPage: false,
        hasPreviousPage: false,
      };

      setOrders(safeData);
      setPagination({
        ...safePagination,
        hasNextPage: safePagination.hasNextPage ?? (safePagination.page < safePagination.totalPages),
        hasPreviousPage: safePagination.hasPreviousPage ?? (safePagination.page > 1),
      });
    } catch (err) {
      console.error("Error fetching sales orders:", err);
      setError(err instanceof Error ? err.message : "Failed to load orders");
    } finally {
      setIsLoading(false);
    }
  }, [
    searchQuery,
    filters.status,
    filters.customerId,
    currentPage,
    itemsPerPage,
    selectedPeriod,
    startDate,
    endDate,
    filters.startDate,
    filters.endDate,
    calculateDatesFromPeriod,
  ]);

  // Fetch orders when filters, search, or page changes
  useEffect(() => {
    if (!isInitialized) return;
    loadOrders();
  }, [loadOrders, isInitialized]);

  // Reset to page 1 when filters, search, period, or itemsPerPage changes
  useEffect(() => {
    setCurrentPage(1);
  }, [filters, searchQuery, selectedPeriod, itemsPerPage]);

  // Update filters with period dates when period changes
  // This keeps filters in sync for display purposes, but loadOrders uses period dates directly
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

  // Transform API data to table records
  const records: SaleOrderRecord[] = useMemo(() => {
    return orders.map((order) => {
      // Use orderDate or createdAt for date
      const orderDate = order.orderDate
        ? new Date(order.orderDate)
        : new Date(order.createdAt || "");
      // Use orderTime or createdAt for time
      const orderTime = order.orderTime
        ? new Date(order.orderTime)
        : new Date(order.createdAt || "");

      return {
        id: order.id,
        date: orderDate.toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
        time: orderTime.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        }),
        orderNumber: order.orderNumber || "N/A",
        customerName:
          order.customerName ||
          (order.customer as { customerName?: string })?.customerName ||
          "Unknown Customer",
        customerPhone:
          order.customerPhone ||
          (order.customer as { phoneNumber?: string })?.phoneNumber ||
          "-",
        totalAmount: `₹ ${parseFloat(String(order.totalAmount)).toLocaleString(
          "en-IN",
          { minimumFractionDigits: 2, maximumFractionDigits: 2 }
        )}`,
        status: order.status,
      };
    });
  }, [orders]);

  const handleClearFilters = () => {
    setTempFilters({});
    setFilters({});
  };

  const handleFilterChange = (
    key: keyof SaleOrderFiltersType,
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

      // Fetch all orders matching filters (use large limit to get all data)
      const exportResponse = await fetchSalesOrders({
        search: searchQuery || undefined,
        status: filters.status,
        customerID: filters.customerId, // Map customerId to customerID for API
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

      // Build export data
      const exportData: ExportData = {
        storeName,
        dateRange: `${formatDate(finalStartDate)} to ${formatDate(
          finalEndDate
        )}`,
        summary: [],
        columns: [
          { key: "date", label: "Date & Time" },
          { key: "orderNumber", label: "Order Number" },
          { key: "customer", label: "Customer Details" },
          { key: "totalAmount", label: "Total Amount" },
          { key: "status", label: "Status" },
        ],
        rows: exportResponse.data.map((order) => {
          const orderDate = order.orderDate
            ? new Date(order.orderDate)
            : new Date(order.createdAt || "");
          const dateStr = orderDate.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
          });
          const timeStr = orderDate.toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          });

          return {
            date: `${dateStr} ${timeStr}`,
            orderNumber: order.orderNumber || "N/A",
            customer: `${order.customerName || "Unknown"} (${
              order.customerPhone || "-"
            })`,
            totalAmount: `₹ ${parseFloat(String(order.totalAmount)).toLocaleString(
              "en-IN",
              {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              }
            )}`,
            status: order.status
              ? order.status.charAt(0).toUpperCase() +
                order.status.slice(1).toLowerCase()
              : "Draft",
          };
        }),
      };

      const filename = `Sale_Order_Report_${finalStartDate}_to_${finalEndDate}`;

      if (params.fileType === "pdf") {
        generatePDF(exportData, filename, "Sale Order Report");
      } else if (params.fileType === "xls") {
        generateXLS(exportData, filename);
      } else {
        generateCSV(exportData, filename);
      }

      setShowExportModal(false);
    } catch (err) {
      console.error("Error exporting orders:", err);
      setError(
        err instanceof Error ? err.message : "Failed to export orders"
      );
    } finally {
      setExportLoading(false);
    }
  };

  const handleConvertToSale = async (order: SaleOrderRecord) => {
    if (convertingOrderId) return; // Prevent multiple simultaneous conversions

    try {
      setConvertingOrderId(order.id);

      const invoice = await convertOrderToInvoice(order.id);

      // Navigate to invoice page in edit mode
      router.push(`/dashboard/sale/invoice/new?id=${invoice.id}&edit=true`);
    } catch (error) {
      console.error("Error converting order to invoice:", error);
      setSnackbar({
        open: true,
        message: `Failed to convert order: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
        type: "error",
      });
    } finally {
      setConvertingOrderId(null);
    }
  };

  const handleViewBill = (order: SaleOrderRecord) => {
    console.log("Viewing sale order:", order);
    // TODO: Implement view bill logic
  };

  const handleDelete = (order: SaleOrderRecord) => {
    console.log("Deleting sale order:", order);
    // TODO: Implement delete logic
  };

  // Sync tempFilters when filters change externally (e.g., clear all)
  useEffect(() => {
    setTempFilters({ ...filters });
  }, [filters]);

  // Auto-hide snackbar after a short delay
  useEffect(() => {
    if (!snackbar.open) return;
    const timer = setTimeout(
      () => setSnackbar((prev) => ({ ...prev, open: false })),
      3000
    );
    return () => clearTimeout(timer);
  }, [snackbar.open]);

  const hasActiveFilters = Boolean(
    filters.status ||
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
          <div className="flex items-center justify-between">
            <h2 className="text-[26px] font-bold text-[#0F172A]">
              Sale Orders
            </h2>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-[3px]">
                {periodFilters.map((period) => (
                  <button
                    key={period.value}
                    onClick={() => handlePeriodChange(period.value)}
                    className={`px-3 py-1 rounded-[25px] text-[10px] font-semibold transition-colors ${
                      selectedPeriod === period.value
                        ? "bg-[rgba(79,70,229,0.25)] text-[#F6F7FB]"
                        : "bg-[#EEF2FF] text-[#64748B]"
                    }`}
                  >
                    {period.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Sale Orders Table Card */}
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
            placeholder="Search by order number, customer name or phone"
            onFilterClick={() => setShowFilters((prev) => !prev)}
            onExportClick={handleExportClick}
            isFilterActive={hasActiveFilters || showFilters}
            showActionButton={true}
            actionButtonHref="/dashboard/sale/order/new"
            actionButtonLabel="Add New Sale Order"
          />

          {/* Filters */}
          <div
            className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] ${
              showFilters
                ? "grid-rows-[1fr] opacity-100"
                : "grid-rows-[0fr] opacity-0"
            }`}
          >
            <div
              className={`flex flex-col gap-5 pb-2 min-h-0 ${
                showFilters ? "" : "overflow-hidden"
              }`}
            >
              <div
                className={`h-px w-full border-b border-[#E9EDF7] transition-opacity duration-500 ${
                  showFilters ? "opacity-100" : "opacity-0"
                }`}
              />
              <SaleOrderFilters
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
            <div className="rounded-[16px] border border-dashed border-[#E5E7EB] py-10 text-center text-sm text-[#9CA3AF]">
              Loading sales orders...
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
              <SaleOrdersTable
                orders={records}
                emptyMessage={
                  searchQuery || hasActiveFilters
                    ? "No sales orders found matching your criteria."
                    : "No sales orders found."
                }
                onConvertToSale={handleConvertToSale}
                onViewBill={handleViewBill}
                onDelete={handleDelete}
                convertingOrderId={convertingOrderId || undefined}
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
      </div>

      {/* Snackbar */}
      {snackbar.open && (
        <div
          className={`fixed bottom-6 right-6 px-4 py-3 rounded-lg shadow-lg text-white transition-opacity duration-300 ${
            snackbar.type === "success" ? "bg-green-600" : "bg-red-600"
          }`}
          role="status"
        >
          {snackbar.message}
        </div>
      )}
    </DashboardLayout>
  );
}
