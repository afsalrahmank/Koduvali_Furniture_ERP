"use client";

import React, { useState, useEffect, useCallback } from "react";
import DashboardLayout from "@/app/dashboard/components/DashboardLayout";
import DashboardHeader from "@/app/dashboard/components/DashboardHeader";
import { CustomDateModal, ReportSearchActions, ExportModal, type ExportParams } from "@/app/dashboard/reports/components";
import { generateCSV, generateXLS, generatePDF, type ExportData } from "@/app/dashboard/reports/utils/exportUtils";
import { PurchaseOrdersTable, DeleteConfirmationModal, ConvertToInvoiceModal } from "./components";
import type { PurchaseOrderRecord } from "./types/purchaseOrderTypes";
import {
  fetchPurchaseOrders,
  fetchPurchaseOrderById,
  deletePurchaseOrder,
  convertPurchaseOrderToInvoice,
  type PurchaseOrderApiItem,
} from "./services/purchaseOrderApi";
import { useAuthContext } from "@/context/AuthContext";
import { useSettingsContext } from "@/app/dashboard/settings/context/SettingsContext";
import { printSaleInvoice } from "../../sale/new/utils/printInvoice";

const periodFilters = [
  { label: "Today", value: "today" },
  { label: "Yesterday", value: "yesterday" },
  { label: "This week", value: "this_week" },
  { label: "This month", value: "this_month" },
  { label: "This year", value: "this_year" },
  { label: "All", value: "all" },
  { label: "Custom", value: "custom" },
];

