"use client";

import React, { useState, useEffect, useCallback } from "react";
import DashboardLayout from "@/app/dashboard/components/DashboardLayout";
import DashboardHeader from "@/app/dashboard/components/DashboardHeader";
import {
  SearchForm,
  SummaryCards,
  ReturnsTable,
  CreateReturnModal,
} from "./components";
import {
  SaleReturnRecord,
  BillDetails,
  SalesReturnApiResponse,
} from "./types/returnTypes";
import { fetchSalesReturns, updateSalesReturn, fetchSalesReturnById, SalesReturnItem } from "./services/salesReturnApi";
import { useAuthContext } from "@/context/AuthContext";
import { SaleInvoiceApiResponse } from "./services/saleInvoiceApi";
import { printSaleInvoice } from "@/app/dashboard/sale/new/utils/printInvoice";
import { useSettingsContext } from "@/app/dashboard/settings/context/SettingsContext";
import Loader from "@/components/Loader";
import { numberToWords } from "@/app/dashboard/settings/invoice-options/templates/utils/numberToWords";
import { InvoiceTemplateProps } from "@/app/dashboard/settings/invoice-options/templates/types";
import {
  ExportModal,
  type ExportParams,
} from "@/app/dashboard/reports/components";
import {
  generateCSV,
  generateXLS,
  generatePDF,
  type ExportData,
} from "@/app/dashboard/reports/utils/exportUtils";

// Dummy items for the invoice
/*
const dummyInvoiceItems: InvoiceItem[] = [
  {
    id: "1",
    productCode: "CCTRT243423",
    productName: "Shirt Custom",
    barcode: "2100039232213",
    originalQty: 3,
    returnQuantity: 0,
    sRate: 734.09,
    rate: 799.0,
    reason: "",
  },
  {
    id: "2",
    productCode: "CCTRT243423",
    productName: "Shirt Custom",
    barcode: "2100039232213",
    originalQty: 3,
    returnQuantity: 0,
    sRate: 734.09,
    rate: 799.0,
    reason: "",
  },
  {
    id: "3",
    productCode: "CCTRT243423",
    productName: "Shirt Custom",
    barcode: "2100039232213",
    originalQty: 3,
    returnQuantity: 0,
    sRate: 734.09,
    rate: 799.0,
    reason: "",
  },
];
*/

// Dummy invoice data for searching
/*
const dummyInvoices: BillDetails[] = [
  {
    date: "10 Nov 2025, 05:35 PM",
    invoiceNumber: "INV-00432",
    customerName: "Alok Kumar",
    customerPhone: "+91 84324 94294",
    quantity: 5,
    amount: 1980.0,
    category: "Electronics",
    items: dummyInvoiceItems,
  },
  {
    date: "09 Nov 2025, 03:20 PM",
    invoiceNumber: "INV-00433",
    customerName: "Priya Sharma",
    customerPhone: "+91 98765 43210",
    quantity: 3,
    amount: 2450.0,
    category: "Clothing",
    items: dummyInvoiceItems,
  },
  {
    date: "08 Nov 2025, 11:15 AM",
    invoiceNumber: "INV-00434",
    customerName: "Rajesh Patel",
    customerPhone: "+91 91234 56789",
    quantity: 2,
    amount: 1250.0,
    category: "Home & Kitchen",
    items: dummyInvoiceItems,
  },
  {
    date: "07 Nov 2025, 02:45 PM",
    invoiceNumber: "INV-00435",
    customerName: "Sneha Reddy",
    customerPhone: "+91 99887 66554",
    quantity: 4,
    amount: 3200.0,
    category: "Electronics",
    items: dummyInvoiceItems,
  },
  {
    date: "06 Nov 2025, 09:30 AM",
    invoiceNumber: "INV-00436",
    customerName: "Vikram Singh",
    customerPhone: "+91 98765 12345",
    quantity: 1,
    amount: 850.0,
    category: "Books",
    items: dummyInvoiceItems,
  },
];
*/

