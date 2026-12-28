'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { ChevronLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';
import DashboardLayout from '@/app/dashboard/components/DashboardLayout';
import DashboardHeader from '@/app/dashboard/components/DashboardHeader';
import { DashboardProvider } from '@/app/dashboard/context/DashboardContext';
import { FilterSelect, ExportModal, ReportTable, type ReportColumn, ReportSearchActions, type ExportParams } from '@/app/dashboard/reports/components';
import { generateCSV, generateXLS, generatePDF, type ExportData } from '@/app/dashboard/reports/utils/exportUtils';
import { getAccountTypeTransactionsReport, AccountTypeTransactionsReportResponse } from '../services/accountingReportsApi';
import { useAuthContext } from '@/context/AuthContext';

const GRID_TEMPLATE = "grid-cols-[1fr_1.2fr_1.5fr_1.2fr_1fr_1fr_0.8fr_0.8fr_1.2fr]";

interface ExtendedRow {
    id: string;
    isHeader?: boolean;
    isOpening?: boolean;
    isClosing?: boolean;

    subTypeLabel?: string;
    account?: string;

    date?: string;
    transactionDetails?: string;
    transactionType?: string;
    transactionNumber?: string;
    referenceNumber?: string;
    debit?: number | null;
    credit?: number | null;
    amount?: number | null;
    amountType?: string;
}

