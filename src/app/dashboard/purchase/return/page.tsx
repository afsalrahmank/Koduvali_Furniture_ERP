'use client';

import React, { useEffect, useState, useCallback } from 'react';
import DashboardLayout from '@/app/dashboard/components/DashboardLayout';
import DashboardHeader from '@/app/dashboard/components/DashboardHeader';
import { SearchForm, PurchaseReturnSummaryCards, PurchaseReturnsTable, CreateReturnPopup, DeleteConfirmationPopup, UpdateReturnPopup } from './components';


import { PurchaseReturnRecord, BillDetails, InvoiceItem, ReturnType } from './types/purchaseReturnTypes';
import { fetchPurchaseReturns, deletePurchaseReturn, fetchVendorById, fetchPurchaseReturnById, type PurchaseInvoiceApiResponse, type PurchaseReturnListItem } from './services/purchaseReturnApi';

import { useAuthContext } from '@/context/AuthContext';
import { Loader2 } from 'lucide-react';
import { printSaleInvoice } from '@/app/dashboard/sale/new/utils/printInvoice';
import { useSettingsContext } from '@/app/dashboard/settings/context/SettingsContext';
import { numberToWords } from '@/app/dashboard/settings/invoice-options/templates/utils/numberToWords';
import { ExportModal, type ExportParams } from '@/app/dashboard/reports/components';
import { generateCSV, generateXLS, generatePDF, type ExportData } from '@/app/dashboard/reports/utils/exportUtils';

// Dummy data for returns (will be replaced with API later)


// Helper function to format date from ISO string to display format
const formatDate = (isoDateString: string): string => {
  if (!isoDateString) return '';
  const date = new Date(isoDateString);
  const day = date.getDate();
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const month = monthNames[date.getMonth()];
  const year = date.getFullYear();

  let hours = date.getHours();
  const minutes = date.getMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12;
  const minutesStr = minutes < 10 ? `0${minutes}` : minutes;

  return `${day} ${month} ${year} ${hours}:${minutesStr} ${ampm}`;
};