// Dummy data for returns
/*
const dummyReturns: SaleReturnRecord[] = [
  {
    id: "RET-00432",
    date: "10 Nov 2025 05:35 PM",
    customerName: "Test Name",
    customerPhone: "+91 98427 82472",
    invoiceNumber: "INV-09042",
    amount: 980.0,
    type: "replacement",
    replacementInvoice: "INV-29784",
  },
  {
    id: "RET-00433",
    date: "10 Nov 2025 05:35 PM",
    customerName: "Test Name",
    customerPhone: "+91 98427 82472",
    invoiceNumber: "INV-09042",
    amount: 980.0,
    type: "refund",
  },
  {
    id: "RET-00434",
    date: "10 Nov 2025 05:35 PM",
    customerName: "Test Name",
    customerPhone: "+91 98427 82472",
    invoiceNumber: "INV-09042",
    amount: 980.0,
    type: "refund",
  },
  {
    id: "RET-00435",
    date: "10 Nov 2025 05:35 PM",
    customerName: "Test Name",
    customerPhone: "+91 98427 82472",
    invoiceNumber: "INV-09042",
    amount: 980.0,
    type: "replacement",
    replacementInvoice: "INV-29784",
  },
  {
    id: "RET-00436",
    date: "10 Nov 2025 05:35 PM",
    customerName: "Test Name",
    customerPhone: "+91 98427 82472",
    invoiceNumber: "INV-09042",
    amount: 980.0,
    type: "replacement",
    replacementInvoice: "INV-29784",
  },
];
*/

