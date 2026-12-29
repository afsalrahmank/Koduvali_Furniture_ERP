'use client';

import { DEMO_MODE } from '@/lib/demo/config';
import React, { useMemo, useState, useEffect, useCallback, Suspense } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import DashboardLayout from '@/app/dashboard/components/DashboardLayout';
import DashboardHeader from '@/app/dashboard/components/DashboardHeader';

import {
  ReportSummaryCards,
  ReportPaymentCards,
  ReportSearchActions,
  ReportTable,
  type ReportColumn,
  type ReportRecord,
  ExportModal,
  type ExportParams,
  CustomDateModal,
  FilterSelect,
  Pagination,
} from '@/app/dashboard/reports/components';
import { getSalesReport, type SalesReportResponse, type SalesReportRow } from './services/saleReportApi';
import { getFilterTypes, type FilterType } from '../services/reportFiltersApi';
import { useAuthContext } from '@/context/AuthContext';
import { generateCSV, generateXLS, generatePDF, type ExportData } from '../utils/exportUtils';

const tableColumns: ReportColumn[] = [
  { key: 'date', label: 'Date & Time', sortable: true, sortKey: 'date' },
  { key: 'referenceNumber', label: 'Sale Number', sortable: true, sortKey: 'invoiceNumber' },
  { key: 'party', label: 'Customer Details' },
  { key: 'transaction', label: 'Transaction' },
  { key: 'paymentType', label: 'Payment type' },
  { key: 'amount', label: 'Amount', sortable: true, sortKey: 'amount' },
  { key: 'balance', label: 'Balance Due', sortable: true, sortKey: 'balanceDue' },
  { key: 'status', label: 'Status' },
  { key: 'action', label: 'Action' },
];

interface FilterState {
  paymentMethod: string;
  transactionType: string;
  status: string;
  type: string;
  counterCode: string;
}

const periodFilters = [
  { label: 'Today', value: 'today' },
  { label: 'Yesterday', value: 'yesterday' },
  { label: 'This week', value: 'this_week' },
  { label: 'This month', value: 'this_month' },
  { label: 'This year', value: 'this_year' },
  { label: 'Custom', value: 'custom' },
];

