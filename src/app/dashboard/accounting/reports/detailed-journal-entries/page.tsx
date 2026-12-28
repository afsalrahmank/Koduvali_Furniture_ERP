'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { ChevronLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';
import DashboardLayout from '@/app/dashboard/components/DashboardLayout';
import DashboardHeader from '@/app/dashboard/components/DashboardHeader';
import { DashboardProvider } from '@/app/dashboard/context/DashboardContext';
import { FilterSelect, ExportModal, type ExportParams, ReportTable, type ReportColumn, ReportSearchActions } from '@/app/dashboard/reports/components';
import { generateCSV, generateXLS, generatePDF, type ExportData } from '@/app/dashboard/reports/utils/exportUtils';
import { getDetailedJournalEntriesReport, DetailedJournalEntryRow } from '../services/accountingReportsApi';
import { useAuthContext } from '@/context/AuthContext';

const GRID_TEMPLATE = "grid-cols-[1fr_1.5fr_1.2fr_1fr_1fr]";

interface FlatRow {
    id: string;
    entryDate: string;
    entryNumber: string;
    accountName: string;
    accountCode: string;
    narration?: string;
    debit: number;
    credit: number;
    isFirst: boolean;
    sourceType?: string;
    transactionType?: string;
}

const DetailedJournalEntriesReportPage = () => {
    const { isInitialized } = useAuthContext();
    const [isLoading, setIsLoading] = useState(true);
    const [entries, setEntries] = useState<DetailedJournalEntryRow[]>([]);
    const [error, setError] = useState<string | null>(null);

    // Filters
    const [showFilters, setShowFilters] = useState(false);
    const [searchInput, setSearchInput] = useState('');
    const [filters, setFilters] = useState({
        startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
        endDate: new Date().toISOString().split('T')[0],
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
            const data = await getDetailedJournalEntriesReport(activeFilters);
            console.log('[Detailed Journal Entries] API Response:', data);

            const rawRows = data?.groups || [];
            let processedRows = rawRows;

            if (activeFilters.search) {
                const search = activeFilters.search.toLowerCase();
                processedRows = rawRows.filter(r =>
                    (r.entryNumber && r.entryNumber.toLowerCase().includes(search)) ||
                    (r.sourceNumber && r.sourceNumber.toLowerCase().includes(search)) ||
                    (r.narration && r.narration.toLowerCase().includes(search)) ||
                    (r.contactName && r.contactName.toLowerCase().includes(search)) ||
                    (r.lines && r.lines.some(l =>
                        (l.accountName && l.accountName.toLowerCase().includes(search)) ||
                        (l.accountCode && l.accountCode.toLowerCase().includes(search)) ||
                        (l.narration && l.narration.toLowerCase().includes(search))
                    ))
                );
            }

            if (activeFilters.sourceType) {
                processedRows = processedRows.filter(r => r.sourceType === activeFilters.sourceType);
            }

            setEntries(processedRows);
        } catch (err: unknown) {
            const errorMsg = err instanceof Error ? err.message : 'Failed to load report data';
            console.error('[Detailed Journal Entries] Fetch error:', err);
            setError(errorMsg);
            setEntries([]);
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

    const formatAmount = (amt: number | undefined | null) => {
        if (!amt) return '—';
        return `₹ ${Math.abs(amt).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    };

    const formatDate = (dateStr: string) => {
        if (!dateStr) return '—';
        // Check if string contains spaces (like 'Fri Apr 24'), skip rigorous formatting if it hits parser issues
        if (dateStr.length < 11 && !dateStr.includes('-')) return dateStr;

        try {
            return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
        } catch {
            return dateStr;
        }
    };

    const flatRows = useMemo(() => {
        if (!Array.isArray(entries)) return [];
        return entries.flatMap((e, i) => (e.lines || []).map((l, idx) => ({
            ...l,
            id: `${e.journalEntryId || i}-${idx}`,
            entryDate: e.entryDate,
            entryNumber: e.entryNumber,
            debit: l.debit || 0,
            credit: l.credit || 0,
            isFirst: idx === 0,
            sourceType: e.sourceType,
            transactionType: e.transactionType
        } as FlatRow)));
    }, [entries]);

    const handleExport = async (params: ExportParams) => {
        try {
            setExportLoading(true);
            const exportData: ExportData = {
                storeName: 'Koduvali Furniture',
                dateRange: `${filters.startDate} to ${filters.endDate}`,
                summary: [
                    { label: 'Total Entries', value: String(entries.length) },
                    { label: 'Total Debit', value: formatAmount(flatRows.reduce((sum, r) => sum + r.debit, 0)) },
                    { label: 'Total Credit', value: formatAmount(flatRows.reduce((sum, r) => sum + r.credit, 0)) }
                ],
                columns: [
                    { key: 'date', label: 'Date' },
                    { key: 'entryNumber', label: 'Entry #' },
                    { key: 'accountName', label: 'Account' },
                    { key: 'debit', label: 'Debit' },
                    { key: 'credit', label: 'Credit' }
                ],
                rows: flatRows.map(row => ({
                    date: row.isFirst ? formatDate(row.entryDate) : '',
                    entryNumber: row.isFirst ? row.entryNumber : '',
                    accountName: row.accountName,
                    debit: formatAmount(row.debit),
                    credit: formatAmount(row.credit)
                }))
            };

            const filename = `Detailed_Journal_Entries_${filters.startDate}_to_${filters.endDate}`;
            if (params.fileType === 'pdf') generatePDF(exportData, filename, 'Detailed Journal Entries Report');
            else if (params.fileType === 'xls') generateXLS(exportData, filename);
            else generateCSV(exportData, filename);

            setShowExportModal(false);
        } catch (err) {
            console.error('Export failed:', err);
        } finally {
            setExportLoading(false);
        }
    };

    const columns: ReportColumn<FlatRow>[] = [
        {
            key: 'header',
            label: 'Journal Entry',
            render: (r) => (
                <div className="flex flex-col gap-0.5">
                    {r.isFirst && (
                        <>
                            <span className="text-[14px] font-bold text-[#4F46E5] font-['Inter']">{r.entryNumber}</span>
                            <span className="text-[11px] text-[#94A3B8] font-black uppercase font-['DM_Sans'] tracking-wider">{formatDate(r.entryDate)}</span>
                        </>
                    )}
                </div>
            )
        },
        {
            key: 'account',
            label: 'Particulars',
            render: (r) => (
                <div className="flex flex-col gap-0.5 max-w-[240px]">
                    <span className="text-[14px] font-bold text-[#1E293B] font-['Inter'] truncate">{r.accountName}</span>
                    <span className="text-[11px] text-[#64748B] font-medium italic truncate" title={r.narration}>{r.narration || ''}</span>
                </div>
            )
        },
        {
            key: 'type',
            label: 'Type',
            render: (r) => (
                <div className="pt-2">
                    {r.isFirst && (
                        <span className="px-2.5 py-1 rounded-full bg-gray-50 text-[11px] font-bold text-[#64748B] uppercase tracking-[0.05em] font-['DM_Sans']">
                            {r.transactionType || r.sourceType?.replace('_', ' ') || 'Manual Journal'}
                        </span>
                    )}
                </div>
            )
        },
        {
            key: 'debit',
            label: 'Debit',
            align: 'right',
            render: (r) => <span className="text-[14px] font-black text-[#1E293B] font-['Inter']">{formatAmount(r.debit)}</span>
        },
        {
            key: 'credit',
            label: 'Credit',
            align: 'right',
            render: (r) => <span className="text-[14px] font-black text-[#1E293B] font-['Inter']">{formatAmount(r.credit)}</span>
        }
    ];

    const renderTotals = () => {
        const totalDebit = flatRows.reduce((sum, r) => sum + r.debit, 0);
        const totalCredit = flatRows.reduce((sum, r) => sum + r.credit, 0);

        return (
            <div className={`grid ${GRID_TEMPLATE} gap-6 px-10 py-6 bg-gray-900 items-center text-white sticky bottom-0 z-10 shadow-2xl rounded-xl mt-6`}>
                <div className="col-span-3 text-xs font-black uppercase tracking-[0.2em] font-['DM_Sans'] pl-2 text-white/60">Grand Totals</div>
                <div className="text-[18px] font-black text-right text-white font-['Inter'] tracking-tight whitespace-nowrap">
                    {formatAmount(totalDebit)}
                </div>
                <div className="text-[18px] font-black text-right text-white font-['Inter'] tracking-tight whitespace-nowrap">
                    {formatAmount(totalCredit)}
                </div>
            </div>
        );
    };

    return (
        <DashboardProvider>
            <DashboardLayout>
                <DashboardHeader />

                <div className="flex flex-col gap-4 mb-6 font-['DM_Sans']">
                    <Link href="/dashboard/accounting/reports" className="flex items-center gap-1 text-sm text-[#64748B] hover:text-[#4F46E5] transition-colors w-fit">
                        <ChevronLeft size={16} />
                        Back to Reports
                    </Link>
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <h2 className="text-xl lg:text-[26px] font-bold text-[#0F172A] tracking-[-0.02em]">Detailed Journal Entries</h2>
                    </div>
                </div>

                <div className="mx-auto mb-[48px] relative flex w-full max-w-[1180px] flex-col gap-[26px] rounded-2xl bg-white px-12 pb-8 pt-10 shadow-[0_10px_30px_rgba(15,23,42,0.05)] border border-gray-100">
                    <ReportSearchActions
                        searchQuery={searchInput}
                        onSearchChange={setSearchInput}
                        placeholder="Search by entry #, account or narration..."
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
                                        className="flex-1 min-w-[200px] max-w-[280px]"
                                        labelClassName="text-[#0F172A] text-[16px] font-bold leading-[21px] tracking-[-0.02em]"
                                    />
                                    <div className="h-11 flex items-center gap-3 ml-auto">
                                        <button
                                            onClick={() => {
                                                const defaultFilters = {
                                                    startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
                                                    endDate: new Date().toISOString().split('T')[0],
                                                    sourceType: '',
                                                    search: ''
                                                };
                                                setTempFilters(defaultFilters);
                                                setFilters(defaultFilters);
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

                    <div className="w-full">
                        {isLoading ? (
                            <div className="flex items-center justify-center py-40">
                                <Loader2 className="animate-spin text-[#4F46E5]" size={40} />
                            </div>
                        ) : (
                            <ReportTable
                                columns={columns}
                                records={flatRows}
                                loading={false}
                                error={error}
                                gridTemplate={GRID_TEMPLATE}
                                emptyMessage="No journal entries found for the selected period."
                                totals={{ render: renderTotals }}
                            />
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

export default DetailedJournalEntriesReportPage;