export default function SaleReturnPage() {
  const { isInitialized } = useAuthContext();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSearchType, setSelectedSearchType] = useState<
    "invoice" | "barcode" | null
  >("invoice");
  const [returns, setReturns] = useState<SaleReturnRecord[]>([]);
  const [foundBill, setFoundBill] = useState<BillDetails | null>(null);
  const [selectedInvoice, setSelectedInvoice] =
    useState<SaleInvoiceApiResponse | null>(null);
  const [isCreateReturnModalOpen, setIsCreateReturnModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isConfirming, setIsConfirming] = useState<string | null>(null);
  const [printLoading, setPrintLoading] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [snackbar, setSnackbar] = useState<{
    show: boolean;
    message: string;
    type: "success" | "error";
  }>({
    show: false,
    message: "",
    type: "success",
  });
  const { invoiceSettings, printSettings } = useSettingsContext();

  // Helper function to format date from ISO string to display format
  const formatDate = (isoDateString: string): string => {
    const date = new Date(isoDateString);
    const day = date.getDate();
    const monthNames = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    const month = monthNames[date.getMonth()];
    const year = date.getFullYear();

    let hours = date.getHours();
    const minutes = date.getMinutes();
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12;
    hours = hours ? hours : 12; // the hour '0' should be '12'
    const minutesStr = minutes < 10 ? `0${minutes}` : minutes;

    return `${day} ${month} ${year} ${hours}:${minutesStr} ${ampm}`;
  };

  // Transform API response to SaleReturnRecord format
  const transformApiResponse = useCallback(
    (apiData: SalesReturnApiResponse[]): SaleReturnRecord[] => {
      return apiData.map((returnData) => {
        // Determine return type: if appliedToInvoiceId exists, it's a replacement, else refund
        const returnType: "replacement" | "refund" =
          returnData.appliedToInvoiceId ? "replacement" : "refund";

        // Use createdAt for time display since returnDate is date-only (00:00:00)
        // createdAt has the actual creation timestamp
        const dateTimeString = returnData.createdAt || returnData.returnDate;

        return {
          id: returnData.returnNumber, // Use returnNumber as display ID
          uuid: returnData.id, // Database UUID
          date: formatDate(dateTimeString),
          customerName: returnData.customerName,
          customerPhone: returnData.customerPhone,
          invoiceNumber: returnData.invoiceNumber, // Original invoice ID
          amount: parseFloat(returnData.totalAmount),
          type: returnType,
          status: returnData.status || 'draft',
          replacementInvoice: returnData.appliedToInvoiceId || undefined,
        };
      });
    },
    []
  );

  // Fetch sales returns from API
  const loadSalesReturns = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await fetchSalesReturns();
      const transformedData = transformApiResponse(data);
      setReturns(transformedData);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to fetch sales returns";
      setError(errorMessage);
      console.error("Error fetching sales returns:", err);
      // Keep empty array on error
      setReturns([]);
    } finally {
      setIsLoading(false);
    }
  }, [transformApiResponse]);

  // Fetch data on mount after auth is initialized
  useEffect(() => {
    if (!isInitialized) return;
    loadSalesReturns();
  }, [isInitialized, loadSalesReturns]);

  const handleSearch = (invoice: SaleInvoiceApiResponse) => {
    // Transform invoice to BillDetails format
    const billData: BillDetails = {
      date: invoice.invoiceDate,
      invoiceNumber: invoice.invoiceNumber,
      customerName: invoice.customerName,
      customerPhone: invoice.customerPhone || "",
      amount: Number(invoice.totalAmount) || 0,
      items: (invoice.items || []).map((item, index) => ({
        id: item.id || item.productId || `item-${index}`,
        productCode: item.product?.productCode || "",
        productName: item.itemName || "",
        barcode: item.barcode || "",
        originalQty: Number(item.quantity) || 0,
        returnQuantity: 0,
        sRate: Number(item.saleRate || item.rate) || 0,
        rate: Number(item.rate) || 0,
        reason: "",
      })),
    };

    setFoundBill(billData);
    setSelectedInvoice(invoice);
    setIsCreateReturnModalOpen(true);
  };

  const handleSearchTypeChange = (type: "invoice" | "barcode") => {
    setSelectedSearchType(type);
    // TODO: Implement search type logic
  };

  const handleCreateReturn = () => {
    // This is called from BillDetails component when "Create Return" is clicked
    // The modal should already be open if invoice is selected
    if (selectedInvoice) {
      setIsCreateReturnModalOpen(true);
    }
  };

  const handleCloseModal = () => {
    setIsCreateReturnModalOpen(false);
    setSelectedInvoice(null);
    setFoundBill(null);
    setSearchQuery("");
  };

  const handleReturnCreated = (returnNumber: string, returnAmount: number) => {
    // Refresh the returns list after successful return creation
    loadSalesReturns();
    handleCloseModal();

    // Show success message
    setSnackbar({
      show: true,
      message: `Return ${returnNumber} created successfully. Refund amount: ₹${returnAmount.toFixed(
        2
      )}`,
      type: "success",
    });

    // Auto-hide after 5 seconds
    setTimeout(() => {
      setSnackbar((prev) => ({ ...prev, show: false }));
    }, 5000);
  };

  const handleReturnError = (errorMessage: string) => {
    // Show error message
    setSnackbar({
      show: true,
      message: errorMessage,
      type: "error",
    });

    // Auto-hide after 5 seconds
    setTimeout(() => {
      setSnackbar((prev) => ({ ...prev, show: false }));
    }, 5000);
  };

  const handleEdit = (id: string) => {
    // TODO: Navigate to edit return page
    console.log("Edit return", id);
  };

  const handleDelete = (id: string) => {
    // TODO: Implement delete logic
    setReturns(returns.filter((r) => r.id !== id));
  };

  const handleConfirmReturn = async (uuid: string) => {
    try {
      setIsConfirming(uuid);
      await updateSalesReturn(uuid, {
        status: "confirmed",
        saveAsDraft: false,
      });

      // Show success message
      setSnackbar({
        show: true,
        message: "Sales return confirmed successfully and stock updated.",
        type: "success",
      });

      // Refresh the list
      await loadSalesReturns();

      // Auto-hide after 5 seconds
      setTimeout(() => {
        setSnackbar((prev) => ({ ...prev, show: false }));
      }, 5000);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to confirm sales return";
      handleReturnError(errorMessage);
    } finally {
      setIsConfirming(null);
    }
  };

  const handlePrint = async (id: string) => {
    try {
      setPrintLoading(true);

      // We need the database UUID to fetch by ID, but the list uses returnNumber as 'id'
      // Find the record to get the UUID
      const record = returns.find((r) => r.id === id);
      if (!record) throw new Error("Return record not found");

      const returnData = await fetchSalesReturnById(record.uuid);

      // Map return data into invoice print props
      const printProps: InvoiceTemplateProps = {
        // Optional fields from settings
        ...(invoiceSettings?.invoicePrimaryColor && {
          primaryColor: invoiceSettings.invoicePrimaryColor,
        }),
        ...(printSettings?.printPaperSize && {
          paperSize: printSettings.printPaperSize,
        }),
        ...(printSettings?.printOrientation && {
          orientation: printSettings.printOrientation as "portrait" | "landscape",
        }),
        ...(printSettings?.printInvoiceTextSize && {
          invoiceTextSize: printSettings.printInvoiceTextSize,
        }),
        ...(printSettings?.printCompanyNameTextSize && {
          companyNameTextSize: printSettings.printCompanyNameTextSize,
        }),
        // Show company name if configured
        ...(invoiceSettings?.saleInvoiceShowCompanyName &&
          (printSettings?.printCompanyName || invoiceSettings?.saleInvoicePrintCompanyName) && {
          companyName:
            printSettings?.printCompanyName ||
            invoiceSettings?.saleInvoicePrintCompanyName,
        }),
        ...(invoiceSettings?.saleInvoiceShowCompanyAddress &&
          invoiceSettings?.saleInvoicePrintCompanyAddress && {
          companyAddress: invoiceSettings.saleInvoicePrintCompanyAddress,
        }),
        ...(invoiceSettings?.saleInvoiceShowCompanyPhone &&
          invoiceSettings?.saleInvoicePrintCompanyPhone && {
          companyPhone: invoiceSettings.saleInvoicePrintCompanyPhone,
        }),
        ...(invoiceSettings?.saleInvoiceShowCompanyGstNumber &&
          invoiceSettings?.saleInvoicePrintCompanyGstNumber && {
          companyGstin: invoiceSettings.saleInvoicePrintCompanyGstNumber,
        }),
        invoiceNumber: returnData.returnNumber,
        invoiceDate: returnData.returnDate,
        customerName: returnData.customerName,
        customerPhone: returnData.customerPhone,
        customerGstin: (returnData.customer?.gstin || returnData.customerGstin || "") as string,
        salesmanName: returnData.salesmanName || "Staff",
        items: returnData.items.map((item: SalesReturnItem) => ({
          itemName: item.itemName || "",
          quantity: parseFloat(String(item.quantity || 0)),
          rate: parseFloat(String(item.rate || 0)),
          amount: parseFloat(String(item.totalAmount || 0)),
          hsnCode: item.hsnCode || undefined,
          unit: item.unit,
          mrp: item.mrp ? parseFloat(String(item.mrp)) : undefined,
          discountPct: item.discountPercent ? parseFloat(String(item.discountPercent)) : undefined,
          discountAmount: item.discountAmount ? parseFloat(String(item.discountAmount)) : undefined,
          taxPercent: item.taxPercent ? parseFloat(String(item.taxPercent)) : undefined,
        })),
        subTotal: parseFloat(String(returnData.beforeTaxSubTotal || 0)),
        total: parseFloat(String(returnData.totalAmount || 0)),
        totalInWords: numberToWords(parseFloat(String(returnData.totalAmount || 0))),
        cgstAmount: parseFloat(String(returnData.cgstAmount || 0)),
        sgstAmount: parseFloat(String(returnData.sgstAmount || 0)),
        igstAmount: parseFloat(String(returnData.igstAmount || 0)),
        gstPercent: parseFloat(String(returnData.gstPercent || 0)),
        gstType: (parseFloat(String(returnData.igstAmount || 0)) > 0) ? "outState" as const : "inState" as const,
        isTaxInclusive: returnData.isTaxInclusive ?? false,
        returnNumber: returnData.returnNumber,
        originalInvoiceNumber: returnData.invoiceNumber,
        returnAmountApplied: parseFloat(String(returnData.appliedAmount || returnData.totalAmount || 0)),
        returnPaidAmount: parseFloat(String(returnData.paidAmount || 0)),
        returnPaymentMode: returnData.paymentBreakdown?.[0]?.method || returnData.paymentMethods?.[0] || "",
        returnTransactionId: returnData.paymentBreakdown?.[0]?.transactionId || returnData.paymentBreakdown?.[0]?.checkNumber || "",
        returnItems: returnData.items.map((item: SalesReturnItem) => ({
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
        remarks: returnData.returnNote || "NA",
        endingNote: invoiceSettings?.invoiceEndingNote || "",
        visibleColumns: ["itemName", "qty", "rate", "totalAmount"],
      };

      // Open print window using Template4 as requested
      printSaleInvoice('template4', printProps);

      setTimeout(() => {
        setPrintLoading(false);
      }, 500);
    } catch (error) {
      console.error("Error printing return:", error);
      handleReturnError(
        error instanceof Error
          ? error.message
          : "Failed to print return. Please try again."
      );
      setPrintLoading(false);
    }
  };

  const handleExport = async (params: ExportParams) => {
    try {
      setExportLoading(true);

      const allReturns = await fetchSalesReturns({
        dateFilter: "custom",
        startDate: params.startDate,
        endDate: params.endDate,
      });

      const isWithinRange = (dateString: string) => {
        if (!params.startDate || !params.endDate) return true;
        const start = new Date(params.startDate);
        start.setHours(0, 0, 0, 0);
        const end = new Date(params.endDate);
        end.setHours(23, 59, 59, 999);
        const value = new Date(dateString);
        return value >= start && value <= end;
      };

      const filteredReturns = allReturns.filter((entry) =>
        isWithinRange(entry.createdAt || entry.returnDate)
      );

      const transformedReturns = transformApiResponse(filteredReturns);

      const storeInfo = JSON.parse(localStorage.getItem("store") || "{}");
      const storeName = storeInfo.storeName || "Koduvali Furniture";

      const formatDateRangeValue = (dateStr: string | undefined) => {
        if (!dateStr) return "N/A";
        const [year, month, day] = dateStr.split("-");
        return `${day}/${month}/${year}`;
      };

      const totalReturnAmount = transformedReturns.reduce(
        (sum, row) => sum + row.amount,
        0
      );
      const refundCount = transformedReturns.filter(
        (row) => row.type === "refund"
      ).length;
      const replacementCount = transformedReturns.filter(
        (row) => row.type === "replacement"
      ).length;

      const exportData: ExportData = {
        storeName,
        dateRange: `${formatDateRangeValue(params.startDate)} to ${formatDateRangeValue(params.endDate)}`,
        summary: [
          {
            label: "Total Returns",
            value: transformedReturns.length.toString(),
          },
          {
            label: "Total Return Amount",
            value: `₹ ${new Intl.NumberFormat("en-IN", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            }).format(totalReturnAmount)}`,
          },
          {
            label: "Refund Returns",
            value: refundCount.toString(),
          },
          {
            label: "Replacement Returns",
            value: replacementCount.toString(),
          },
        ],
        columns: [
          { key: "date", label: "Date & Time" },
          { key: "returnId", label: "Return ID" },
          { key: "customer", label: "Customer Details" },
          { key: "invoiceNumber", label: "Original Invoice #" },
          { key: "returnAmount", label: "Return Amount" },
          { key: "status", label: "Status" },
        ],
        rows: transformedReturns.map((row) => ({
          date: row.date,
          returnId: row.id,
          customer: `${row.customerName} (${row.customerPhone || "N/A"})`,
          invoiceNumber: row.invoiceNumber,
          returnAmount: `₹ ${new Intl.NumberFormat("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }).format(row.amount)}`,
          status: row.status,
        })),
      };

      const filename = `Sale_Return_Report_${params.startDate}_to_${params.endDate}`;

      if (params.fileType === "pdf") {
        generatePDF(exportData, filename, "Sale Return Report");
      } else if (params.fileType === "xls") {
        generateXLS(exportData, filename);
      } else {
        generateCSV(exportData, filename);
      }

      setShowExportModal(false);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to export sale return report";
      handleReturnError(errorMessage);
    } finally {
      setExportLoading(false);
    }
  };

  // Calculate summary statistics
  const totalReturnValue = returns.reduce((sum, r) => sum + r.amount, 0);

  // Amount refunded: sum of all refunds (returns without appliedToInvoiceId)
  const amountRefunded1 = returns
    .filter((r) => r.type === "refund")
    .reduce((sum, r) => sum + r.amount, 0);

  // Number of returns (count)
  const amountRefunded2 = returns.length;

  return (
    <DashboardLayout>
      <DashboardHeader />

      <div className="flex flex-col">
        {/* Page Title Section - matches exact Figma spacing */}
        <div className="flex flex-col mb-6">
          <h1 className="text-[#1E293B] font-bold text-2xl leading-6 -tracking-[0.48px] mt-4">
            Sale Return
          </h1>
        </div>

        {/* Main Body Container - matches Figma spacing */}
        <div className="flex flex-col gap-6 lg:pr-[28px]">
          {/* Search Form Section - Frame 331: 1078px width, 208px height, padding 28px, gap 24px */}
          <div className="bg-white rounded-2xl border border-[#EEF0F4] p-[28px] flex-none">
            <SearchForm
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              selectedSearchType={selectedSearchType}
              onSearchTypeChange={handleSearchTypeChange}
              onSearchBill={handleSearch}
              foundBill={foundBill}
              onCreateReturn={handleCreateReturn}
            />
          </div>

          {/* Return Dashboard Heading */}
          <div className="flex flex-col mb-0">
            <h2
              className="text-[#1E293B]"
              style={{
                fontFamily: "DM Sans",
                fontWeight: 600,
                fontStyle: "normal",
                fontSize: "20px",
                lineHeight: "24px",
                letterSpacing: "-0.02em",
              }}
            >
              Return Dashboard
            </h2>
          </div>

          {/* Summary Cards - Frame 349: gap 24px, width 1077px, height 97px */}
          <div className="flex flex-row gap-6 flex-none flex-wrap">
            <SummaryCards
              totalReturnValue={totalReturnValue}
              amountRefunded1={amountRefunded1}
              amountRefunded2={amountRefunded2}
            />
          </div>

          {/* Returns Table - Frame 115: padding 24px 0px, gap 26px, width 1078px */}
          <div className="bg-white rounded-2xl border border-[#EEF0F4] py-6 flex-none">
            {isLoading ? (
              <div className="flex justify-center items-center py-12">
                <div className="text-[#64748B]">Loading returns...</div>
              </div>
            ) : error ? (
              <div className="flex flex-col justify-center items-center py-12 px-6">
                <div className="text-[#4F46E5] mb-2">Error loading returns</div>
                <div className="text-[#64748B] text-sm">{error}</div>
                <button
                  onClick={() => loadSalesReturns()}
                  className="mt-4 px-4 py-2 bg-[#4F46E5] text-white rounded-lg hover:bg-[#4338CA] transition-colors"
                >
                  Retry
                </button>
              </div>
            ) : returns.length === 0 ? (
              <div className="flex justify-center items-center py-12">
                <div className="text-[#64748B]">No returns found</div>
              </div>
            ) : (
              <ReturnsTable
                returns={returns}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onConfirm={handleConfirmReturn}
                isConfirming={isConfirming}
                onPrint={handlePrint}
                onExportClick={() => setShowExportModal(true)}
              />
            )}
          </div>
        </div>
      </div>

      {/* Create Return Modal */}
      {isCreateReturnModalOpen && selectedInvoice && (
        <CreateReturnModal
          isOpen={isCreateReturnModalOpen}
          onClose={handleCloseModal}
          onSave={() => { }}
          invoice={selectedInvoice}
          onReturnCreated={handleReturnCreated}
          onReturnError={handleReturnError}
        />
      )}

      <ExportModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        onExport={handleExport}
        loading={exportLoading}
      />

      {/* Toast Notification */}
      {snackbar.show && (
        <div
          className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-lg shadow-md transition-all duration-300 ${snackbar.type === "error"
            ? "bg-red-50 border border-red-200 text-red-800"
            : "bg-green-50 border border-green-200 text-green-800"
            }`}
          style={{
            fontFamily: "DM Sans, sans-serif",
            fontSize: "14px",
            fontWeight: 500,
            maxWidth: "400px",
            minWidth: "280px",
          }}
        >
          {/* Icon */}
          <div
            className={`flex-shrink-0 ${snackbar.type === "error" ? "text-red-600" : "text-green-600"
              }`}
          >
            {snackbar.type === "error" ? (
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            ) : (
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            )}
          </div>
          {/* Message */}
          <p className="flex-1">{snackbar.message}</p>
        </div>
      )}
      {printLoading && <Loader message="Preparing return for printing..." />}
    </DashboardLayout>
  );
}