function SaleReportPage() {
  const { isInitialized } = useAuthContext();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const shouldRestoreFromUrl = searchParams.get('keepState') === '1';
  const [searchQuery, setSearchQuery] = useState(shouldRestoreFromUrl ? (searchParams.get('q') ?? '') : '');
  const [selectedPeriod, setSelectedPeriod] = useState(shouldRestoreFromUrl ? (searchParams.get('period') ?? 'this_month') : 'this_month');
  const [startDate, setStartDate] = useState(shouldRestoreFromUrl ? (searchParams.get('startDate') ?? '') : '');
  const [endDate, setEndDate] = useState(shouldRestoreFromUrl ? (searchParams.get('endDate') ?? '') : '');
  const [billType, setBillType] = useState<'all' | 'b2b' | 'b2c'>('all');
  const [showFilters, setShowFilters] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reportData, setReportData] = useState<SalesReportResponse | null>(null);
  const [page, setPage] = useState(shouldRestoreFromUrl ? Math.max(1, Number(searchParams.get('page')) || 1) : 1);
  const [itemsPerPage, setItemsPerPage] = useState(shouldRestoreFromUrl ? Math.max(1, Number(searchParams.get('limit')) || 50) : 50);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showCustomDateModal, setShowCustomDateModal] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);
  const [filters, setFilters] = useState<FilterState>({
    paymentMethod: shouldRestoreFromUrl ? (searchParams.get('f_paymentMethod') ?? 'all') : 'all',
    transactionType: shouldRestoreFromUrl ? (searchParams.get('f_transactionType') ?? 'both') : 'both',
    status: shouldRestoreFromUrl ? (searchParams.get('f_status') ?? 'all') : 'all',
    type: shouldRestoreFromUrl ? (searchParams.get('f_type') ?? 'all') : 'all',
    counterCode: shouldRestoreFromUrl ? (searchParams.get('f_counterCode') ?? 'all') : 'all',
  });
  const [dynamicTypes, setDynamicTypes] = useState<FilterType[]>([]);
  const [sortBy, setSortBy] = useState<string | undefined>(shouldRestoreFromUrl ? (searchParams.get('sortBy') ?? 'date') : 'date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc' | undefined>(shouldRestoreFromUrl ? (searchParams.get('sortOrder') === 'asc' ? 'asc' : 'desc') : 'desc');

  // Staging filters that only update on "Apply"
  const [tempFilters, setTempFilters] = useState<FilterState>({ ...filters });

  useEffect(() => {
    const params = new URLSearchParams();
    if (searchQuery) params.set('q', searchQuery);
    if (selectedPeriod) params.set('period', selectedPeriod);
    if (startDate) params.set('startDate', startDate);
    if (endDate) params.set('endDate', endDate);
    if (page > 1) params.set('page', String(page));
    if (itemsPerPage !== 50) params.set('limit', String(itemsPerPage));
    if (sortBy) params.set('sortBy', sortBy);
    if (sortOrder) params.set('sortOrder', sortOrder);
    if (filters.paymentMethod && filters.paymentMethod !== 'all') params.set('f_paymentMethod', filters.paymentMethod);
    if (filters.transactionType && filters.transactionType !== 'both') params.set('f_transactionType', filters.transactionType);
    if (filters.status && filters.status !== 'all') params.set('f_status', filters.status);
    if (filters.type && filters.type !== 'all') params.set('f_type', filters.type);
    if (filters.counterCode && filters.counterCode !== 'all') params.set('f_counterCode', filters.counterCode);

    const nextQuery = params.toString();
    const currentQuery = searchParams.toString();
    if (nextQuery !== currentQuery) {
      router.replace(nextQuery ? `${pathname}?${nextQuery}` : pathname, { scroll: false });
    }
  }, [
    searchQuery,
    selectedPeriod,
    startDate,
    endDate,
    page,
    itemsPerPage,
    sortBy,
    sortOrder,
    filters,
    shouldRestoreFromUrl,
    pathname,
    router,
    searchParams,
  ]);

  // Debounced search query
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState(searchQuery);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 500);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchReport = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getSalesReport({
        dateFilter: selectedPeriod,
        startDate: selectedPeriod === 'custom' ? startDate : undefined,
        endDate: selectedPeriod === 'custom' ? endDate : undefined,
        paymentMethod: filters.paymentMethod === 'all' ? undefined : filters.paymentMethod,
        transactionType: filters.transactionType,
        billType: billType === 'all' ? undefined : billType,
        status: filters.status === 'all' ? undefined : filters.status,
        type: filters.type === 'all' ? undefined : filters.type,
        counterCode: filters.counterCode === 'all' ? undefined : filters.counterCode,
        search: debouncedSearchQuery,
        page,
        limit: itemsPerPage,
        sortBy,
        sortOrder,
      });
      setReportData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred while fetching report data');
    } finally {
      setLoading(false);
    }
  }, [selectedPeriod, startDate, endDate, filters, billType, debouncedSearchQuery, page, itemsPerPage, sortBy, sortOrder]);

  useEffect(() => {
    if (isInitialized) {
      const fetchTypes = async () => {
        try {
          const data = await getFilterTypes();
          setDynamicTypes(data.types);
        } catch (err) {
          console.error('Error fetching filter types:', err);
        }
      };
      fetchTypes();
      fetchReport();
    }
  }, [fetchReport, isInitialized]);

  const handleFilterChange = (key: keyof FilterState, value: string) => {
    setTempFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleRowsPerPageChange = (rows: number) => {
    setItemsPerPage(rows);
    setPage(1);
  };

  const handleApplyFilters = () => {
    setPage(1);
    setFilters({ ...tempFilters });
  };

  const handleSort = (key: string, order: 'asc' | 'desc') => {
    setSortBy(key);
    setSortOrder(order);
    setPage(1);
  };

  const dashboardSummary = useMemo(() => {
    if (!reportData) return [];
    const d = reportData.dashboard;
    return [
      {
        label: 'Total Sale Amount',
        value: `₹ ${new Intl.NumberFormat('en-IN').format(d.total)}`,
        icon: '/totalPurchaseAmount.svg',
        accent: '#EEF2FF',
        background: '#FFFFFF',
      },
      {
        label: 'Paid Amount',
        value: `₹ ${new Intl.NumberFormat('en-IN').format(d.paidAmount)}`,
        icon: '/paidAmountIcon.svg',
        accent: 'rgba(16, 185, 129, 0.1)',
        background: 'rgba(16, 185, 129, 0.08)',
      },
      {
        label: 'Unpaid Amount',
        value: `₹ ${new Intl.NumberFormat('en-IN').format(d.unpaidAmount)}`,
        icon: '/amountRefunded.svg',
        accent: 'rgba(239, 68, 68, 0.06)',
        background: 'rgba(239, 68, 68, 0.06)',
      },
    ];
  }, [reportData]);

  const dashboardPayments = useMemo(() => {
    if (!reportData) return [];
    const d = reportData.dashboard;
    return [
      {
        label: 'Cash Collection',
        value: `₹ ${new Intl.NumberFormat('en-IN').format(d.cash.amount)}`,
        subtext: `from ${d.cash.count} customers`,
        icon: '/cashPaymentIcon.svg',
        accent: '#EEF2FF',
        background: '#FFFFFF',
      },
      {
        label: 'Card Collection',
        value: `₹ ${new Intl.NumberFormat('en-IN').format(d.card.amount)}`,
        subtext: `from ${d.card.count} customers`,
        icon: '/cardPaymentIcon.svg',
        accent: '#EEF2FF',
        background: '#FFFFFF',
      },
      {
        label: 'UPI Collection',
        value: `₹ ${new Intl.NumberFormat('en-IN').format(d.upi.amount)}`,
        subtext: `from ${d.upi.count} customers`,
        icon: '/upiPaymentIcon.svg',
        accent: '#EEF2FF',
        background: '#FFFFFF',
      },
      {
        label: 'Cheque',
        value: `₹ ${new Intl.NumberFormat('en-IN').format(d.check.amount)}`,
        subtext: `from ${d.check.count} customers`,
        icon: '/chequeIcon.svg',
        accent: '#EEF2FF',
        background: '#FFFFFF',
      },
    ];
  }, [reportData]);

  const formatTransactionType = (tx: string) => {
    if (tx === 'sales_return' || tx === 'customer_credit_note') {
      return 'Sale Return';
    }
    return 'Sale';
  };

  const tableRecords: ReportRecord[] = useMemo(() => {
    if (!reportData) return [];
    return reportData.data.map((row: SalesReportRow, index) => {
      const date = new Date(row.dateTime);
      return {
        id: `${row.invoiceNumber}-${index}`,
        date: date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
        time: date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }),
        referenceNumber: row.invoiceNumber,
        partyName: row.customerName,
        partyPhone: [row.customerPhone, row.billType?.toUpperCase()].filter(Boolean).join(' · '),
        transaction: formatTransactionType(row.transaction),
        paymentType: row.paymentType.charAt(0).toUpperCase() + row.paymentType.slice(1),
        amount: `₹ ${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2 }).format(row.amount)}`,
        balance: `₹ ${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2 }).format(row.balanceDue)}`,
        status: row.status.charAt(0).toUpperCase() + row.status.slice(1),
      };
    });
  }, [reportData]);


  const handleExportClick = () => {
    setShowExportModal(true);
  };

  const handleExport = async (params: ExportParams) => {
    try {
      setExportLoading(true);
      const data = await getSalesReport({
        dateFilter: 'custom',
        startDate: params.startDate,
        endDate: params.endDate,
        paymentMethod: filters.paymentMethod === 'all' ? undefined : filters.paymentMethod,
        transactionType: filters.transactionType,
        billType: billType === 'all' ? undefined : billType,
        status: filters.status === 'all' ? undefined : filters.status,
        type: filters.type === 'all' ? undefined : filters.type,
        counterCode: filters.counterCode === 'all' ? undefined : filters.counterCode,
        search: searchQuery,
        page: 1,
        limit: 1000,
      });

      const storeInfo = JSON.parse(localStorage.getItem('store') || '{}');
      const storeName = storeInfo.storeName || 'Koduvali Furniture';

      const formatDate = (dateStr: string | undefined) => {
        if (!dateStr) return 'N/A';
        const [year, month, day] = dateStr.split('-');
        return `${day}/${month}/${year}`;
      };

      const exportData: ExportData = {
        storeName,
        dateRange: `${formatDate(params.startDate)} to ${formatDate(params.endDate)}`,
        summary: [
          { label: 'Total Sales', value: `₹ ${new Intl.NumberFormat('en-IN').format(data.dashboard.total)}` },
          { label: 'Paid Amount', value: `₹ ${new Intl.NumberFormat('en-IN').format(data.dashboard.paidAmount)}` },
          { label: 'Unpaid Amount', value: `₹ ${new Intl.NumberFormat('en-IN').format(data.dashboard.unpaidAmount)}` },
          { label: 'Cash Collection', value: `₹ ${new Intl.NumberFormat('en-IN').format(data.dashboard.cash.amount)} (${data.dashboard.cash.count})` },
          { label: 'Card Collection', value: `₹ ${new Intl.NumberFormat('en-IN').format(data.dashboard.card.amount)} (${data.dashboard.card.count})` },
          { label: 'UPI Collection', value: `₹ ${new Intl.NumberFormat('en-IN').format(data.dashboard.upi.amount)} (${data.dashboard.upi.count})` },
          { label: 'Cheque Collection', value: `₹ ${new Intl.NumberFormat('en-IN').format(data.dashboard.check.amount)} (${data.dashboard.check.count})` },
        ],
        columns: [
          { key: 'date', label: 'Date & Time' },
          { key: 'referenceNumber', label: 'Sale Number' },
          { key: 'party', label: 'Customer Details' },
          ...(DEMO_MODE ? [{ key: 'billType', label: 'Bill Type' }] : []),
          { key: 'customerGstin', label: 'Customer GSTIN' },
          { key: 'customerState', label: 'Customer State' },
          ...(DEMO_MODE ? [{ key: 'vehicleNumber', label: 'Vehicle' }] : []),
          { key: 'transaction', label: 'Transaction' },
          { key: 'paymentType', label: 'Payment type' },
          { key: 'amount', label: 'Amount' },
          { key: 'balance', label: 'Balance Due' },
          { key: 'status', label: 'Status' },
          { key: 'taxAmount', label: 'Tax Amount' },
          { key: 'cgstAmount', label: 'CGST Amount' },
          { key: 'sgstAmount', label: 'SGST Amount' },
          { key: 'igstAmount', label: 'IGST Amount' },
          { key: 'taxableAmount', label: 'Taxable Amount' },
        ],
        rows: data.data.map(row => {
          const d = new Date(row.dateTime);
          return {
            date: d.toLocaleDateString('en-GB'),
            referenceNumber: row.invoiceNumber,
            party: `${row.customerName} (${row.customerPhone})`,
            billType: row.billType?.toUpperCase() ?? '',
            customerGstin: row.customerGstin ?? '',
            vehicleNumber: row.vehicleNumber ?? '',
            customerState: row.customerState ?? '',
            transaction: row.transaction === 'sales' ? 'Sale' : 'Sale Return',
            paymentType: row.paymentType,
            amount: `₹ ${new Intl.NumberFormat('en-IN').format(row.amount)}`,
            balance: `₹ ${new Intl.NumberFormat('en-IN').format(row.balanceDue)}`,
            status: row.status,
            taxAmount: row.taxAmount ?? '',
            cgstAmount: row.cgstAmount ?? '',
            sgstAmount: row.sgstAmount ?? '',
            igstAmount: row.igstAmount ?? '',
            taxableAmount: row.taxableAmount ?? '',
          };
        }),
      };

      const filename = `Sale_Report_${params.startDate}_to_${params.endDate}`;

      if (params.fileType === 'pdf') {
        generatePDF(exportData, filename, 'Sale Report');
      } else if (params.fileType === 'xls') {
        generateXLS(exportData, filename);
      } else {
        generateCSV(exportData, filename);
      }
      setShowExportModal(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export report');
    } finally {
      setExportLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <DashboardHeader />
      <div className="flex flex-col gap-6 pb-10">
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[26px] font-bold text-[#0F172A]">Sale Report</h2>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-[3px]">
                {periodFilters.map((period) => (
                  <button
                    key={period.value}
                    onClick={() => {
                      if (period.value === 'custom') {
                        setShowCustomDateModal(true);
                      } else {
                        setSelectedPeriod(period.value);
                        setPage(1);
                      }
                    }}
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

        <ReportSummaryCards cards={dashboardSummary} loading={loading} />
        <ReportPaymentCards cards={dashboardPayments} loading={loading} />

        {reportData?.dashboard.billTypes && (
          <div className="mx-auto grid w-full max-w-[1180px] grid-cols-1 gap-4 md:grid-cols-2">
            {(['b2b', 'b2c'] as const).map((key) => {
              const t = reportData.dashboard.billTypes![key];
              const money = (n: number) => `₹ ${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)}`;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={billType === key}
                  onClick={() => { setBillType((v) => (v === key ? 'all' : key)); setPage(1); }}
                  className={`rounded-2xl border bg-white p-5 text-left ${billType === key ? 'border-[#4F46E5] ring-1 ring-[#4F46E5]' : 'border-[#EEF0F4] hover:border-[#C7D2FE]'}`}
                >
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="font-semibold text-[#0F172A]">{key.toUpperCase()} <span className="text-sm font-normal text-[#64748B]">{key === 'b2b' ? 'Business, with GSTIN' : 'Retail customers'}</span></span>
                    <span className="text-sm text-[#64748B]">{t.count} bills</span>
                  </span>
                  <span className="mt-2 block text-2xl font-bold tabular-nums text-[#0F172A]">{money(t.total)}</span>
                  <span className="mt-1 block text-sm text-[#64748B]">Without GST {money(t.taxable)} · GST {money(t.tax)}</span>
                  <span className="mt-2 block text-xs font-medium text-[#4F46E5]">{billType === key ? 'Showing only these. Tap to show all' : 'Tap to show only these'}</span>
                </button>
              );
            })}
          </div>
        )}

        <div className="mx-auto mt-[24px] mb-[48px] relative flex w-full max-w-[1180px] flex-col gap-[26px] rounded-2xl bg-white px-12 pb-8 pt-10 shadow-[0_10px_30px_rgba(15,23,42,0.05)]">
          <ReportSearchActions
            searchQuery={searchQuery}
            onSearchChange={(val) => {
              setSearchQuery(val);
              setPage(1);
            }}
            placeholder='Search by customer name, phone or invoice number'
            onFilterClick={() => setShowFilters((prev) => !prev)}
            isFilterActive={showFilters}
            onExportClick={handleExportClick}
          />

          {reportData && reportData.pagination && (
            <Pagination
              currentPage={reportData.pagination.page}
              totalPages={reportData.pagination.totalPages}
              rowsPerPage={itemsPerPage}
              onPageChange={setPage}
              onRowsPerPageChange={handleRowsPerPageChange}
              hasNextPage={reportData.pagination.hasNextPage}
              hasPreviousPage={reportData.pagination.hasPreviousPage}
            />
          )}

          <div
            className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] ${showFilters ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
              }`}
          >
            <div className={`flex flex-col gap-5 pb-2 min-h-0 ${showFilters ? '' : 'overflow-hidden'}`}>
              <div className={`h-px w-full border-b border-[#E9EDF7] transition-opacity duration-500 ${showFilters ? 'opacity-100' : 'opacity-0'}`} />
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-end gap-4">
                  {/* Custom Date Inputs were here, removed for modal approach */}
                  <FilterSelect
                    label="Payment Method"
                    value={tempFilters.paymentMethod}
                    options={[
                      { label: 'All', value: 'all' },
                      { label: 'Cash', value: 'cash' },
                      { label: 'Card', value: 'card' },
                      { label: 'UPI', value: 'upi' },
                      { label: 'Cheque', value: 'cheque' },
                      { label: 'BNPL', value: 'bnpl' },
                      { label: 'Both', value: 'both' },
                    ]}
                    onChange={(value) => handleFilterChange('paymentMethod', value)}
                  />
                  <FilterSelect
                    label="Transaction Type"
                    value={tempFilters.transactionType}
                    options={[
                      { label: 'Both', value: 'both' },
                      { label: 'Sale', value: 'sales' },
                      { label: 'Return', value: 'sales_return' },
                    ]}
                    onChange={(value) => handleFilterChange('transactionType', value)}
                  />
                  <FilterSelect
                    label="Status"
                    value={tempFilters.status}
                    options={[
                      { label: 'All Status', value: 'all' },
                      { label: 'Paid', value: 'paid' },
                      { label: 'Partial', value: 'partial' },
                      { label: 'Unpaid', value: 'unpaid' },
                    ]}
                    onChange={(value) => handleFilterChange('status', value)}
                  />
                  <FilterSelect
                    label="Type"
                    value={tempFilters.type}
                    options={[
                      { label: 'All Type', value: 'all' },
                      ...dynamicTypes.map(t => ({ label: t.displayName, value: t.key }))
                    ]}
                    onChange={(value) => handleFilterChange('type', value)}
                  />
                  <div className="flex flex-col gap-2 flex-1 min-w-[200px]">
                    <label className="text-[#0F172A] text-[16px] font-semibold leading-[21px] tracking-[-0.02em]">
                      Counter Code
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. C001"
                      value={tempFilters.counterCode === 'all' ? '' : tempFilters.counterCode}
                      onChange={(e) => handleFilterChange('counterCode', e.target.value.toUpperCase())}
                      className="w-full h-12 rounded-xl border border-gray-300 bg-white px-6 text-[16px] text-[#0F172A] transition-all duration-200 focus:border-transparent focus:outline-none focus:ring-1 focus:ring-gray-700 placeholder:text-[#94A3B8]"
                    />
                  </div>
                  <div className="flex-shrink-0">
                    <button
                      type="button"
                      onClick={handleApplyFilters}
                      className="inline-flex h-12 items-center justify-center rounded-xl bg-[#4F46E5] px-8 text-sm font-semibold text-white whitespace-nowrap transition-all hover:bg-[#4338CA]"
                    >
                      Apply
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-6 overflow-x-auto">
            <div className="flex flex-col gap-6 w-full">
              {error && (
                <div className="bg-red-50 text-red-600 p-4 rounded-lg text-sm font-medium">
                  {error}
                </div>
              )}
              <div className={loading ? 'opacity-50 pointer-events-none' : ''}>
                <ReportTable
                  columns={tableColumns}
                  records={tableRecords}
                  loading={loading}
                  emptyMessage={loading ? 'Loading...' : `No sales found.`}
                  onSort={handleSort}
                  sortBy={sortBy}
                  sortOrder={sortOrder}
                />
              </div>
            </div>
          </div>
        </div>
        <ExportModal
          isOpen={showExportModal}
          onClose={() => setShowExportModal(false)}
          onExport={handleExport}
          loading={exportLoading}
        />
        <CustomDateModal
          isOpen={showCustomDateModal}
          onClose={() => setShowCustomDateModal(false)}
          initialStartDate={startDate}
          initialEndDate={endDate}
          onApply={(start, end) => {
            setStartDate(start);
            setEndDate(end);
            setSelectedPeriod('custom');
            setPage(1);
          }}
        />
      </div>
    </DashboardLayout>
  );
}

export default function SaleReportPageWrapper() {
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
      <SaleReportPage />
    </Suspense>
  );
}
