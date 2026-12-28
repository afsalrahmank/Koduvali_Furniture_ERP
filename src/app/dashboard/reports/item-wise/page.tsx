'use client';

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
import { getSaleItemWiseReport, type SaleItemWiseReportResponse, type SaleItemWiseRow } from './services/itemWiseApi';
import { getFilterTypes, type FilterType } from '../services/reportFiltersApi';
import { useAuthContext } from '@/context/AuthContext';
import { generateCSV, generateXLS, generatePDF, type ExportData } from '../utils/exportUtils';

const tableColumns: ReportColumn[] = [
    { key: 'customerDetails', label: 'Customer Details', sortable: false },
    { key: 'customerGstin', label: 'Customer GSTIN', sortable: false },
    { key: 'itemName', label: 'Item Name', sortable: true, sortKey: 'customerName' },
    { key: 'barcode', label: 'Barcode', sortable: false },
    { key: 'dateTime', label: 'Date & Time', sortable: true, sortKey: 'date' },
    { key: 'qtySold', label: 'Qty Sold', sortable: false },
    { key: 'salePrice', label: 'Sale Price', sortable: false },
    { key: 'taxAmount', label: 'Tax Amount', sortable: false },
    { key: 'totalAmount', label: 'Total Amount', sortable: true, sortKey: 'amount' },
    { key: 'profit', label: 'Profit', sortable: false },
];

const GRID_TEMPLATE = 'grid-cols-[1.4fr_1fr_1.5fr_1fr_1.2fr_0.8fr_1fr_1fr_1.2fr_1.2fr]';

interface FilterState {
    paymentMethod: string;
    transactionType: string;
    type: string;
    counterCode: string;
    customer: string;
}

const periodFilters = [
    { label: 'Today', value: 'today' },
    { label: 'Yesterday', value: 'yesterday' },
    { label: 'This week', value: 'this_week' },
    { label: 'This month', value: 'this_month' },
    { label: 'This year', value: 'this_year' },
    { label: 'Custom', value: 'custom' },
];

