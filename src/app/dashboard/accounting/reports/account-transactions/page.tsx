'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { ChevronLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';
import DashboardLayout from '@/app/dashboard/components/DashboardLayout';
import DashboardHeader from '@/app/dashboard/components/DashboardHeader';
import { DashboardProvider } from '@/app/dashboard/context/DashboardContext';
import { FilterSelect, ExportModal, type ExportParams, ReportTable, type ReportColumn, ReportSearchActions } from '@/app/dashboard/reports/components';
import { generateCSV, generateXLS, generatePDF, type ExportData } from '@/app/dashboard/reports/utils/exportUtils';
import { getAccountTransactionsReport, AccountTransactionsReportResponse, AccountTransactionListRow } from '../services/accountingReportsApi';
import { useAuthContext } from '@/context/AuthContext';

const GRID_TEMPLATE = "grid-cols-[1fr_1.2fr_1.5fr_1.2fr_1fr_1fr_0.8fr_0.8fr]";

const AccountTransactionsReportPage = () => {
    const { isInitialized } = useAuthContext();
    const [isLoading, setIsLoading] = useState(true);
    const [report, setReport] = useState<AccountTransactionsReportResponse | null>(null);
    const [error, setError] = useState<string | null>(null);

    // Filters
    const [showFilters, setShowFilters] = useState(false);
    const [searchInput, setSearchInput] = useState('');
    const [filters, setFilters] = useState({
        startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
        endDate: new Date().toISOString().split('T')[0],
        accountId: '',
        sourceType: '',
        search: ''
    });

    const [tempFilters, setTempFilters] = useState(filters);
    const [showExportModal, setShowExportModal] = useState(false);
    const [exportLoading, setExportLoading] = useState(false);

    const fetchData = useCallback(async (activeFilters: typeof filters) => {
        setIsLoading(true);
        setError(null);
        try {
            const data = await getAccountTransactionsReport(activeFilters);
            console.log('Account Transactions API Response:', data);
            setReport(data);
        } catch (err: unknown) {
            const errorMsg = err instanceof Error ? err.message : 'Failed to load report data';
            console.error('Failed to fetch account transactions report:', err);
            setError(errorMsg);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        if (isInitialized) fetchData(filters);
    }, [isInitialized, filters, fetchData]);

    // Debounce search
    useEffect(() => {
        const timer = setTimeout(() => {
            setFilters(prev => ({ ...prev, search: searchInput }));
        }, 400);
        return () => clearTimeout(timer);
    }, [searchInput]);

    const formatAmount = (amt: number | null | undefined) => {
        if (amt === null || amt === undefined) return '';
        const val = Math.abs(amt);
        if (val === 0) return '₹0.00';
        return val.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };

    const formatDate = (dateStr: string | undefined) => {
        if (!dateStr) return '';
        if (dateStr.length < 11 && !dateStr.includes('-')) return dateStr;
        try {
            return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' });
        } catch {
            return dateStr;
        }
    };

    const displayRows = useMemo(() => {
        if (!report) return [];
        const search = (filters.search || '').toLowerCase();
        if (!search) return report.rows;

        return report.rows.filter(r =>
            (r.account || '').toLowerCase().includes(search) ||
            (r.transactionDetails || '').toLowerCase().includes(search) ||
            (r.transactionNumber || '').toLowerCase().includes(search) ||
            (r.journalEntryNumber || '').toLowerCase().includes(search)
        );
    }, [report, filters.search]);

    const handleExport = async (params: ExportParams) => {
        if (!report) return;
        try {
            setExportLoading(true);
            const exportData: ExportData = {
                storeName: 'Koduvali Furniture',
                dateRange: `${filters.startDate} to ${filters.endDate}`,
                summary: [
                    { label: 'Total Transactions', value: String(displayRows.length) },
                    { label: 'Total Debit', value: formatAmount(report.totalDebit) },
                    { label: 'Total Credit', value: formatAmount(report.totalCredit) }
                ],
                columns: [
                    { key: 'date', label: 'Date' },
                    { key: 'account', label: 'Account' },
                    { key: 'transactionDetails', label: 'Transaction Details' },
                    { key: 'transactionType', label: 'Transaction Type' },
                    { key: 'transactionNumber', label: 'Transaction#' },
                    { key: 'journalEntryNumber', label: 'Reference#' },
                    { key: 'debit', label: 'Debit' },
                    { key: 'credit', label: 'Credit' }
                ],
                rows: displayRows.map(row => ({
                    date: formatDate(row.date),
                    account: row.account,
                    transactionDetails: row.transactionDetails || '',
                    transactionType: row.transactionType,
                    transactionNumber: row.transactionNumber,
                    journalEntryNumber: row.journalEntryNumber,
                    debit: row.debit != null ? formatAmount(row.debit) : '',
                    credit: row.credit != null ? formatAmount(row.credit) : ''
                }))
            };

            const filename = `Account_Transactions_${filters.startDate}_to_${filters.endDate}`;
            if (params.fileType === 'pdf') generatePDF(exportData, filename, 'Account Transactions Report');
            else if (params.fileType === 'xls') generateXLS(exportData, filename);
            else generateCSV(exportData, filename);

            setShowExportModal(false);
        } catch (err) {
            console.error('Export failed:', err);
        } finally {
            setExportLoading(false);
        }
    };

    const columns: ReportColumn<AccountTransactionListRow>[] = [
        {
            key: 'date',
            label: 'Date',
            render: (r) => <span className="text-[13px] text-[#1E293B] font-['Inter']">{formatDate(r.date)}</span>
        },
        {
            key: 'account',
            label: 'Account',
            render: (r) => <span className="text-[13px] font-bold text-[#0F172A]">{r.account}</span>
        },
        {
            key: 'transactionDetails',
            label: 'Transaction Details',
            render: (r) => <span className="text-[13px] text-[#1E293B]">{r.transactionDetails || ''}</span>
        },
        {
            key: 'transactionType',
            label: 'Transaction Type',
            render: (r) => <span className="text-[13px] text-[#1E293B]">{r.transactionType || ''}</span>
        },
        {
            key: 'transactionNumber',
            label: 'Transaction#',
            render: (r) => <span className="text-[13px] font-bold text-[#4F46E5] font-['Inter'] hover:underline cursor-pointer">{r.transactionNumber || ''}</span>
        },
        {
            key: 'journalEntryNumber',
            label: 'Reference#',
            render: (r) => <span className="text-[13px] text-[#1E293B] font-['Inter']">{r.journalEntryNumber || ''}</span>
        },
        {
            key: 'debit',
            label: 'Debit',
            align: 'right',
            render: (r) => <span className="text-[13px] font-medium text-[#1E293B] font-['Inter']">{r.debit != null ? formatAmount(r.debit) : ''}</span>
        },
        {
            key: 'credit',
            label: 'Credit',
            align: 'right',
            render: (r) => <span className="text-[13px] font-medium text-[#1E293B] font-['Inter']">{r.credit != null ? formatAmount(r.credit) : ''}</span>
        }
    ];

    const renderTotals = () => {
        if (!report) return null;
        return (
            <div className={`grid ${GRID_TEMPLATE} gap-6 px-4 py-6 bg-gray-900 items-center text-white sticky bottom-0 z-10 shadow-2xl rounded-b-[20px] -mx-4 -mb-4 border-t-0`}>
                <div className="col-span-6 text-xs font-black uppercase tracking-[0.2em] font-['DM_Sans'] pl-2 text-white/60">Grand Totals</div>
                <div className="text-[18px] font-black text-right text-white font-['Inter'] tracking-tight">
                    {report.totalDebit != null ? `₹${formatAmount(report.totalDebit)}` : ''}
                </div>
                <div className="text-[18px] font-black text-right text-white font-['Inter'] tracking-tight">
                    {report.totalCredit != null ? `₹${formatAmount(report.totalCredit)}` : ''}
                </div>
            </div>
        );
    };

    return (
        <DashboardProvider>
            <DashboardLayout>
                <DashboardHeader />

                {/* header */}
                <div className="flex flex-col gap-4 mb-6 font-['DM_Sans']">
                    <Link href="/dashboard/accounting/reports" className="flex items-center gap-1 text-sm text-[#64748B] hover:text-[#4F46E5] transition-colors w-fit">
                        <ChevronLeft size={16} />
                        Back to Reports
                    </Link>
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <div>
                            <h2 className="text-xl lg:text-[26px] font-bold text-[#0F172A] tracking-[-0.02em]">
                                Account Transactions
                            </h2>
                            <p className="text-sm text-[#64748B] mt-1 italic">
                                Categorized list of all accounting transactions for the period
                            </p>
                        </div>
                    </div>
                </div>

                <div className="mx-auto mb-[48px] relative flex w-full flex-col gap-[26px] rounded-2xl bg-white px-8 pb-8 pt-10 shadow-[0_10px_30px_rgba(15,23,42,0.05)] border border-gray-100">

                    <ReportSearchActions
                        searchQuery={searchInput}
                        onSearchChange={setSearchInput}
                        placeholder="Search by entry #, account or details..."
                        onFilterClick={() => setShowFilters(!showFilters)}
                        onExportClick={() => setShowExportModal(true)}
                        isFilterActive={showFilters}
                    />

                    {/* filters panel */}
                    <div className={`grid transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] ${showFilters ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 overflow-hidden'}`}>
                        <div className="min-h-0">
                            <div className="flex flex-col gap-5 pb-2">
                                <div className="h-px w-full border-b border-[#E9EDF7]" />
                                <div className="flex flex-wrap items-end gap-6">
                                    <div className="flex flex-col gap-2 flex-1 min-w-[200px] max-w-[240px]">
                                        <label className="text-[#0F172A] text-[16px] font-bold leading-[21px] tracking-[-0.02em]">
                                            From Date
                                        </label>
                                        <input
                                            type="date"
                                            value={tempFilters.startDate}
                                            onChange={(e) => setTempFilters(p => ({ ...p, startDate: e.target.value }))}
                                            className="w-full h-11 rounded-xl border border-gray-200 bg-white px-4 text-[14px] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 shadow-sm"
                                        />
                                    </div>
                                    <div className="flex flex-col gap-2 flex-1 min-w-[200px] max-w-[240px]">
                                        <label className="text-[#0F172A] text-[16px] font-bold leading-[21px] tracking-[-0.02em]">
                                            To Date
                                        </label>
                                        <input
                                            type="date"
                                            value={tempFilters.endDate}
                                            onChange={(e) => setTempFilters(p => ({ ...p, endDate: e.target.value }))}
                                            className="w-full h-11 rounded-xl border border-gray-200 bg-white px-4 text-[14px] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 shadow-sm"
                                        />
                                    </div>
                                    <FilterSelect
                                        label="Source Type"
                                        value={tempFilters.sourceType}
                                        options={[
                                            { label: 'All Sources', value: '' },
                                            { label: 'Sales Invoice', value: 'sales_invoice' },
                                            { label: 'Purchase Invoice', value: 'purchase_invoice' },
                                            { label: 'Manual', value: 'manual' }
                                        ]}
                                        onChange={(val) => setTempFilters(p => ({ ...p, sourceType: val }))}
                                        className="flex-1 min-w-[200px]"
                                    />
                                    <div className="h-11 flex items-center gap-3 ml-auto">
                                        <button
                                            onClick={() => {
                                                const defaultFilters = {
                                                    startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
                                                    endDate: new Date().toISOString().split('T')[0],
                                                    accountId: '',
                                                    sourceType: '',
                                                    search: ''
                                                };
                                                setTempFilters(defaultFilters);
                                                setFilters(defaultFilters);
                                                setSearchInput('');
                                            }}
                                            className="h-11 px-6 text-sm font-bold text-[#64748B] hover:bg-gray-100 rounded-full transition-all"
                                        >
                                            Reset
                                        </button>
                                        <button
                                            onClick={() => setFilters(tempFilters)}
                                            className="h-11 px-10 bg-[#4F46E5] text-white rounded-xl text-sm font-bold shadow-md hover:bg-[#4338CA] transition-all active:scale-95"
                                        >
                                            Apply Filters
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="w-full relative">
                        {isLoading ? (
                            <div className="flex items-center justify-center py-40">
                                <Loader2 className="animate-spin text-[#4F46E5]" size={40} />
                            </div>
                        ) : (
                            <div className="min-w-[1000px] overflow-x-auto">
                                <ReportTable
                                    columns={columns}
                                    records={displayRows}
                                    loading={false}
                                    error={error}
                                    gridTemplate={GRID_TEMPLATE}
                                    emptyMessage="No transactions found for the selected period."
                                    totals={report && displayRows.length > 0 ? { render: renderTotals } : undefined}
                                />
                            </div>
                        )}
                    </div>
                </div>

                <ExportModal
                    isOpen={showExportModal}
                    onClose={() => setShowExportModal(false)}
                    onExport={handleExport}
                    loading={exportLoading}
                />
            </DashboardLayout>
        </DashboardProvider>
    );
};

export default AccountTransactionsReportPage;
