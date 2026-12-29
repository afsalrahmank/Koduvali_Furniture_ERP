'use client';

import React, { useMemo, useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams, usePathname, useRouter } from 'next/navigation';
import DashboardLayout from '@/app/dashboard/components/DashboardLayout';
import DashboardHeader from '@/app/dashboard/components/DashboardHeader';
import { CustomDateModal, ReportSearchActions, ExportModal, type ExportParams } from '@/app/dashboard/reports/components';
import { generateCSV, generateXLS, generatePDF, type ExportData } from '@/app/dashboard/reports/utils/exportUtils';
import { PurchaseInvoiceSummaryCards, PurchaseInvoiceTable, PurchaseInvoiceFilters, PURCHASE_GRID_TEMPLATE, type PurchaseInvoiceFiltersType } from './components';
import type { PurchaseInvoiceRecord, PurchaseInvoiceSummaryCard } from './types/purchaseInvoiceTypes';
import { fetchPurchaseInvoices, fetchPurchaseInvoiceById, type PurchaseInvoiceApiResponse, type PurchaseInvoiceSummary } from './services/purchaseInvoiceApi';
import { fetchVendors } from '../../vendors/services/vendorApi';
import { useAuthContext } from '@/context/AuthContext';
import { useSettingsContext } from '../../settings/context/SettingsContext';
import { printSaleInvoice } from '../../sale/new/utils/printInvoice';

import { SimplePagination } from '@/app/dashboard/sale/invoice/components/SimplePagination';
import { getPurchaseListDateBasis, setPurchaseListDateBasis, type PurchaseListDateBasis } from '@/lib/purchaseListPrefs';

const periodFilters = [
  { label: 'Today', value: 'today' },
  { label: 'Yesterday', value: 'yesterday' },
  { label: 'This week', value: 'this_week' },
  { label: 'This month', value: 'this_month' },
  { label: 'This year', value: 'this_year' },
  { label: 'All', value: 'all' },
  { label: 'Custom', value: 'custom' },
];


export default function PurchaseInvoiceListPage() {
  return (
    <Suspense fallback={
      <DashboardLayout>
        <DashboardHeader />
        <div className="flex flex-col gap-6 items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#4F46E5]"></div>
        </div>
      </DashboardLayout>
    }>
      <PurchaseInvoiceListContent />
    </Suspense>
  );
}

