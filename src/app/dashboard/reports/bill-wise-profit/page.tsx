'use client';

import React, { useMemo, useState, useEffect, useCallback, Suspense } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import DashboardLayout from '@/app/dashboard/components/DashboardLayout';
import DashboardHeader from '@/app/dashboard/components/DashboardHeader';

import {
    ReportSummaryCards,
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
import { getFilterTypes, type FilterType } from '../services/reportFiltersApi';
import { getBillWiseProfitReport, type BillWiseProfitResponse, type BillWiseProfitRow } from './services/billWiseProfitApi';
import { useAuthContext } from '@/context/AuthContext';
import { generateCSV, generateXLS, generatePDF, type ExportData } from '../utils/exportUtils';

const tableColumns: ReportColumn[] = [
    { key: 'date', label: 'Date & Time', sortable: true, sortKey: 'date' },
    { key: 'referenceNumber', label: 'Invoice number', sortable: true, sortKey: 'invoiceNumber' },
    { key: 'party', label: 'Name & Details' },
    { key: 'transaction', label: 'Transaction', sortable: true, sortKey: 'type' },
    { key: 'paymentType', label: 'Total Amount', sortable: true, sortKey: 'totalAmount' },
    { key: 'amount', label: 'Profit', sortable: true, sortKey: 'profit' },
    { key: 'action', label: 'Action' },
];

const BILL_WISE_PROFIT_GRID_TEMPLATE = 'grid-cols-[1.2fr_1fr_1.3fr_1.1fr_1.2fr_1.2fr_0.8fr]';

const periodFilters = [
    { label: 'Today', value: 'today' },
    { label: 'Yesterday', value: 'yesterday' },
    { label: 'This week', value: 'this_week' },
    { label: 'This month', value: 'this_month' },
    { label: 'This year', value: 'this_year' },
    { label: 'Custom', value: 'custom' },
];

interface FilterState {
    transactionType: 'all' | 'sales' | 'purchase' | 'quotation';
    type: string;
    counterCode: string;
}

function BillWiseProfitPageContent() {
    const { isInitialized } = useAuthContext();
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const shouldRestoreFromUrl = searchParams.get('keepState') === '1';
    const [searchQuery, setSearchQuery] = useState(shouldRestoreFromUrl ? (searchParams.get('q') ?? '') : '');
    const [selectedPeriod, setSelectedPeriod] = useState(shouldRestoreFromUrl ? (searchParams.get('period') ?? 'this_month') : 'this_month');
    const [startDate, setStartDate] = useState(shouldRestoreFromUrl ? (searchParams.get('startDate') ?? '') : '');
    const [endDate, setEndDate] = useState(shouldRestoreFromUrl ? (searchParams.get('endDate') ?? '') : '');
    const [showFilters, setShowFilters] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [dynamicTypes, setDynamicTypes] = useState<FilterType[]>([]);
    const [reportData, setReportData] = useState<BillWiseProfitResponse | null>(null);
    const [page, setPage] = useState(shouldRestoreFromUrl ? Math.max(1, Number(searchParams.get('page')) || 1) : 1);
    const [itemsPerPage, setItemsPerPage] = useState(shouldRestoreFromUrl ? Math.max(1, Number(searchParams.get('limit')) || 50) : 50);
    const [showExportModal, setShowExportModal] = useState(false);
    const [showCustomDateModal, setShowCustomDateModal] = useState(false);
    const [exportLoading, setExportLoading] = useState(false);
    const [sortBy, setSortBy] = useState<string | undefined>(shouldRestoreFromUrl ? (searchParams.get('sortBy') ?? 'date') : 'date');
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc' | undefined>(
        shouldRestoreFromUrl ? (searchParams.get('sortOrder') === 'asc' ? 'asc' : 'desc') : 'desc'
    );

    // Debounced search query
    const [debouncedSearchQuery, setDebouncedSearchQuery] = useState(searchQuery);

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearchQuery(searchQuery);
        }, 500);
        return () => clearTimeout(timer);
    }, [searchQuery]);

    const [filters, setFilters] = useState<FilterState>({
        transactionType: shouldRestoreFromUrl ? ((searchParams.get('f_transactionType') as FilterState['transactionType']) ?? 'all') : 'all',
        type: shouldRestoreFromUrl ? (searchParams.get('f_type') ?? 'all') : 'all',
        counterCode: shouldRestoreFromUrl ? (searchParams.get('f_counterCode') ?? 'all') : 'all',
    });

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
        if (filters.transactionType && filters.transactionType !== 'all') params.set('f_transactionType', filters.transactionType);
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
        pathname,
        router,
        searchParams,
        shouldRestoreFromUrl,
    ]);

    const fetchReport = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);
            const data = await getBillWiseProfitReport({
                dateFilter: selectedPeriod,
                startDate: selectedPeriod === 'custom' ? startDate : undefined,
                endDate: selectedPeriod === 'custom' ? endDate : undefined,
                transactionType: filters.transactionType === 'all' ? undefined : filters.transactionType,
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
    }, [selectedPeriod, startDate, endDate, filters, debouncedSearchQuery, page, itemsPerPage, sortBy, sortOrder]);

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
        }
    }, [isInitialized]);

    useEffect(() => {
        if (isInitialized) {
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
                value: `₹ ${new Intl.NumberFormat('en-IN').format(d.totalSaleAmount)}`,
                icon: '/totalPurchaseAmount.svg',
                accent: '#EEF2FF',
                background: '#FFFFFF',
            },
            {
                label: 'Total Profit',
                value: `₹ ${new Intl.NumberFormat('en-IN').format(d.totalProfit)}`,
                icon: '/paidAmountIcon.svg',
                accent: 'rgba(16, 185, 129, 0.1)',
                background: 'rgba(16, 185, 129, 0.08)',
            },
        ];
    }, [reportData]);

    const tableRecords: ReportRecord[] = useMemo(() => {
        if (!reportData) return [];
        return reportData.data.map((row: BillWiseProfitRow, index) => {
            const date = new Date(row.dateTime);
            return {
                id: `${row.invoiceNumber}-${index}`,
                date: date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
                time: date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }),
                referenceNumber: row.invoiceNumber,
                partyName: row.name,
                partyPhone: '',
                transaction: row.type.charAt(0).toUpperCase() + row.type.slice(1).replace('_', ' '),
                // Mapping fields to match ReportTable layout
                paymentType: `₹ ${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2 }).format(row.totalAmount)}`,
                amount: `₹ ${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2 }).format(row.profit)}`,
                balance: '',
                status: 'Paid',
                profitColor: row.profit >= 0 ? 'text-[#10B981]' : 'text-[#4F46E5]',
            };
        });
    }, [reportData]);




    const handleExport = async (params: ExportParams) => {
        try {
            setExportLoading(true);

            const data = await getBillWiseProfitReport({
                dateFilter: 'custom',
                startDate: params.startDate,
                endDate: params.endDate,
                transactionType: filters.transactionType === 'all' ? undefined : filters.transactionType,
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
                    { label: 'Total Sale Amount', value: `₹ ${new Intl.NumberFormat('en-IN').format(data.dashboard.totalSaleAmount)}` },
                    { label: 'Total Profit', value: `₹ ${new Intl.NumberFormat('en-IN').format(data.dashboard.totalProfit)}` },
                ],
                columns: tableColumns.filter(c => c.key !== 'action').map(c => ({ key: c.key as string, label: c.label })),
                rows: data.data.map(row => {
                    const d = new Date(row.dateTime);
                    return {
                        date: d.toLocaleDateString('en-GB'),
                        referenceNumber: row.invoiceNumber,
                        party: row.name,
                        transaction: row.type.toUpperCase(),
                        paymentType: `₹ ${new Intl.NumberFormat('en-IN').format(row.totalAmount)}`,
                        amount: `₹ ${new Intl.NumberFormat('en-IN').format(row.profit)}`,
                        balance: '-',
                        status: 'PAID'
                    };
                }),
            };

            const filename = `Bill_Wise_Profit_Report_${params.startDate}_to_${params.endDate}`;

            if (params.fileType === 'pdf') {
                generatePDF(exportData, filename, 'Bill-Wise Profit Report');
            } else if (params.fileType === 'xls') {
                generateXLS(exportData, filename);
            } else {
                generateCSV(exportData, filename);
            }
            setShowExportModal(false);
        } catch (err) {
            console.error('Export failed:', err);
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
                        <h2 className="text-[26px] font-bold text-[#0F172A]">Bill-Wise Profit</h2>
                        <div className="flex items-center gap-4">
                            <div className="flex items-center gap-2">
                                {periodFilters.map((period) => (
                                    <button
                                        key={period.value}
                                        onClick={() => {
                                            if (period.value === 'custom') {
                                                setShowCustomDateModal(true);
                                            } else {
                                                setSelectedPeriod(period.value);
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

                {error && (
                    <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl text-sm">
                        {error}
                    </div>
                )}

                <div className="mx-auto mt-[24px] mb-[48px] relative flex w-full max-w-[1180px] flex-col gap-[26px] rounded-2xl bg-white px-12 pb-8 pt-10 shadow-[0_10px_30px_rgba(15,23,42,0.05)]">
                    <ReportSearchActions
                        searchQuery={searchQuery}
                        onSearchChange={(val) => {
                            setSearchQuery(val);
                            setPage(1);
                        }}
                        placeholder='Search by invoice number or name'
                        onFilterClick={() => setShowFilters((prev) => !prev)}
                        isFilterActive={showFilters}
                        onExportClick={() => setShowExportModal(true)}
                    />

                    <div
                        className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] ${showFilters ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                            }`}
                    >
                        <div className={`flex flex-col gap-5 pb-2 min-h-0 ${showFilters ? '' : 'overflow-hidden'}`}>
                            <div className={`h-px w-full border-b border-[#E9EDF7] transition-opacity duration-500 ${showFilters ? 'opacity-100' : 'opacity-0'}`} />
                            <div className="flex flex-col gap-4">
                                <div className="flex flex-wrap items-end gap-4">
                                    <FilterSelect
                                        label="Transaction Type"
                                        value={tempFilters.transactionType}
                                        options={[
                                            { label: 'All Transactions', value: 'all' },
                                            { label: 'Sales', value: 'sales' },
                                            { label: 'Purchase', value: 'purchase' },
                                            { label: 'Quotation', value: 'quotation' },
                                        ]}
                                        onChange={(value) => handleFilterChange('transactionType', value)}
                                    />
                                    <FilterSelect
                                        label="Type"
                                        value={tempFilters.type}
                                        options={[
                                            { label: 'All Types', value: 'all' },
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

                    <div className="mt-4">
                        <ReportTable
                            columns={tableColumns}
                            records={tableRecords}
                            loading={loading}
                            emptyMessage={loading ? 'Loading...' : 'No entries found.'}
                            gridTemplate={BILL_WISE_PROFIT_GRID_TEMPLATE}
                            onSort={handleSort}
                            sortBy={sortBy}
                            sortOrder={sortOrder}
                        />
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
                    }}
                />
            </div>
        </DashboardLayout>
    );
}

export default function BillWiseProfitPage() {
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
            <BillWiseProfitPageContent />
        </Suspense>
    );
}