export default function PurchaseOrderListPage() {
  const { isInitialized } = useAuthContext();
  const [searchQuery, setSearchQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [orders, setOrders] = useState<PurchaseOrderRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedPeriod, setSelectedPeriod] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [showCustomDateModal, setShowCustomDateModal] = useState(false);
  const [filters] = useState<{ startDate?: string; endDate?: string }>({});
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);
  const [viewingOrderId, setViewingOrderId] = useState<string | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [orderToDelete, setOrderToDelete] = useState<PurchaseOrderRecord | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [convertModalOpen, setConvertModalOpen] = useState(false);
  const [orderToConvert, setOrderToConvert] = useState<PurchaseOrderRecord | null>(null);
  const [isConverting, setIsConverting] = useState(false);
  const { invoiceSettings, printSettings } = useSettingsContext();

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  // Format date and time
  const formatDateTime = (dateStr: string, timeStr?: string) => {
    try {
      const date = new Date(dateStr);
      const formattedDate = date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });

      let formattedTime = "";
      if (timeStr) {
        const timeDate = new Date(timeStr);
        formattedTime = timeDate.toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        });
      }

      return { date: formattedDate, time: formattedTime };
    } catch {
      return { date: dateStr, time: "" };
    }
  };

  // Calculate dates from period filter
  const calculateDatesFromPeriod = useCallback(
    (period: string): { startDate: string; endDate: string } => {
      if (period === "custom") {
        return { startDate: startDate || filters.startDate || "", endDate: endDate || filters.endDate || "" };
      }
      if (period === "all") {
        return { startDate: "", endDate: "" };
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

  // Transform API data to table records
  const transformOrderData = (
    apiOrders: PurchaseOrderApiItem[]
  ): PurchaseOrderRecord[] => {
    return apiOrders.map((order) => {
      const { date, time } = formatDateTime(order.orderDate, order.orderTime);
      return {
        id: order.id,
        date,
        time,
        quoteNumber: order.purchaseOrderNumber || order.orderNumber || `PO-${order.id.slice(0, 5)}`,
        vendorName: order.vendor?.vendorName || order.vendor?.companyName || order.vendorName || "Unknown Vendor",
        vendorPhone: order.vendor?.contactNumber || order.vendor?.phone || "",
        totalAmount: formatCurrency(Number(order.totalAmount || 0)),
        status: order.status || 'draft',
        paymentStatus: order.paymentStatus || 'unpaid',
      };
    });
  };

  // Load orders from API
  const loadOrders = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Get dates from period filter
      const periodDates = calculateDatesFromPeriod(selectedPeriod);
      const finalStartDate = periodDates.startDate;
      const finalEndDate = periodDates.endDate;

      const response = await fetchPurchaseOrders({
        search: searchQuery || undefined,
        startDate: finalStartDate || undefined,
        endDate: finalEndDate || undefined,
      });

      console.log("Purchase Orders GET Response:", response);

      const transformedOrders = transformOrderData(response.data || []);
      setOrders(transformedOrders);
    } catch (err) {
      console.error("Error loading purchase orders:", err);
      setError(
        err instanceof Error ? err.message : "Failed to load purchase orders"
      );
      setOrders([]);
    } finally {
      setIsLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, selectedPeriod, startDate, endDate]);

  // Fetch orders when search changes or on initial load
  useEffect(() => {
    if (!isInitialized) return;
    loadOrders();
  }, [loadOrders, isInitialized]);

  const handleConvertToPurchase = (order: PurchaseOrderRecord) => {
    setOrderToConvert(order);
    setConvertModalOpen(true);
  };

  const handleConfirmConvert = async () => {
    if (!orderToConvert) return;

    try {
      setIsConverting(true);
      await convertPurchaseOrderToInvoice(orderToConvert.id);

      // Update success state and refresh the list
      await loadOrders();
      setConvertModalOpen(false);
      setOrderToConvert(null);

      // Optional: Redirect or show success message
      alert(`Purchase order ${orderToConvert.quoteNumber} converted to invoice successfully.`);
    } catch (err) {
      console.error("Error converting purchase order:", err);
      alert(err instanceof Error ? err.message : "Failed to convert purchase order");
    } finally {
      setIsConverting(false);
    }
  };

  const handleViewBill = async (order: PurchaseOrderRecord) => {
    try {
      setViewingOrderId(order.id);
      const fullOrder = await fetchPurchaseOrderById(order.id);
      console.log("Purchase Order Detail GET Response:", fullOrder);

      const getLogoDataUrl = (logoPath: string | undefined | null) => {
        if (!logoPath) return undefined;
        if (logoPath.startsWith('http') || logoPath.startsWith('data:')) return logoPath;
        const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';
        return `${API_BASE_URL}/uploads/${logoPath}`;
      };

      const props = {
        companyName: invoiceSettings?.saleInvoicePrintCompanyName || printSettings?.printCompanyName || '',
        companyAddress: invoiceSettings?.saleInvoicePrintCompanyAddress || printSettings?.printCompanyAddress || '',
        companyGstin: invoiceSettings?.saleInvoicePrintCompanyGstNumber || printSettings?.printCompanyGstNumber || '',
        companyLogo: getLogoDataUrl(invoiceSettings?.saleInvoicePrintCompanyLogo || printSettings?.printCompanyLogo),
        companyPhone: invoiceSettings?.saleInvoicePrintCompanyPhone || printSettings?.printCompanyPhone || '',

        documentTitle: 'PURCHASE ORDER',
        invoiceNumber: fullOrder.purchaseOrderNumber || fullOrder.orderNumber,
        invoiceDate: fullOrder.orderDate,

        customerName: fullOrder.vendor?.vendorName || fullOrder.vendor?.companyName || fullOrder.vendorName || '',
        customerPhone: fullOrder.vendor?.contactNumber || fullOrder.vendor?.phone || '',
        salesmanName: fullOrder.salesmanName || '',

        items: (fullOrder.items || []).map((item) => ({
          barcode: item.barcode || '',
          hsnCode: item.hsnCode || '',
          itemName: item.itemName || '',
          mrp: Number(item.mrp) || 0,
          unit: item.unit || 'PCS',
          quantity: Number(item.quantity) || 0,
          rate: Number(item.rate) || 0,
          discount: Number(item.discountAmount) || 0,
          tax: Number(item.taxPercent) || 0,
          amount: (Number(item.quantity) || 0) * (Number(item.rate) || 0)
        })),

        subTotal: Number(fullOrder.totalAmount || 0) - Number(fullOrder.afterTaxAdjustment || 0) - Number(fullOrder.afterTaxAddition || 0) + Number(fullOrder.afterTaxDiscount1Amount || 0) + Number(fullOrder.afterTaxDiscount2Amount || 0),
        adjustment: Number(fullOrder.afterTaxAdjustment || 0),
        total: Number(fullOrder.totalAmount || 0),
        paymentMade: Number(fullOrder.paidAmount || 0),
        balanceDue: Number(fullOrder.totalAmount || 0) - Number(fullOrder.paidAmount || 0),
        visibleColumns: (invoiceSettings?.salesInvoiceItemColumnVisibility?.columnVisibility
          ? Object.keys(invoiceSettings.salesInvoiceItemColumnVisibility.columnVisibility).filter(key => invoiceSettings.salesInvoiceItemColumnVisibility?.columnVisibility?.[key])
          : ['barcode', 'hsnCode', 'mrp', 'discount', 'tax']),
      };

      printSaleInvoice('template4', props);
    } catch (err) {
      console.error('Error viewing purchase order:', err);
      alert(err instanceof Error ? err.message : 'Failed to view purchase order');
    } finally {
      setViewingOrderId(null);
    }
  };

  const handleDelete = (order: PurchaseOrderRecord) => {
    setOrderToDelete(order);
    setDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!orderToDelete) return;

    try {
      setIsDeleting(true);
      await deletePurchaseOrder(orderToDelete.id);

      // Show success message (using alert for now to match other pages if they don't have snackbar)
      // Actually, many pages use snackbar or just local state error.
      // Let's just refresh the list.
      await loadOrders();
      setDeleteModalOpen(false);
      setOrderToDelete(null);
    } catch (err) {
      console.error("Error deleting purchase order:", err);
      alert(err instanceof Error ? err.message : "Failed to delete purchase order");
    } finally {
      setIsDeleting(false);
    }
  };

  const handlePeriodChange = (period: string) => {
    if (period === "custom") {
      setShowCustomDateModal(true);
    } else {
      setSelectedPeriod(period);
    }
  };

  const handleExport = async (params: ExportParams) => {
    try {
      setExportLoading(true);

      // Fetch data for export
      const response = await fetchPurchaseOrders({
        search: searchQuery || undefined,
        startDate: params.startDate || undefined,
        endDate: params.endDate || undefined,
        // We might want to fetch more or all for export
      });

      console.log("Export Purchase Orders GET Response:", response);

      const exportRows = (response.data || []).map(order => {
        const { date, time } = formatDateTime(order.orderDate, order.orderTime);
        return {
          date: `${date} ${time}`,
          orderNumber: order.orderNumber || `PO-${order.id.slice(0, 5)}`,
          vendorName: order.vendor?.companyName || "Unknown Vendor",
          vendorPhone: order.vendor?.phone || "",
          totalAmount: order.totalAmount || 0,
          status: order.status || '',
        };
      });

      const exportData: ExportData = {
        storeName: "Koduvali Furniture", // Ideally get from context
        dateRange: params.startDate && params.endDate
          ? `${params.startDate} to ${params.endDate}`
          : "All Time",
        summary: [
          { label: "Total Orders", value: exportRows.length.toString() },
          { label: "Total Amount", value: `Rs. ${exportRows.reduce((sum, r) => sum + Number(r.totalAmount), 0).toFixed(2)}` }
        ],
        columns: [
          { key: "date", label: "Date & Time" },
          { key: "orderNumber", label: "Order Number" },
          { key: "vendorName", label: "Vendor" },
          { key: "vendorPhone", label: "Phone" },
          { key: "totalAmount", label: "Total" },
          { key: "status", label: "Status" },
        ],
        rows: exportRows
      };

      const filename = `Purchase_Orders_${new Date().toISOString().split('T')[0]}`;

      if (params.fileType === 'csv') generateCSV(exportData, filename);
      else if (params.fileType === 'xls') generateXLS(exportData, filename);
      else if (params.fileType === 'pdf') generatePDF(exportData, filename, "PURCHASE ORDERS REPORT");

      setShowExportModal(false);
    } catch (err) {
      console.error("Export error:", err);
      alert("Failed to export data. Please try again.");
    } finally {
      setExportLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <DashboardHeader />
      <div className="flex flex-col gap-6 pb-10">
        {/* Title and Create Button */}
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[26px] font-bold text-[#0F172A]">
              Purchase Order
            </h2>
            <div className="flex items-center gap-4">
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

        {/* Purchase Orders Table Card */}
        <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-[26px] rounded-2xl bg-white px-12 pb-8 pt-10 shadow-[0_10px_30px_rgba(15,23,42,0.05)]">
          <ReportSearchActions
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            placeholder="Search by order number, vendor name or phone"
            onFilterClick={() => setShowFilters((prev) => !prev)}
            onExportClick={() => setShowExportModal(true)}
            isFilterActive={showFilters}
            showActionButton={true}
            actionButtonHref="/dashboard/purchase/order/new"
            actionButtonLabel="New Purchase Order"
          />

          {/* Loading State */}
          {isLoading && (
            <div className="flex items-center justify-center py-10">
              <div className="text-sm text-[#9CA3AF]">
                Loading purchase orders...
              </div>
            </div>
          )}

          {/* Error State */}
          {error && !isLoading && (
            <div className="rounded-[16px] border border-dashed border-red-300 bg-red-50 py-10 text-center text-sm text-red-600">
              {error}
            </div>
          )}

          {/* Table */}
          {!isLoading && !error && (
            <PurchaseOrdersTable
              orders={orders}
              emptyMessage={
                searchQuery
                  ? `No purchase orders found for "${searchQuery}".`
                  : "No purchase orders found."
              }
              onConvertToPurchase={handleConvertToPurchase}
              onViewBill={handleViewBill}
              onDelete={handleDelete}
              viewingOrderId={viewingOrderId}
            />
          )}
        </div>
      </div>

      <CustomDateModal
        isOpen={showCustomDateModal}
        onClose={() => {
          setShowCustomDateModal(false);
          if (!startDate || !endDate) {
            setSelectedPeriod("all");
          }
        }}
        onApply={(start, end) => {
          setStartDate(start);
          setEndDate(end);
          setSelectedPeriod("custom");
          setShowCustomDateModal(false);
        }}
        initialStartDate={startDate}
        initialEndDate={endDate}
      />

      <ExportModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        onExport={handleExport}
        loading={exportLoading}
      />

      <DeleteConfirmationModal
        isOpen={deleteModalOpen}
        onClose={() => {
          setDeleteModalOpen(false);
          setOrderToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        orderNumber={orderToDelete?.quoteNumber || ""}
        loading={isDeleting}
      />

      <ConvertToInvoiceModal
        isOpen={convertModalOpen}
        onClose={() => {
          setConvertModalOpen(false);
          setOrderToConvert(null);
        }}
        onConfirm={handleConfirmConvert}
        orderNumber={orderToConvert?.quoteNumber || ""}
        loading={isConverting}
      />
    </DashboardLayout>
  );
}