function PurchaseInvoiceListContent() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  const { isInitialized } = useAuthContext();
  const { invoiceSettings, printSettings } = useSettingsContext();
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<PurchaseInvoiceFiltersType>(() => {
    const f: PurchaseInvoiceFiltersType = {};
    const status = searchParams.get('status');
    const paymentStatus = searchParams.get('paymentStatus');
    if (status) f.status = status;
    if (paymentStatus) f.paymentStatus = paymentStatus;
    if (searchParams.get('vendorId')) f.vendorId = searchParams.get('vendorId')!;
    if (searchParams.get('startDate')) f.startDate = searchParams.get('startDate')!;
    if (searchParams.get('endDate')) f.endDate = searchParams.get('endDate')!;
    return f;
  });
  const [currentPage, setCurrentPage] = useState(Number(searchParams.get('page')) || 1);
  const [invoices, setInvoices] = useState<PurchaseInvoiceApiResponse[]>([]);
  const [summary, setSummary] = useState<PurchaseInvoiceSummary | null>(null);
  const [itemsPerPage, setItemsPerPage] = useState(Number(searchParams.get('limit')) || 10);

  const [sortBy, setSortBy] = useState<string | undefined>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc' | undefined>('desc');
  // Settings → Purchase Options decides whether the list follows the bill date or the entry date.
  const [dateBasis, setDateBasis] = useState<PurchaseListDateBasis>('purchase');
  const dateSortKey = dateBasis === 'entry' ? 'createdAt' : 'date';
  useEffect(() => {
    const basis = getPurchaseListDateBasis();
    setDateBasis(basis);
    if (basis === 'entry') setSortBy((s) => (s === 'date' ? 'createdAt' : s));
  }, []);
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
  });

  const [selectedPeriod, setSelectedPeriod] = useState(searchParams.get('period') || 'all');
  const [startDate, setStartDate] = useState(searchParams.get('startDate') || '');
  const [endDate, setEndDate] = useState(searchParams.get('endDate') || '');
  const [showCustomDateModal, setShowCustomDateModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);
  const [printingInvoiceId, setPrintingInvoiceId] = useState<string | null>(null);

  // Calculate dates from period filter
  const calculateDatesFromPeriod = useCallback(
    (period: string): { startDate: string; endDate: string } => {
      if (period === 'custom') {
        return { startDate: startDate || filters.startDate || '', endDate: endDate || filters.endDate || '' };
      }
      if (period === 'all') {
        return { startDate: '', endDate: '' };
      }

      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      let start = new Date(today);
      let end = new Date(today);

      switch (period) {
        case 'today':
          start = new Date(today);
          end = new Date();
          break;
        case 'yesterday':
          start.setDate(today.getDate() - 1);
          end.setDate(today.getDate() - 1);
          break;
        case 'this_week':
          const day = today.getDay();
          const diff = today.getDate() - day + (day === 0 ? -6 : 1);
          start = new Date(today.getFullYear(), today.getMonth(), diff);
          end = new Date();
          break;
        case 'this_month':
          start = new Date(today.getFullYear(), today.getMonth(), 1);
          end = new Date();
          break;
        case 'this_year':
          start = new Date(today.getFullYear(), 0, 1);
          end = new Date();
          break;
        default:
          start = new Date(today.getFullYear(), today.getMonth(), 1);
          end = new Date();
      }

      const formatDate = (date: Date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
      };

      return {
        startDate: formatDate(start),
        endDate: formatDate(end),
      };
    },
    [startDate, endDate, filters.startDate, filters.endDate]
  );




  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [vendors, setVendors] = useState<Array<{ id: string; vendorName: string; vendorCode: string }>>([]);

  // Fetch invoices with filters and pagination
  const loadInvoices = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Get dates from period filter
      const periodDates = calculateDatesFromPeriod(selectedPeriod);
      const finalStartDate = periodDates.startDate || filters.startDate;
      const finalEndDate = periodDates.endDate || filters.endDate;

      // Format dates as ISO date strings (YYYY-MM-DD)
      const startDateFormatted = finalStartDate
        ? new Date(finalStartDate).toISOString().split('T')[0]
        : undefined;
      const endDateFormatted = finalEndDate
        ? new Date(finalEndDate).toISOString().split('T')[0]
        : undefined;

      const response = await fetchPurchaseInvoices({
        search: searchQuery || undefined,
        status: filters.status,
        paymentStatus: filters.paymentStatus,
        vendorId: filters.vendorId,
        dateField: dateBasis === 'entry' ? 'createdAt' : 'purchaseDate',
        startDate: startDateFormatted,
        endDate: endDateFormatted,
        page: currentPage,
        limit: itemsPerPage,
        sortBy,
        sortOrder,
      });
      // Safely handle cases where the API might not return
      // pagination metadata as expected
      const safeData = Array.isArray(response.data) ? response.data : [];
      const safePagination = response.pagination ?? {
        page: currentPage,
        limit: itemsPerPage,
        total: safeData.length,
        totalPages: Math.ceil(safeData.length / itemsPerPage) || 1,
      };



      setInvoices(safeData);
      setPagination(safePagination);
      if (response.summary) {
        setSummary(response.summary);
      }
    } catch (err) {

      console.error('Error fetching purchase invoices:', err);
      setError(err instanceof Error ? err.message : 'Failed to load invoices');
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, filters, currentPage, itemsPerPage, sortBy, sortOrder, calculateDatesFromPeriod, selectedPeriod, dateBasis]);

  const handleSort = (key: string, order: 'asc' | 'desc') => {
    setSortBy(key);
    setSortOrder(order);
    setCurrentPage(1);
  };

  const handleRowsPerPageChange = (rows: number) => {
    setItemsPerPage(rows);
    setCurrentPage(1);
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
      const exportStartDate = params.startDate;
      const exportEndDate = params.endDate;

      // If no dates from params, use current period dates
      const periodDates = calculateDatesFromPeriod(selectedPeriod);
      const finalStartDate = exportStartDate || periodDates.startDate;
      const finalEndDate = exportEndDate || periodDates.endDate;

      // Format dates as ISO date strings (YYYY-MM-DD)
      const startDateFormatted = finalStartDate
        ? new Date(finalStartDate).toISOString().split('T')[0]
        : undefined;
      const endDateFormatted = finalEndDate
        ? new Date(finalEndDate).toISOString().split('T')[0]
        : undefined;

      // Fetch all invoices matching filters (use large limit to get all data)
      const exportResponse = await fetchPurchaseInvoices({
        search: searchQuery || undefined,
        status: filters.status,
        paymentStatus: filters.paymentStatus,
        vendorId: filters.vendorId,
        dateField: dateBasis === 'entry' ? 'createdAt' : 'purchaseDate',
        startDate: startDateFormatted,
        endDate: endDateFormatted,
        page: 1,
        limit: pagination.total || 1000,
      });

      // Get store info from localStorage
      const storeInfo = JSON.parse(localStorage.getItem('store') || '{}');
      const storeName = storeInfo.storeName || 'Koduvali Furniture';

      // Format date helper
      const formatDateStr = (dateStr: string | undefined) => {
        if (!dateStr) return 'N/A';
        const [year, month, day] = dateStr.split('-');
        return `${day}/${month}/${year}`;
      };

      // Build export data
      const exportData: ExportData = {
        storeName,
        dateRange: `${formatDateStr(finalStartDate)} to ${formatDateStr(finalEndDate)}`,
        summary: exportResponse.summary ? [
          { label: 'Total Purchase', value: `₹ ${exportResponse.summary.totalPurchaseAmount.toLocaleString('en-IN')}` },
          { label: 'Paid Amount', value: `₹ ${exportResponse.summary.totalPaidAmount.toLocaleString('en-IN')}` },
          { label: 'Unpaid Amount', value: `₹ ${exportResponse.summary.totalBalanceAmount.toLocaleString('en-IN')}` },
        ] : [],
        columns: [
          { key: 'date', label: 'Date' },
          { key: 'billNumber', label: 'Bill Number' },
          { key: 'vendor', label: 'Vendor' },
          { key: 'paymentStatus', label: 'Payment Status' },
          { key: 'total', label: 'Total' },
          { key: 'balanceDue', label: 'Balance Due' },
        ],
        rows: exportResponse.data.map(invoice => ({
          date: new Date(dateBasis === 'entry' && invoice.createdAt ? invoice.createdAt : invoice.purchaseDate || invoice.invoiceDate).toLocaleDateString('en-GB'),
          billNumber: invoice.invoiceNumber,
          vendor: invoice.vendor?.vendorName || 'N/A',
          paymentStatus: invoice.paymentStatus,
          total: `₹ ${parseFloat(String(invoice.totalAmount)).toLocaleString('en-IN')}`,
          balanceDue: `₹ ${parseFloat(String(invoice.balanceAmount)).toLocaleString('en-IN')}`,
        }))
      };

      if (params.fileType === 'csv') generateCSV(exportData, 'purchase_invoices');
      else if (params.fileType === 'xls') generateXLS(exportData, 'purchase_invoices');
      else if (params.fileType === 'pdf') generatePDF(exportData, 'purchase_invoices', 'Purchase Invoice Report');

      setShowExportModal(false);
    } catch (err) {
      console.error('Error exporting purchase invoices:', err);
      setError(err instanceof Error ? err.message : 'Failed to export invoices');
    } finally {
      setExportLoading(false);
    }
  };

  const handlePrint = async (invoiceId: string) => {
    try {
      setPrintingInvoiceId(invoiceId);
      setError(null);

      const invoice = await fetchPurchaseInvoiceById(invoiceId);

      // Helper for logo
      const getLogoDataUrl = (logoBase64?: string | null): string => {
        if (!logoBase64) return '';
        if (logoBase64.startsWith('data:')) return logoBase64;
        return `data:image/png;base64,${logoBase64}`;
      };

      // Map to InvoiceTemplateProps
      const props = {
        companyName: invoiceSettings?.saleInvoicePrintCompanyName || printSettings?.printCompanyName || '',
        companyAddress: invoiceSettings?.saleInvoicePrintCompanyAddress || printSettings?.printCompanyAddress || '',
        companyGstin: invoiceSettings?.saleInvoicePrintCompanyGstNumber || printSettings?.printCompanyGstNumber || '',
        companyLogo: getLogoDataUrl(invoiceSettings?.saleInvoicePrintCompanyLogo || printSettings?.printCompanyLogo),
        companyPhone: invoiceSettings?.saleInvoicePrintCompanyPhone || printSettings?.printCompanyPhone || '',

        documentTitle: 'PURCHASE INVOICE',
        invoiceNumber: invoice.invoiceNumber,
        invoiceDate: invoice.purchaseDate || invoice.invoiceDate,

        customerName: invoice.vendor?.vendorName || '',
        customerPhone: invoice.vendor?.contactNumber || '',
        salesmanName: invoice.salesmanName || invoice.salesman?.salesmanName || '',

        items: (invoice.items || []).map((item) => ({
          itemName: item.itemName || 'N/A',
          quantity: Number(item.quantity) || 0,
          rate: Number(item.rate) || 0,
          amount: Number(item.purchaseAmount) || (Number(item.rate) * Number(item.quantity)) || 0,
          hsnCode: item.hsnCode || '',
          unit: item.unit || 'Pcs.',
          mrp: Number(item.mrp) || 0,
          sRate: Number(item.purchaseRate) || Number(item.rate) || 0,
          discountPct: Number(item.discountPercent) || 0,
          discountAmount: Number(item.discountAmount) || 0,
          taxPercent: Number(item.taxPercent) || 0,
        })),

        subTotal: Number(invoice.totalAmount) - Number(invoice.afterTaxAdjustment) - Number(invoice.afterTaxAddition) + Number(invoice.afterTaxDiscount1Amount) + Number(invoice.afterTaxDiscount2Amount),
        adjustment: Number(invoice.afterTaxAdjustment || 0),
        total: Number(invoice.totalAmount),
        paymentMade: Number(invoice.paidAmount),
        balanceDue: Number(invoice.balanceAmount),
        visibleColumns: (invoiceSettings?.salesInvoiceItemColumnVisibility?.columnVisibility ? Object.keys(invoiceSettings.salesInvoiceItemColumnVisibility.columnVisibility).filter(key => invoiceSettings.salesInvoiceItemColumnVisibility?.columnVisibility?.[key]) : ['barcode', 'hsnCode', 'mrp', 'discount', 'tax']),
      };

      // Use template4 as per purchase/new logic
      printSaleInvoice('template4', props);
    } catch (err) {
      console.error('Error printing purchase invoice:', err);
      setError(err instanceof Error ? err.message : 'Failed to print invoice');
    } finally {
      setPrintingInvoiceId(null);
    }
  };

  const handlePeriodChange = (period: string) => {
    if (period === 'custom') {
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
    setSelectedPeriod('custom');
    setFilters((prev) => ({
      ...prev,
      startDate: customStartDate,
      endDate: customEndDate,
    }));
    setCurrentPage(1);
  };


  // Sync state to URL
  useEffect(() => {
    const params = new URLSearchParams();
    if (searchQuery) params.set('search', searchQuery);
    if (selectedPeriod !== 'all') params.set('period', selectedPeriod);
    if (currentPage > 1) params.set('page', currentPage.toString());
    if (itemsPerPage !== 10) params.set('limit', itemsPerPage.toString());

    if (filters.status) params.set('status', filters.status);
    if (filters.paymentStatus) params.set('paymentStatus', filters.paymentStatus);
    if (filters.vendorId) params.set('vendorId', filters.vendorId);
    if (filters.startDate) params.set('startDate', filters.startDate);
    if (filters.endDate) params.set('endDate', filters.endDate);

    const queryString = params.toString();
    const url = queryString ? `${pathname}?${queryString}` : pathname;

    router.replace(url, { scroll: false });
  }, [searchQuery, selectedPeriod, currentPage, itemsPerPage, filters, pathname, router]);


  // Fetch invoices when filters, search, or page changes
  useEffect(() => {
    if (!isInitialized) return;
    loadInvoices();
  }, [loadInvoices, isInitialized]);

  // Reset to page 1 when filters, search or period changes
  useEffect(() => {
    setCurrentPage(1);
  }, [filters, searchQuery, selectedPeriod]);

  // Update filters with period dates when period changes
  useEffect(() => {
    if (selectedPeriod !== 'custom') {
      const periodDates = calculateDatesFromPeriod(selectedPeriod);
      setFilters((prev) => ({
        ...prev,
        startDate: periodDates.startDate,
        endDate: periodDates.endDate,
      }));
    }
  }, [selectedPeriod, calculateDatesFromPeriod]);

  // Fetch vendors list for filter dropdown
  useEffect(() => {
    if (!isInitialized) return;

    const loadVendors = async () => {
      try {
        const response = await fetchVendors();
        setVendors(response.data.map(v => ({
          id: v.id,
          vendorName: v.vendorName,
          vendorCode: v.vendorCode,
        })));
      } catch (err) {
        console.error('Error fetching vendors:', err);
        // Don't show error to user, just log it - filter will work without vendor dropdown
      }
    };
    loadVendors();
  }, [isInitialized]);

  // Transform API data to table records
  const records: PurchaseInvoiceRecord[] = useMemo(() => {
    return invoices.map((invoice) => {
      const byEntry = dateBasis === 'entry' && invoice.createdAt;
      const invoiceDate = new Date(byEntry ? invoice.createdAt : invoice.purchaseDate || invoice.invoiceDate);
      const invoiceTime = new Date(byEntry ? invoice.createdAt : invoice.invoiceTime);

      return {
        id: invoice.id,
        date: invoiceDate.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
        time: invoiceTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }),
        billNumber: invoice.invoiceNumber,
        vendorName: invoice.vendor?.vendorName || 'Unknown Vendor',
        vendorPhone: invoice.vendor?.contactNumber || '-',
        paymentStatus: invoice.paymentStatus === 'paid' ? 'Paid' : invoice.paymentStatus === 'partial' ? 'Partial' : 'Unpaid',
        total: `₹ ${parseFloat(String(invoice.totalAmount)).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        balanceDue: `₹ ${parseFloat(String(invoice.balanceAmount)).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        salesmanName: invoice.salesmanName || '-',
        status: invoice.status,
      };
    });
  }, [invoices, dateBasis]);

  const handleDateBasisChange = (basis: PurchaseListDateBasis) => {
    setDateBasis(basis);
    setPurchaseListDateBasis(basis);
    setSortBy((s) => (s === 'date' || s === 'createdAt' ? (basis === 'entry' ? 'createdAt' : 'date') : s));
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    setFilters({});
  };

  const hasActiveFilters = Boolean(
    filters.status || filters.paymentStatus || filters.vendorId || filters.startDate || filters.endDate
  );

  // Calculate summary from API data (total totals) or fallback to current page only
  const summaryCards: PurchaseInvoiceSummaryCard[] = useMemo(() => {
    const totalPurchase = summary ? summary.totalPurchaseAmount : invoices.reduce((sum, inv) => sum + parseFloat(String(inv.totalAmount)), 0);
    const totalPaid = summary ? summary.totalPaidAmount : invoices.reduce((sum, inv) => sum + parseFloat(String(inv.paidAmount)), 0);
    const totalUnpaid = summary ? summary.totalBalanceAmount : invoices.reduce((sum, inv) => sum + parseFloat(String(inv.balanceAmount)), 0);

    return [

      {
        label: 'Total purchase amount',
        value: `₹ ${totalPurchase.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        icon: '/totalPurchaseAmount.svg',
        accent: '#EEF2FF',
        background: '#FFFFFF',
      },
      {
        label: 'Paid',
        value: `₹ ${totalPaid.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        icon: '/paidAmountIcon.svg',
        accent: 'rgba(16, 185, 129, 0.1)',
        background: 'rgba(16, 185, 129, 0.08)',
      },
      {
        label: 'Unpaid',
        value: `₹ ${totalUnpaid.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        icon: '/amountRefunded.svg',
        accent: 'rgba(239, 68, 68, 0.06)',
        background: 'rgba(239, 68, 68, 0.06)',
      },
    ];
  }, [invoices, summary]);

  return (
    <DashboardLayout>
      <DashboardHeader />
      <div className="flex flex-col gap-6 pb-10">
        {/* Title and Add Button */}
        <div className="sticky top-[80px] lg:top-[92px] z-10 bg-[#F6F7FB] flex flex-col gap-4 py-4 -mx-1 px-1">
          <div className="flex items-center justify-between">
            <h2 className="text-[26px] font-bold text-[#0F172A]">Purchase Invoice</h2>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                {periodFilters.map((period) => (
                  <button
                    key={period.value}
                    onClick={() => handlePeriodChange(period.value)}
                    className={`px-3 py-1 text-xs font-medium rounded-full transition-colors whitespace-nowrap ${selectedPeriod === period.value
                      ? 'bg-[#EEF2FF] text-[#4F46E5] border border-[#E0E7FF]'
                      : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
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
        <PurchaseInvoiceSummaryCards cards={summaryCards} />

        {/* Invoice Table Card */}
        <div className="mx-auto mt-[24px] mb-[48px] relative flex w-full max-w-[1180px] flex-col gap-[26px] rounded-2xl bg-white px-12 pb-8 pt-10 shadow-[0_10px_30px_rgba(15,23,42,0.05)]">
          {/* Pagination Controllers */}
          {pagination && (
            <SimplePagination
              currentPage={pagination.page}
              totalPages={pagination.totalPages}
              rowsPerPage={itemsPerPage}
              onPageChange={setCurrentPage}
              onRowsPerPageChange={handleRowsPerPageChange}
              hasNextPage={pagination.hasNextPage}
              hasPreviousPage={pagination.hasPreviousPage}
            />
          )}

          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-[#64748B]">List by</span>
            {([['purchase', 'Purchase date'], ['entry', 'Entry date']] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={dateBasis === key}
                onClick={() => handleDateBasisChange(key)}
                className={`h-9 rounded-full border px-4 font-semibold ${dateBasis === key ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5]' : 'border-[#E2E8F0] text-[#334155]'}`}
              >
                {label}
              </button>
            ))}
          </div>

          <ReportSearchActions
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            placeholder="Search by bill number, vendor name, phone or salesman"
            onFilterClick={() => setShowFilters((prev) => !prev)}
            onExportClick={handleExportClick}
            isFilterActive={hasActiveFilters || showFilters}
            showActionButton={true}
            actionButtonHref="/dashboard/purchase/new"
            actionButtonLabel="Add New Invoice"
          />


          {/* Filters */}
          {showFilters && (
            <PurchaseInvoiceFilters
              filters={filters}
              onFiltersChange={setFilters}
              onClear={handleClearFilters}
              vendors={vendors}
            />
          )}

          {/* Loading State */}
          {isLoading && (
            <div className="flex flex-col gap-6 overflow-x-auto">
              {/* Header */}
              <div
                className={`grid w-full items-center gap-6 text-[14px] font-medium text-[#94A3B8] tracking-[-0.02em] leading-[16px] ${PURCHASE_GRID_TEMPLATE}`}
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
                      className={`grid w-full items-center gap-6 ${PURCHASE_GRID_TEMPLATE}`}
                    >
                      {/* Date & Time */}
                      <div className="flex flex-col gap-[2px]">
                        <div className="h-4 w-20 rounded shimmer-effect" />
                        <div className="h-3 w-16 rounded shimmer-effect" />
                      </div>
                      {/* Bill number */}
                      <div className="flex flex-col gap-[2px]">
                        <div className="h-4 w-24 rounded shimmer-effect" />
                        <div className="h-5 w-16 rounded-full shimmer-effect" />
                      </div>
                      {/* Vendor Details */}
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
              <PurchaseInvoiceTable
                records={records}
                emptyMessage={
                  searchQuery || hasActiveFilters
                    ? 'No purchase invoices found matching your criteria.'
                    : 'No purchase invoices found.'
                }
                userRole="staff" // change to Padmin to see delete
                sortBy={sortBy}
                sortOrder={sortOrder}
                onSort={handleSort}
                dateSortKey={dateSortKey}
                dateLabel={dateBasis === 'entry' ? 'Entry Date' : 'Purchase Date'}
                onPrint={handlePrint}
                printingInvoiceId={printingInvoiceId}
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
    </DashboardLayout>
  );
}