function SaleItemWiseReportPage() {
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
    const [reportData, setReportData] = useState<SaleItemWiseReportResponse | null>(null);
    const [page, setPage] = useState(shouldRestoreFromUrl ? Math.max(1, Number(searchParams.get('page')) || 1) : 1);
    const [itemsPerPage, setItemsPerPage] = useState(shouldRestoreFromUrl ? Math.max(1, Number(searchParams.get('limit')) || 50) : 50);
    const [showExportModal, setShowExportModal] = useState(false);
    const [showCustomDateModal, setShowCustomDateModal] = useState(false);
    const [exportLoading, setExportLoading] = useState(false);
    const [filters, setFilters] = useState<FilterState>({
        paymentMethod: shouldRestoreFromUrl ? (searchParams.get('f_paymentMethod') ?? 'all') : 'all',
        transactionType: shouldRestoreFromUrl ? (searchParams.get('f_transactionType') ?? 'both') : 'both',
        type: shouldRestoreFromUrl ? (searchParams.get('f_type') ?? 'all') : 'all',
        counterCode: shouldRestoreFromUrl ? (searchParams.get('f_counterCode') ?? '') : '',
        customer: shouldRestoreFromUrl ? (searchParams.get('f_customer') ?? '') : '',
    });
    const [dynamicTypes, setDynamicTypes] = useState<FilterType[]>([]);
    const [sortBy, setSortBy] = useState<string | undefined>(shouldRestoreFromUrl ? (searchParams.get('sortBy') ?? 'date') : 'date');
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc' | undefined>(
        shouldRestoreFromUrl ? (searchParams.get('sortOrder') === 'asc' ? 'asc' : 'desc') : 'desc'
    );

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
        if (filters.type && filters.type !== 'all') params.set('f_type', filters.type);
        if (filters.counterCode) params.set('f_counterCode', filters.counterCode);
        if (filters.customer) params.set('f_customer', filters.customer);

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
            const data = await getSaleItemWiseReport({
                dateFilter: selectedPeriod,
                startDate: selectedPeriod === 'custom' ? startDate : undefined,
                endDate: selectedPeriod === 'custom' ? endDate : undefined,
                paymentMethod: filters.paymentMethod === 'all' ? undefined : filters.paymentMethod,
                transactionType: filters.transactionType === 'both' ? undefined : filters.transactionType,
                type: filters.type === 'all' ? undefined : filters.type,
                counterCode: filters.counterCode || undefined,
                customer: filters.customer || undefined,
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

    const formatDateTime = (dateTimeStr: string) => {
        const date = new Date(dateTimeStr);
        const dateStr = date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
        const timeStr = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
        return `${dateStr}, ${timeStr}`;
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

    const tableRecords: ReportRecord[] = useMemo(() => {
        if (!reportData) return [];
        return reportData.data.map((row: SaleItemWiseRow, index) => ({
            id: `${row.barcode}-${index}`,
            date: '',
            time: '',
            referenceNumber: '',
            partyName: '',
            partyPhone: '',
            transaction: '',
            paymentType: '',
            amount: '',
            balance: '',
            status: '',
            customerDetails: `${row.customerName || 'N/A'}${row.customerPhone ? ` (${row.customerPhone})` : ''}`,
            customerGstin: row.customerGstin || 'N/A',
            itemName: row.itemName,
            barcode: row.barcode,
            dateTime: row.dateTime ? formatDateTime(row.dateTime) : 'N/A',
            qtySold: (row.qty ?? 0).toString(),
            salePrice: `₹ ${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2 }).format(row.salePrice ?? 0)}`,
            taxAmount: `₹ ${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2 }).format(row.taxAmount ?? 0)}`,
            totalAmount: `₹ ${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2 }).format(row.totalAmount ?? 0)}`,
            profit: `₹ ${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2 }).format(row.profit ?? 0)}`,
        }));
    }, [reportData]);

    const handleExportClick = () => {
        setShowExportModal(true);
    };

    const handleExport = async (params: ExportParams) => {
        try {
            setExportLoading(true);
            const data = await getSaleItemWiseReport({
                dateFilter: 'custom',
                startDate: params.startDate,
                endDate: params.endDate,
                paymentMethod: filters.paymentMethod === 'all' ? undefined : filters.paymentMethod,
                transactionType: filters.transactionType === 'both' ? undefined : filters.transactionType,
                type: filters.type === 'all' ? undefined : filters.type,
                counterCode: filters.counterCode || undefined,
                customer: filters.customer || undefined,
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

            const isDetailedExport = params.fileType === 'csv' || params.fileType === 'xls';

            const exportColumns = isDetailedExport ? [
                { key: 'dateTime', label: 'Date & Time' },
                { key: 'invoiceNumber', label: 'Invoice Number' },
                { key: 'itemName', label: 'Item Name' },
                { key: 'barcode', label: 'Barcode' },
                { key: 'hsnCode', label: 'HSN Code' },
                { key: 'unit', label: 'Unit' },
                { key: 'qty', label: 'Quantity' },
                { key: 'rate', label: 'Rate' },
                { key: 'pRate', label: 'Purchase Rate' },
                { key: 'salePrice', label: 'Sale Price' },
                { key: 'saleAmount', label: 'Sale Amount' },
                { key: 'discount', label: 'Discount' },
                { key: 'discountPercent', label: 'Discount %' },
                { key: 'adjustment', label: 'Adjustment' },
                { key: 'addition', label: 'Addition' },
                { key: 'taxPercent', label: 'Tax %' },
                { key: 'taxAmount', label: 'Tax Amount' },
                { key: 'cgstPercent', label: 'CGST %' },
                { key: 'cgstAmount', label: 'CGST Amount' },
                { key: 'sgstPercent', label: 'SGST %' },
                { key: 'sgstAmount', label: 'SGST Amount' },
                { key: 'igstPercent', label: 'IGST %' },
                { key: 'igstAmount', label: 'IGST Amount' },
                { key: 'taxableAmount', label: 'Taxable Amount' },
                { key: 'customerName', label: 'Customer Name' },
                { key: 'customerPhone', label: 'Customer Phone Number' },
                { key: 'customerGstin', label: 'Customer GSTIN' },
                { key: 'paymentMethod', label: 'Payment Method' },
                { key: 'mrp', label: 'MRP' },
                { key: 'mrpTotal', label: 'MRP Total' },
            ] : tableColumns.map(c => ({ key: c.key as string, label: c.label }));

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
                columns: exportColumns,
                rows: data.data.map(row => {
                    const mappedRow: Record<string, string | number | boolean | null | undefined> = {};
                    exportColumns.forEach(col => {
                        let val: string | number | boolean | null | undefined;
                        if (col.key === 'saleAmount') {
                            val = row.mrpTotal;
                        } else {
                            val = (row as unknown as SaleItemWiseRow)[col.key as keyof SaleItemWiseRow];
                        }

                        if (col.key === 'dateTime') {
                            mappedRow[col.key] = val ? formatDateTime(val as string) : 'N/A';
                        } else if (typeof val === 'number') {
                            mappedRow[col.key] = val;
                        } else {
                            mappedRow[col.key] = val ?? '';
                        }
                    });
                    return mappedRow;
                }),
            };

            const filename = `Sale_Item_Wise_Report_${params.startDate}_to_${params.endDate}`;

            if (params.fileType === 'pdf') {
                generatePDF(exportData, filename, 'Sale Item Wise Report');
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

    // Calculate total pages from data length if pagination is not provided
    const totalPages = useMemo(() => {
        if (reportData?.pagination) {
            return reportData.pagination.totalPages;
        }
        if (reportData?.data) {
            return Math.ceil(reportData.data.length / itemsPerPage) || 1;
        }
        return 1;
    }, [reportData, itemsPerPage]);

    const hasNextPage = useMemo(() => {
        if (reportData?.pagination) {
            return reportData.pagination.hasNextPage;
        }
        return page < totalPages;
    }, [reportData, page, totalPages]);

    const hasPreviousPage = useMemo(() => {
        if (reportData?.pagination) {
            return reportData.pagination.hasPreviousPage;
        }
        return page > 1;
    }, [reportData, page]);

    return (
        <DashboardLayout>
            <DashboardHeader />
            <div className="flex flex-col gap-6 pb-10">
                <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-[26px] font-bold text-[#0F172A]">Sale Item Wise Report</h2>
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

                <div className="mx-auto mt-[24px] mb-[48px] relative flex w-full max-w-[1180px] flex-col gap-[26px] rounded-2xl bg-white px-12 pb-8 pt-10 shadow-[0_10px_30px_rgba(15,23,42,0.05)]">
                    <ReportSearchActions
                        searchQuery={searchQuery}
                        onSearchChange={(val) => {
                            setSearchQuery(val);
                            setPage(1);
                        }}
                        placeholder='Search by item name, barcode or invoice number'
                        onFilterClick={() => setShowFilters((prev) => !prev)}
                        isFilterActive={showFilters}
                        onExportClick={handleExportClick}
                    />

                    {reportData && (
                        <Pagination
                            currentPage={page}
                            totalPages={totalPages}
                            rowsPerPage={itemsPerPage}
                            onPageChange={setPage}
                            onRowsPerPageChange={handleRowsPerPageChange}
                            hasNextPage={hasNextPage}
                            hasPreviousPage={hasPreviousPage}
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
                                            value={tempFilters.counterCode}
                                            onChange={(e) => handleFilterChange('counterCode', e.target.value.toUpperCase())}
                                            className="w-full h-12 rounded-xl border border-gray-300 bg-white px-6 text-[16px] text-[#0F172A] transition-all duration-200 focus:border-transparent focus:outline-none focus:ring-1 focus:ring-gray-700 placeholder:text-[#94A3B8]"
                                        />
                                    </div>
                                    <div className="flex flex-col gap-2 flex-1 min-w-[200px]">
                                        <label className="text-[#0F172A] text-[16px] font-semibold leading-[21px] tracking-[-0.02em]">
                                            Customer
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="Customer name or phone"
                                            value={tempFilters.customer}
                                            onChange={(e) => handleFilterChange('customer', e.target.value)}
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
                                <div className="min-w-[1600px]">
                                    <ReportTable
                                        columns={tableColumns}
                                        records={tableRecords}
                                        loading={loading}
                                        emptyMessage={loading ? 'Loading...' : `No items found.`}
                                        gridTemplate={GRID_TEMPLATE}
                                        onSort={handleSort}
                                        sortBy={sortBy}
                                        sortOrder={sortOrder}
                                    />
                                </div>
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

export default function SaleItemWiseReportPageWrapper() {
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
            <SaleItemWiseReportPage />
        </Suspense>
    );
}