const AccountTypeTransactionsReportPage = () => {
    const { isInitialized } = useAuthContext();
    const [isLoading, setIsLoading] = useState(true);
    const [report, setReport] = useState<AccountTypeTransactionsReportResponse | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [searchInput, setSearchInput] = useState('');
    const [showFilters, setShowFilters] = useState(false);
    const [filters, setFilters] = useState({
        startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
        endDate: new Date().toISOString().split('T')[0],
        search: '',
        sourceType: ''
    });
    const [tempFilters, setTempFilters] = useState(filters);
    const [showExportModal, setShowExportModal] = useState(false);
    const [exportLoading, setExportLoading] = useState(false);

    const fetchData = useCallback(async (activeFilters: typeof filters) => {
        setIsLoading(true);
        setError(null);
        try {
            const data = await getAccountTypeTransactionsReport(activeFilters);
            console.log('[Account Type Transactions] API Response:', data);
            setReport(data);
        } catch (err: unknown) {
            const errorMsg = err instanceof Error ? err.message : 'Failed to load report data';
            setError(errorMsg);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        if (isInitialized) fetchData(filters);
    }, [isInitialized, filters, fetchData]);

    useEffect(() => {
        const timer = setTimeout(() => {
            setFilters(prev => ({ ...prev, search: searchInput }));
        }, 400);
        return () => clearTimeout(timer);
    }, [searchInput]);

    const formatAmount = (amt: number | null | undefined) => {
        if (amt === null || amt === undefined) return '';
        const val = Math.abs(amt);
        if (val === 0) return '0.00';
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

    const flatRows = useMemo(() => {
        if (!report || !report.groups) return [];
        const search = (filters.search || '').toLowerCase();
        const rows: ExtendedRow[] = [];

        report.groups.forEach((group, gIdx) => {
            const groupMatches = group.subTypeLabel.toLowerCase().includes(search);
            const filteredLines = group.rows.filter(r =>
                groupMatches ||
                (r.transactionDetails || '').toLowerCase().includes(search) ||
                (r.transactionNumber || '').toLowerCase().includes(search) ||
                (r.account || '').toLowerCase().includes(search)
            );

            if (filteredLines.length > 0 || groupMatches) {
                // Header Row
                rows.push({
                    id: `group-${gIdx}-header`,
                    isHeader: true,
                    subTypeLabel: group.subTypeLabel
                });

                // Opening Balance Row
                rows.push({
                    id: `group-${gIdx}-opening`,
                    isOpening: true,
                    subTypeLabel: 'Opening Balance',
                    amount: group.openingBalance,
                    amountType: group.openingBalanceType
                });

                // Transaction Rows
                filteredLines.forEach((t, idx) => {
                    const rowAccount = t.account || ''; // safely get account property
                    rows.push({
                        ...t,
                        account: rowAccount,
                        id: `group-${gIdx}-trans-${idx}`,
                        subTypeLabel: group.subTypeLabel
                    });
                });

                // Closing Balance Row
                rows.push({
                    id: `group-${gIdx}-closing`,
                    isClosing: true,
                    subTypeLabel: 'Closing Balance',
                    amount: group.closingBalance,
                    amountType: group.closingBalanceType
                });
            }
        });

        return rows;
    }, [report, filters.search]);

    const columns: ReportColumn<ExtendedRow>[] = [
        {
            key: 'date',
            label: 'Date',
            render: (r) => {
                if (r.isHeader) return <span className="font-bold text-[#0F172A] text-[14px]">{r.subTypeLabel}</span>;
                if (r.isOpening) return <span className="text-[13px] font-bold text-[#0F172A] pl-6 py-2 block">As On {formatDate(report?.startDate || filters.startDate)}</span>;
                if (r.isClosing) return <span className="text-[13px] font-bold text-[#0F172A] pl-6 py-2 block">As On {formatDate(report?.endDate || filters.endDate)}</span>;
                return <span className="text-[12px] font-bold text-[#64748B]">{formatDate(r.date)}</span>;
            }
        },
        {
            key: 'account',
            label: 'Account',
            render: (r) => {
                if (r.isHeader) return null;
                if (r.isOpening) return <span className="text-[13px] font-bold text-[#0F172A]">Opening Balance</span>;
                if (r.isClosing) return <span className="text-[13px] font-bold text-[#0F172A]">Closing Balance</span>;
                return <span className="text-[13px] text-[#1E293B] font-medium">{r.account || ''}</span>;
            }
        },
        {
            key: 'transactionDetails',
            label: 'Transaction Details',
            render: (r) => {
                if (r.isHeader || r.isOpening || r.isClosing) return null;
                return <span className="text-[13px] text-[#64748B] line-clamp-1">{r.transactionDetails || '—'}</span>;
            }
        },
        {
            key: 'transactionType',
            label: 'Transaction Type',
            render: (r) => {
                if (r.isHeader || r.isOpening || r.isClosing) return null;
                return <span className="text-[13px] text-[#64748B]">{r.transactionType || '—'}</span>;
            }
        },
        {
            key: 'transactionNumber',
            label: 'Transaction#',
            render: (r) => {
                if (r.isHeader || r.isOpening || r.isClosing) return null;
                return <span className="text-[13px] text-[#64748B]">{r.transactionNumber || '—'}</span>;
            }
        },
        {
            key: 'referenceNumber',
            label: 'Reference#',
            render: (r) => {
                if (r.isHeader || r.isOpening || r.isClosing) return null;
                return <span className="text-[13px] text-[#64748B]">{r.referenceNumber || '—'}</span>;
            }
        },
        {
            key: 'debit',
            label: 'Debit',
            align: 'right',
            render: (r) => {
                if (r.isHeader || r.isOpening || r.isClosing) return null;
                return <span className="text-[13px] text-[#1E293B] whitespace-nowrap">{r.debit != null ? formatAmount(r.debit) : ''}</span>;
            }
        },
        {
            key: 'credit',
            label: 'Credit',
            align: 'right',
            render: (r) => {
                if (r.isHeader || r.isOpening || r.isClosing) return null;
                return <span className="text-[13px] text-[#1E293B] whitespace-nowrap">{r.credit != null ? formatAmount(r.credit) : ''}</span>;
            }
        },
        {
            key: 'amount',
            label: 'Amount',
            align: 'right',
            render: (r) => {
                if (r.isHeader) return null;
                if (r.isOpening || r.isClosing) {
                    return <span className="text-[14px] font-bold text-[#0F172A] whitespace-nowrap">₹{formatAmount(r.amount)}</span>;
                }
                if (r.amount === null || r.amount === undefined) return null;
                return <span className="text-[13px] text-[#1E293B] whitespace-nowrap">{formatAmount(r.amount)} {r.amountType}</span>;
            }
        }
    ];

    const handleExport = async (_params: ExportParams) => {
        if (!flatRows || flatRows.length === 0) return;
        try {
            setExportLoading(true);

            const rawRows = flatRows.map((r: ExtendedRow) => {
                let amountStr = '';

                if (r.isOpening) {
                    amountStr = `${formatAmount(r.amount)}${r.amountType && r.amount !== 0 ? ` ${r.amountType}` : ''}`;
                } else if (r.isClosing) {
                    amountStr = `₹${formatAmount(r.amount)}`;
                } else if (!r.isHeader) {
                    amountStr = r.amount == null ? '' : `${formatAmount(r.amount)}${r.amountType ? ` ${r.amountType}` : ''}`;
                }

                return {
                    isHeader: r.isHeader,
                    date: (r.isHeader) ? r.subTypeLabel || '' : (r.isOpening || r.isClosing ? `As On ${formatDate(r.isOpening ? (report?.startDate || filters.startDate) : (report?.endDate || filters.endDate))}` : formatDate(r.date)),
                    account: (r.isHeader) ? '' : (r.isOpening ? 'Opening Balance' : r.isClosing ? 'Closing Balance' : (r.account || '')),
                    transactionDetails: r.transactionDetails || '',
                    transactionType: r.transactionType || '',
                    transactionNumber: r.transactionNumber || '',
                    referenceNumber: r.referenceNumber || '',
                    debit: (r.debit != null) ? formatAmount(r.debit) : '',
                    credit: (r.credit != null) ? formatAmount(r.credit) : '',
                    amount: amountStr
                };
            });

            const exportData: ExportData = {
                storeName: 'Koduvali Furniture',
                dateRange: `${filters.startDate} to ${filters.endDate}`,
                summary: [],
                columns: [
                    { key: 'date', label: 'Date' },
                    { key: 'account', label: 'Account' },
                    { key: 'transactionDetails', label: 'Transaction Details' },
                    { key: 'transactionType', label: 'Transaction Type' },
                    { key: 'transactionNumber', label: 'Transaction#' },
                    { key: 'referenceNumber', label: 'Reference#' },
                    { key: 'debit', label: 'Debit' },
                    { key: 'credit', label: 'Credit' },
                    { key: 'amount', label: 'Amount' }
                ],
                rows: rawRows
            };

            const filename = `Account_Type_Transactions_${filters.startDate}_to_${filters.endDate}`;
            if (_params.fileType === 'pdf') generatePDF(exportData, filename, 'Account Type Transactions Report');
            else if (_params.fileType === 'xls') generateXLS(exportData, filename);
            else generateCSV(exportData, filename);

            setShowExportModal(false);
        } catch (err) {
            console.error('Export failed:', err);
        } finally {
            setExportLoading(false);
        }
    };

    return (
        <DashboardProvider>
            <DashboardLayout>
                <DashboardHeader />
                <div className="flex flex-col gap-4 mb-6 font-['DM_Sans']">
                    <Link href="/dashboard/accounting/reports" className="flex items-center gap-1 text-sm text-[#64748B] hover:text-[#4F46E5] transition-colors w-fit"><ChevronLeft size={16} /> Back to Reports</Link>
                    <h2 className="text-xl lg:text-[26px] font-bold text-[#0F172A] tracking-[-0.02em]">Account Type Transactions</h2>
                </div>

                <div className="mx-auto mb-[48px] relative flex w-full flex-col gap-[26px] rounded-2xl bg-white px-8 pb-8 pt-10 shadow-[0_10px_30px_rgba(15,23,42,0.05)] border border-gray-100">
                    <ReportSearchActions searchQuery={searchInput} onSearchChange={setSearchInput} placeholder="Search by type, sub-type, details..." onFilterClick={() => setShowFilters(!showFilters)} onExportClick={() => setShowExportModal(true)} isFilterActive={showFilters} />

                    {/* sliding filter panel */}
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
                                        onChange={(val: string) => setTempFilters(p => ({ ...p, sourceType: val }))}
                                        className="flex-1 min-w-[200px] max-w-[240px]"
                                    />
                                    <div className="h-11 flex items-center gap-3 ml-auto">
                                        <button
                                            onClick={() => {
                                                const defaultFilters = {
                                                    startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
                                                    endDate: new Date().toISOString().split('T')[0],
                                                    search: '',
                                                    sourceType: ''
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
                            <div className="flex items-center justify-center py-40"><Loader2 className="animate-spin text-[#4F46E5]" size={40} /></div>
                        ) : (
                            <div className="min-w-[1000px] overflow-x-auto">
                                <ReportTable columns={columns} records={flatRows} loading={false} error={error} gridTemplate={GRID_TEMPLATE} emptyMessage="No transactions found" />
                            </div>
                        )}
                    </div>
                </div>
                <ExportModal isOpen={showExportModal} onClose={() => setShowExportModal(false)} onExport={handleExport} loading={exportLoading} />
            </DashboardLayout>
        </DashboardProvider>
    );
};

export default AccountTypeTransactionsReportPage;