export default function PurchaseReturnPage() {
  const { isInitialized } = useAuthContext();
  const { invoiceSettings, printSettings } = useSettingsContext();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSearchType, setSelectedSearchType] = useState<'invoice' | 'barcode' | null>('invoice');
  const [returns, setReturns] = useState<PurchaseReturnRecord[]>([]);
  const [foundBill, setFoundBill] = useState<BillDetails | null>(null);
  const [isCreateReturnPopupOpen, setIsCreateReturnPopupOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState({
    totalReturnValue: 0,
    amountRefunded: 0,
    balanceDue: 0
  });
  const [isDeletePopupOpen, setIsDeletePopupOpen] = useState(false);
  const [returnToDelete, setReturnToDelete] = useState<{ id: string, number: string } | null>(null);
  const [returnToUpdate, setReturnToUpdate] = useState<string | null>(null);
  const [isUpdateReturnPopupOpen, setIsUpdateReturnPopupOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [printingId, setPrintingId] = useState<string | null>(null);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);





  const loadPurchaseReturns = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await fetchPurchaseReturns();

      const transformed = response.data.map((item: PurchaseReturnListItem): PurchaseReturnRecord => {
        // Return type logic based on paymentMethods
        const type: ReturnType = item.paymentMethods?.includes('replacement') ? 'replacement' : 'refund';

        // Ensure amount is a number
        const amount = typeof item.totalAmount === 'string' ? parseFloat(item.totalAmount) : (item.totalAmount || 0);

        const vName = item.vendorName && item.vendorName !== 'Unknown Vendor' ? item.vendorName : (item.vendor?.vendorName || 'Unknown Vendor');
        const vPhone = item.vendorPhone && item.vendorPhone !== 'N/A' ? item.vendorPhone : (item.vendor?.contactNumber || 'N/A');

        return {
          id: item.id, // Store actual UUID for operations
          returnNumber: item.returnNumber, // Store display number
          date: formatDate(item.createdAt),
          vendorName: vName,
          vendorPhone: vPhone,
          invoiceNumber: item.originalPurchaseInvoiceNumber,
          amount: isNaN(amount) ? 0 : amount,
          type: type
        };
      });


      // Collect items that need hydration (Unknown Vendor)
      const hydratedReturns = [...transformed];
      const itemsToHydrate = transformed
        .map((item, index) => ({ item, index, vendorId: response.data[index].vendorId }))
        .filter(x => x.item.vendorName === 'Unknown Vendor' && x.vendorId);

      // Set initial returns first so user sees something quickly
      setReturns(transformed);

      // Then hydrate in the background and update again
      if (itemsToHydrate.length > 0) {
        // Group indices by vendorId to avoid duplicate API calls
        const vendorsToFetch = itemsToHydrate.reduce((acc, { index, vendorId }) => {
          if (!acc[vendorId]) acc[vendorId] = [];
          acc[vendorId].push(index);
          return acc;
        }, {} as Record<string, number[]>);

        Promise.all(Object.entries(vendorsToFetch).map(async ([vendorId, indices]) => {
          try {
            const vendorData = await fetchVendorById(vendorId);
            if (vendorData?.vendorDetails?.vendorName) {
              indices.forEach(idx => {
                hydratedReturns[idx] = {
                  ...hydratedReturns[idx],
                  vendorName: vendorData.vendorDetails.vendorName,
                  vendorPhone: vendorData.vendorDetails.contactNumber || hydratedReturns[idx].vendorPhone
                };
              });
            }
          } catch (err) {
            console.error(`Failed to hydrate vendor for ID ${vendorId}:`, err);
          }
        })).then(() => {
          setReturns([...hydratedReturns]);
        });
      }

      const summaryData = response.summary || {};
      setSummary({
        totalReturnValue: typeof summaryData.totalReturnValue === 'string' ? parseFloat(summaryData.totalReturnValue) : (summaryData.totalReturnValue || 0),
        amountRefunded: typeof summaryData.amountRefunded === 'string' ? parseFloat(summaryData.amountRefunded) : (summaryData.amountRefunded || 0),
        balanceDue: typeof summaryData.balanceDueFromVendor === 'string' ? parseFloat(summaryData.balanceDueFromVendor) : (summaryData.balanceDueFromVendor || 0)
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch purchase returns');
    } finally {
      setIsLoading(false);
    }
  }, []);


  useEffect(() => {
    if (isInitialized) {
      loadPurchaseReturns();
    }
  }, [isInitialized, loadPurchaseReturns]);

  // Transform API invoice to BillDetails format
  const transformInvoiceToBillDetails = (invoice: PurchaseInvoiceApiResponse): BillDetails => {
    // Transform items
    const items: InvoiceItem[] = (invoice.items || []).map((item, index) => {
      // Find the best candidate for productId (must be a UUID)
      const productId = item.productId || item.product?.id || item.proId || '';

      return {
        id: item.id || String(index + 1),
        productId: productId,
        productCode: item.product?.productCode || '',
        productName: item.itemName || '',
        barcode: item.barcode || '',
        originalQty: typeof item.quantity === 'string' ? parseFloat(item.quantity) : (item.quantity || 0),
        returnQuantity: 0,
        sRate: typeof item.purchaseRate === 'string' ? parseFloat(item.purchaseRate) : (item.purchaseRate || (typeof item.rate === 'string' ? parseFloat(item.rate) : (item.rate || 0))),
        rate: typeof item.rate === 'string' ? parseFloat(item.rate) : (item.rate || 0),
        reason: '',
        maxReturnQty: Number(item.remainingReturnableQuantity ?? item.quantity ?? 0),
      };
    });




    // Calculate total quantity
    const totalQuantity = items.reduce((sum, item) => sum + item.originalQty, 0);

    return {
      date: formatDate(invoice.invoiceDate),
      invoiceNumber: invoice.invoiceNumber,
      invoiceId: invoice.id,
      vendorId: invoice.vendorId,
      vendorCode: invoice.vendorCode,
      vendorName: invoice.vendorName && invoice.vendorName !== 'Unknown Vendor' ? invoice.vendorName : (invoice.vendor?.vendorName || 'Unknown Vendor'),
      vendorPhone: invoice.vendorPhone && invoice.vendorPhone !== 'N/A' ? invoice.vendorPhone : (invoice.vendor?.contactNumber || ''),
      vendorAddress: String(invoice.vendor?.address || ''),
      vendorGstin: String(invoice.vendor?.gstin || ''),
      quantity: totalQuantity,
      amount: typeof invoice.totalAmount === 'string' ? parseFloat(invoice.totalAmount) : (invoice.totalAmount || 0),
      items,
    };
  };


  const handleSearch = async (invoice: PurchaseInvoiceApiResponse) => {
    try {
      setIsSearching(true);
      setError(null);
      const billDetails = transformInvoiceToBillDetails(invoice);
      setFoundBill(billDetails);
      setSearchQuery(invoice.invoiceNumber);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error loading invoice details');
      setFoundBill(null);
    } finally {
      setIsSearching(false);
    }
  };

  // Search logic is now handled within SearchForm component for dropdown results


  const handleSearchTypeChange = (type: 'invoice' | 'barcode') => {
    setSelectedSearchType(type);
  };

  const handleCreateReturn = () => {
    setIsCreateReturnPopupOpen(true);
  };

  const handleClosePopup = () => {
    setIsCreateReturnPopupOpen(false);
  };

  const handleSaveReturn = () => {
    loadPurchaseReturns(); // Refresh list
    setIsCreateReturnPopupOpen(false);
    setFoundBill(null);
    setSearchQuery('');
  };


  const handleEdit = (id: string) => {
    setReturnToUpdate(id);
    setIsUpdateReturnPopupOpen(true);
  };


  const handleDelete = (record: PurchaseReturnRecord) => {
    setReturnToDelete({ id: record.id, number: record.returnNumber });
    setIsDeletePopupOpen(true);
  };

  const confirmDelete = async () => {
    if (!returnToDelete) return;

    try {
      setIsDeleting(true);
      setError(null);
      await deletePurchaseReturn(returnToDelete.id);
      await loadPurchaseReturns(); // Refresh the list
      setIsDeletePopupOpen(false);
      setReturnToDelete(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete purchase return');
    } finally {
      setIsDeleting(false);
    }
  };

  // Helper function to get logo data URL
  const getLogoDataUrl = (logoBase64?: string): string | undefined => {
    if (!logoBase64) return undefined;
    if (logoBase64.startsWith("data:")) return logoBase64;
    return `data:image/png;base64,${logoBase64}`;
  };

  // Helper function to get visible columns from settings
  const getVisibleColumns = (): string[] => {
    if (invoiceSettings?.invoicePrintTableColumns) {
      const printColumns = Object.keys(invoiceSettings.invoicePrintTableColumns).filter(
        (key) => (invoiceSettings.invoicePrintTableColumns as Record<string, boolean>)[key]
      );
      if (printColumns.length > 0) {
        return printColumns;
      }
    }
    return ["itemName", "qty", "rate", "totalAmount"];
  };

  const handlePrint = async (id: string) => {
    try {
      setPrintingId(id);
      setError(null);
      // Fetch the full return details
      const returnDetails = await fetchPurchaseReturnById(id);

      // Fetch vendor details if available
      let vendorName = returnDetails.vendorName || returnDetails.vendor?.vendorName || 'Unknown Vendor';
      let vendorPhone = returnDetails.vendorPhone || returnDetails.vendor?.contactNumber || '';
      let vendorAddress = String(returnDetails.vendor?.address || '');
      let vendorGstin = String(returnDetails.vendor?.gstin || '');

      if (returnDetails.vendorId && !vendorGstin) {
        try {
          const vendorData = await fetchVendorById(returnDetails.vendorId);
          // Try to find data in common locations
          const vendorObj = vendorData?.vendorDetails || vendorData;
          if (vendorObj) {
            vendorName = String(vendorObj.vendorName || vendorName);
            vendorPhone = String(vendorObj.contactNumber || vendorPhone);
            vendorAddress = String(vendorObj.address || vendorAddress || '');
            vendorGstin = String(vendorObj.gstin || vendorGstin || '');
          }
        } catch (err) {
          console.error('Failed to fetch vendor details for print:', err);
        }
      }

      // Prepare print items using purchasePrice from product and gstRate for tax
      const printItems = (returnDetails.items || []).map(item => {
        const purchasePrice = parseFloat(String(item.product?.purchasePrice || item.purchaseRate || item.rate || 0));
        const purchaseRate = parseFloat(String(item.purchaseRate || item.rate || 0));
        const qty = parseFloat(String(item.returnQuantity || 0));
        const gstRate = parseFloat(String(item.product?.gstRate || item.taxPercent || 0));
        const amount = qty * purchaseRate; // actual return amount based on invoice rate
        const discountAmt = Math.max(0, purchasePrice - purchaseRate) * qty;
        return {
          itemName: item.itemName,
          quantity: qty,
          rate: purchasePrice,       // shown in "Rate" column (standard purchase price)
          sRate: purchaseRate,        // shown in "P.Rate" column (actual invoice rate)
          amount,
          hsnCode: item.hsnCode,
          taxPercent: gstRate,
          mrp: item.mrp,
          discountAmount: discountAmt,
          discountPct: 0,
        };
      });

      const subTotal = printItems.reduce((sum, item) => sum + item.amount, 0);
      // Tax is extracted from purchaseRate (already included), not added on top
      const totalAmount = subTotal;

      // Get template from settings
      const template = (invoiceSettings?.invoiceTemplate || 'template1') as 'template0' | 'template1' | 'template2';

      // Build invoice props for printing
      const invoiceProps = {
        // Company information from settings
        ...(invoiceSettings?.saleInvoiceShowCompanyName &&
          invoiceSettings?.saleInvoicePrintCompanyName && {
          companyName: invoiceSettings.saleInvoicePrintCompanyName,
        }),
        ...(invoiceSettings?.saleInvoiceShowCompanyLogo &&
          invoiceSettings?.saleInvoicePrintCompanyLogo && {
          companyLogo: getLogoDataUrl(invoiceSettings.saleInvoicePrintCompanyLogo),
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
          orientation: printSettings.printOrientation as 'portrait' | 'landscape',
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

        // Document title
        documentTitle: "PURCHASE RETURN",

        // Return details
        invoiceNumber: returnDetails.returnNumber,
        invoiceDate: returnDetails.returnDate,

        // Vendor as customer
        customerName: vendorName,
        customerPhone: vendorPhone,
        customerAddress: vendorAddress,
        customerGstin: vendorGstin,

        // Items
        items: printItems,

        // Totals
        subTotal,
        total: totalAmount,
        totalInWords: numberToWords(totalAmount),
        paymentMade: returnDetails.paidAmount || 0,
        balanceDue: returnDetails.balanceAmount || totalAmount,

        // Tax calculated from product gstRate (CGST = SGST = gstRate / 2)
        cgstAmount: 0,
        sgstAmount: 0,
        igstAmount: 0,
        gstPercent: printItems[0]?.taxPercent || 0,
        isTaxInclusive: false,

        remarks: `Original Invoice: ${returnDetails.originalPurchaseInvoiceNumber}`,
      };

      // Print the invoice
      printSaleInvoice(template, invoiceProps);

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to print purchase return');
      console.error('Failed to print purchase return:', err);
    } finally {
      setPrintingId(null);
    }
  };

  const handleExport = async (params: ExportParams) => {
    try {
      setExportLoading(true);

      const response = await fetchPurchaseReturns({
        dateFilter: 'custom',
        startDate: params.startDate,
        endDate: params.endDate,
      });

      const exportRows = response.data.map((item: PurchaseReturnListItem) => {
        const returnType: ReturnType = item.paymentMethods?.includes('replacement') ? 'replacement' : 'refund';
        const amount = typeof item.totalAmount === 'string' ? parseFloat(item.totalAmount) : (item.totalAmount || 0);
        const vendorName = item.vendorName && item.vendorName !== 'Unknown Vendor' ? item.vendorName : (item.vendor?.vendorName || 'Unknown Vendor');
        const vendorPhone = item.vendorPhone && item.vendorPhone !== 'N/A' ? item.vendorPhone : (item.vendor?.contactNumber || 'N/A');

        return {
          date: formatDate(item.createdAt),
          returnId: item.returnNumber,
          vendor: `${vendorName} (${vendorPhone})`,
          invoiceNumber: item.originalPurchaseInvoiceNumber,
          returnAmount: `₹ ${new Intl.NumberFormat('en-IN', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }).format(isNaN(amount) ? 0 : amount)}`,
          status: returnType === 'replacement' ? 'Replacement' : 'Refund',
        };
      });

      const storeInfo = JSON.parse(localStorage.getItem('store') || '{}');
      const storeName = storeInfo.storeName || 'Koduvali Furniture';

      const formatDateRangeValue = (dateStr: string | undefined) => {
        if (!dateStr) return 'N/A';
        const [year, month, day] = dateStr.split('-');
        return `${day}/${month}/${year}`;
      };

      const totalReturnAmount = exportRows.reduce((sum, row) => {
        const normalized = String(row.returnAmount).replace('₹', '').replace(/,/g, '').trim();
        const value = Number(normalized);
        return sum + (isNaN(value) ? 0 : value);
      }, 0);

      const exportData: ExportData = {
        storeName,
        dateRange: `${formatDateRangeValue(params.startDate)} to ${formatDateRangeValue(params.endDate)}`,
        summary: [
          {
            label: 'Total Returns',
            value: exportRows.length.toString(),
          },
          {
            label: 'Total Return Amount',
            value: `₹ ${new Intl.NumberFormat('en-IN', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            }).format(totalReturnAmount)}`,
          },
          {
            label: 'Amount Refunded',
            value: `₹ ${new Intl.NumberFormat('en-IN', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            }).format(response.summary?.amountRefunded || 0)}`,
          },
          {
            label: 'Balance Due',
            value: `₹ ${new Intl.NumberFormat('en-IN', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            }).format(response.summary?.balanceDueFromVendor || 0)}`,
          },
        ],
        columns: [
          { key: 'date', label: 'Date & Time' },
          { key: 'returnId', label: 'Return ID' },
          { key: 'vendor', label: 'Vendor Details' },
          { key: 'invoiceNumber', label: 'Original Invoice #' },
          { key: 'returnAmount', label: 'Return Amount' },
          { key: 'status', label: 'Status' },
        ],
        rows: exportRows,
      };

      const filename = `Purchase_Return_Report_${params.startDate}_to_${params.endDate}`;

      if (params.fileType === 'pdf') {
        generatePDF(exportData, filename, 'Purchase Return Report');
      } else if (params.fileType === 'xls') {
        generateXLS(exportData, filename);
      } else {
        generateCSV(exportData, filename);
      }

      setShowExportModal(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export purchase return report');
    } finally {
      setExportLoading(false);
    }
  };






  return (
    <DashboardLayout>
      <DashboardHeader />

      <div className="flex flex-col">
        {/* Page Title Section */}
        <div className="flex flex-col mb-6">
          <div className="flex flex-row items-center justify-between mt-4">
            <h1 className="text-[#1E293B] font-bold text-2xl leading-6 -tracking-[0.48px]">
              Purchase Return
            </h1>
            <button
              onClick={() => {
                setFoundBill(null);
                setSearchQuery('');
                setIsCreateReturnPopupOpen(true);
              }}
              className="flex justify-center items-center px-6 py-3 bg-[#4F46E5] rounded-[14px] hover:bg-[#4338CA] transition-colors"
            >
              <span className="text-white font-semibold text-base leading-5">
                + Create Return
              </span>
            </button>
          </div>
        </div>

        {/* Main Body Container */}
        <div className="flex flex-col gap-6 pr-[28px]">
          {/* Search Form Section */}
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
            {isSearching && (
              <div className="mt-4 text-sm text-[#9CA3AF]">Searching...</div>
            )}
            {error && !isSearching && !isLoading && (
              <div className="mt-4 text-sm text-red-600">{error}</div>
            )}
          </div>

          {/* Return Dashboard Heading */}
          <div className="flex flex-col mb-0">
            <h2
              className="text-[#1E293B]"
              style={{
                fontFamily: 'DM Sans',
                fontWeight: 600,
                fontStyle: 'normal',
                fontSize: '20px',
                lineHeight: '24px',
                letterSpacing: '-0.02em',
              }}
            >
              Return Dashboard
            </h2>
          </div>

          {/* Summary Cards */}
          <div className="flex flex-row gap-6 flex-none flex-wrap">
            <PurchaseReturnSummaryCards
              totalReturnValue={summary.totalReturnValue}
              amountRefunded={summary.amountRefunded}
              balanceDue={summary.balanceDue}
            />
          </div>

          {/* Returns Table */}
          <div className="bg-white rounded-2xl border border-[#EEF0F4] py-6 flex-none">
            {isLoading ? (
              <div className="flex items-center justify-center py-10">
                <Loader2 className="w-8 h-8 animate-spin text-[#4F46E5]" />
              </div>
            ) : returns.length > 0 ? (
              <PurchaseReturnsTable
                returns={returns}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onPrint={handlePrint}
                printingId={printingId}
                onExportClick={() => setShowExportModal(true)}
              />
            ) : (
              <div className="text-center py-10 text-gray-400">No returns found</div>
            )}
          </div>

        </div>
      </div>
      {isCreateReturnPopupOpen && (
        <CreateReturnPopup
          bill={foundBill || undefined}
          onClose={handleClosePopup}
          onSave={handleSaveReturn}
        />
      )}
      {isDeletePopupOpen && returnToDelete && (
        <DeleteConfirmationPopup
          id={returnToDelete.number}
          onClose={() => setIsDeletePopupOpen(false)}
          onConfirm={confirmDelete}
          isDeleting={isDeleting}
        />
      )}
      {isUpdateReturnPopupOpen && returnToUpdate && (
        <UpdateReturnPopup
          returnId={returnToUpdate}
          onClose={() => setIsUpdateReturnPopupOpen(false)}
          onSave={() => loadPurchaseReturns()}
        />
      )}
      <ExportModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        onExport={handleExport}
        loading={exportLoading}
      />
    </DashboardLayout>


  );
}
