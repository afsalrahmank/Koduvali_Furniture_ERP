'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';
import DashboardLayout from '@/app/dashboard/components/DashboardLayout';
import DashboardHeader from '@/app/dashboard/components/DashboardHeader';
import { DashboardProvider } from '@/app/dashboard/context/DashboardContext';
import { FilterSelect, ExportModal, type ExportParams, ReportTable, type ReportColumn, ReportSearchActions } from '@/app/dashboard/reports/components';
import { generateCSV, generateXLS, generatePDF, type ExportData } from '@/app/dashboard/reports/utils/exportUtils';
import { getJournalEntriesReport, JournalEntryRow } from '../services/accountingReportsApi';
import { useAuthContext } from '@/context/AuthContext';

// 10-column layout: Date, Journal ID, Ref #, Type, Source, Contact, Narration, Status, Debit, Credit
const GRID_TEMPLATE = "100px 110px 105px 75px 135px 130px minmax(180px, 1.5fr) 80px 160px 160px";

// Helper: Format source/transaction types nicely
const formatSource = (val?: string) => {
    if (!val) return 'Manual';
    const s = val.toLowerCase().replace(/_/g, ' ');
    if (s.includes('customer') || s.includes('payment in')) return 'Customer Payment';
    if (s.includes('vendor') || s.includes('payment out')) return 'Vendor Payment';
    if (s.includes('sales return')) return 'Sales Return';
    if (s.includes('purchase return')) return 'Purchase Return';
    if (s.includes('invoice') || s.includes('sales')) return 'Invoice';
    if (s.includes('bill') || s.includes('purchase')) return 'Bill';
    if (s.includes('reversal')) return 'Reversal';
    return s.replace(/\b\w/g, c => c.toUpperCase());
};

const getSourceBadgeStyle = (raw?: string) => {
    const s = (raw || '').toLowerCase();
    if (s.includes('reversal')) {
        return 'bg-rose-50 text-rose-600 border-rose-200';
    }
    if (s.includes('customer') || s.includes('payment_in') || s.includes('payment in')) {
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
    if (s.includes('vendor') || s.includes('payment_out') || s.includes('payment out')) {
        return 'bg-purple-50 text-purple-700 border-purple-200';
    }
    if (s.includes('invoice') || s.includes('sales')) {
        return 'bg-blue-50 text-blue-700 border-blue-200';
    }
    if (s.includes('bill') || s.includes('purchase')) {
        return 'bg-amber-50 text-amber-700 border-amber-200';
    }
    return 'bg-gray-50 text-gray-700 border-gray-200';
};

const JournalEntriesReportPage = () => {
    const { isInitialized } = useAuthContext();
    const [isLoading, setIsLoading] = useState(true);
    const [entries, setEntries] = useState<JournalEntryRow[]>([]);
    const [error, setError] = useState<string | null>(null);

    // Filters
    const [showFilters, setShowFilters] = useState(false);
    const [searchInput, setSearchInput] = useState('');
    const [filters, setFilters] = useState({
        startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
        endDate: new Date().toISOString().split('T')[0],
        sourceType: '',
        entryType: '',
        search: ''
    });
    const [tempFilters, setTempFilters] = useState(filters);

    const [showExportModal, setShowExportModal] = useState(false);
    const [exportLoading, setExportLoading] = useState(false);

    const fetchData = useCallback(async (activeFilters: typeof filters) => {
        setIsLoading(true);
        setError(null);
        try {
            const data = await getJournalEntriesReport(activeFilters);
            console.log('[Journal Entries] API Response:', data);

            const rawRows: JournalEntryRow[] = Array.isArray(data) ? data : (data?.rows || []);
            let processedRows = rawRows;

            if (activeFilters.search) {
                const search = activeFilters.search.toLowerCase();
                processedRows = rawRows.filter(r =>
                    (r.entryNumber && r.entryNumber.toLowerCase().includes(search)) ||
                    (r.sourceNumber && r.sourceNumber.toLowerCase().includes(search)) ||
                    (r.referenceNo && r.referenceNo.toLowerCase().includes(search)) ||
                    (r.narration && r.narration.toLowerCase().includes(search)) ||
                    (r.contactName && r.contactName.toLowerCase().includes(search)) ||
                    (r.entryType && r.entryType.toLowerCase().includes(search)) ||
                    (r.transactionType && r.transactionType.toLowerCase().includes(search)) ||
                    (r.sourceType && r.sourceType.toLowerCase().includes(search)) ||
                    (r.status && r.status.toLowerCase().includes(search))
                );
            }

            if (activeFilters.sourceType) {
                const st = activeFilters.sourceType.toLowerCase();
                processedRows = processedRows.filter(r =>
                    (r.sourceType && r.sourceType.toLowerCase().includes(st)) ||
                    (r.transactionType && r.transactionType.toLowerCase().includes(st))
                );
            }

            if (activeFilters.entryType) {
                processedRows = processedRows.filter(r =>
                    (r.entryType || '').toUpperCase() === activeFilters.entryType.toUpperCase()
                );
            }

            setEntries(processedRows);
        } catch (err: unknown) {
            const errorMsg = err instanceof Error ? err.message : 'Failed to load report data';
            console.error('[Journal Entries] Fetch error:', err);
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
        if (amt === undefined || amt === null || isNaN(amt) || amt === 0) return '—';
        return `₹ ${Math.abs(amt).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    };

    const formatDate = (dateStr: string) => {
        if (!dateStr) return '—';
        try {
            return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
        } catch {
            return dateStr;
        }
    };

    const handleExport = async (params: ExportParams) => {
        try {
            setExportLoading(true);
            const exportData: ExportData = {
                storeName: 'Koduvali Furniture',
                dateRange: `${filters.startDate} to ${filters.endDate}`,
                summary: [
                    { label: 'Total Entries', value: String(entries.length) },
                    { label: 'Total Debit', value: formatAmount(entries.reduce((sum, r) => sum + (r.totalDebit || r.debit || 0), 0)) },
                    { label: 'Total Credit', value: formatAmount(entries.reduce((sum, r) => sum + (r.totalCredit || r.credit || 0), 0)) }
                ],
                columns: [
                    { key: 'date', label: 'Date' },
                    { key: 'entryNumber', label: 'Journal ID' },
                    { key: 'reference', label: 'Ref #' },
                    { key: 'entryType', label: 'Type' },
                    { key: 'source', label: 'Source' },
                    { key: 'contact', label: 'Contact' },
                    { key: 'narration', label: 'Narration' },
                    { key: 'status', label: 'Status' },
                    { key: 'debit', label: 'Debit' },
                    { key: 'credit', label: 'Credit' }
                ],
                rows: entries.map(row => ({
                    date: formatDate(row.entryDate),
                    entryNumber: row.entryNumber,
                    reference: row.sourceNumber || row.referenceNo || '-',
                    entryType: (row.entryType || 'MANUAL').toUpperCase() === 'AUTO' ? 'Auto' : 'Manual',
                    source: formatSource(row.transactionType || row.sourceType),
                    contact: row.contactName || '-',
                    narration: row.narration || '-',
                    status: (row.status || 'POSTED').toUpperCase() === 'VOID' ? 'Void' : (row.status || 'POSTED').toUpperCase() === 'DRAFT' ? 'Draft' : 'Posted',
                    debit: formatAmount(row.totalDebit ?? row.debit),
                    credit: formatAmount(row.totalCredit ?? row.credit)
                }))
            };

            const filename = `Journal_Entries_${filters.startDate}_to_${filters.endDate}`;
            if (params.fileType === 'pdf') generatePDF(exportData, filename, 'Journal Entries Report');
            else if (params.fileType === 'xls') generateXLS(exportData, filename);
            else generateCSV(exportData, filename);

            setShowExportModal(false);
        } catch (err) {
            console.error('Export failed:', err);
        } finally {
            setExportLoading(false);
        }
    };

    const columns: ReportColumn<JournalEntryRow>[] = [
        {
            key: 'date',
            label: 'Date',
            render: (r) => <span className="text-[13px] text-[#64748B] font-['Inter'] whitespace-nowrap">{formatDate(r.entryDate)}</span>
        },
        {
            key: 'entryNumber',
            label: 'Journal ID',
            render: (r) => {
                const journalId = r.journalEntryId || r.id;
                if (journalId) {
                    return (
                        <Link 
                            href={`/dashboard/accounting/journals/${journalId}`}
                            className="text-[13px] font-bold text-[#4F46E5] hover:underline font-['Inter'] whitespace-nowrap transition-colors"
                        >
                            {r.entryNumber}
                        </Link>
                    );
                }
                return <span className="text-[13px] font-bold text-[#4F46E5] font-['Inter'] whitespace-nowrap">{r.entryNumber}</span>;
            }
        },
        {
            key: 'referenceNo',
            label: 'Ref #',
            render: (r) => (
                <span className="text-[13px] text-[#1E293B] font-medium font-['Inter'] truncate max-w-[105px]" title={r.sourceNumber || r.referenceNo || ''}>
                    {r.sourceNumber || r.referenceNo || '—'}
                </span>
            )
        },
        {
            key: 'entryType',
            label: 'Type',
            render: (r) => {
                const isAuto = (r.entryType || '').toUpperCase() === 'AUTO';
                return (
                    <span className={`inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap border font-['DM_Sans'] ${
                        isAuto
                            ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}>
                        {isAuto ? 'Auto' : 'Manual'}
                    </span>
                );
            }
        },
        {
            key: 'source',
            label: 'Source',
            render: (r) => (
                <span className={`inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-[11px] font-medium whitespace-nowrap border font-['DM_Sans'] ${getSourceBadgeStyle(r.transactionType || r.sourceType)}`}>
                    {formatSource(r.transactionType || r.sourceType)}
                </span>
            )
        },
        {
            key: 'contactName',
            label: 'Contact',
            render: (r) => (
                r.contactName ? (
                    <span className="text-[13px] font-semibold text-[#0F172A] font-['Inter'] truncate max-w-[130px]" title={r.contactName}>
                        {r.contactName}
                    </span>
                ) : (
                    <span className="text-[13px] text-gray-400 font-['Inter']">—</span>
                )
            )
        },
        {
            key: 'narration',
            label: 'Narration',
            render: (r) => (
                <span className="text-[13px] text-[#555555] font-normal font-['Inter'] line-clamp-2 leading-relaxed" title={r.narration || ''}>
                    {r.narration && r.narration.trim() ? r.narration : '—'}
                </span>
            )
        },
        {
            key: 'status',
            label: 'Status',
            render: (r) => {
                const s = (r.status || 'POSTED').toUpperCase();
                const isVoid = s === 'VOID';
                const isDraft = s === 'DRAFT';
                return (
                    <span className={`inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap border font-['DM_Sans'] ${
                        isVoid
                            ? 'bg-rose-50 text-rose-600 border-rose-200'
                            : isDraft
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}>
                        {isVoid ? 'Reversed' : isDraft ? 'Draft' : 'Posted'}
                    </span>
                );
            }
        },
        {
            key: 'debit',
            label: 'Debit',
            align: 'right',
            render: (r) => <span className="text-[14px] font-bold text-[#0F172A] font-['Inter'] whitespace-nowrap">{formatAmount(r.totalDebit ?? r.debit)}</span>
        },
        {
            key: 'credit',
            label: 'Credit',
            align: 'right',
            render: (r) => <span className="text-[14px] font-bold text-[#0F172A] font-['Inter'] whitespace-nowrap">{formatAmount(r.totalCredit ?? r.credit)}</span>
        }
    ];

    const formatCurrency = (amt: number | undefined | null) => {
        const num = amt || 0;
        return `₹ ${Math.abs(num).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    };

    const renderTotals = () => {
        const grandDebit = entries.reduce((sum, r) => sum + (r.totalDebit || r.debit || 0), 0);
        const grandCredit = entries.reduce((sum, r) => sum + (r.totalCredit || r.credit || 0), 0);

        return (
            <div 
                className="grid gap-6 px-4 py-4 bg-gray-900 items-center text-white rounded-xl mt-6 shadow-xl font-['Inter']"
                style={{ gridTemplateColumns: GRID_TEMPLATE }}
            >
                <div className="col-span-8 text-xs font-black uppercase tracking-[0.2em] font-['DM_Sans'] text-white/70 pl-1">
                    Grand Totals ({entries.length} {entries.length === 1 ? 'Entry' : 'Entries'})
                </div>
                <div className="text-[15px] font-bold text-right text-white tracking-tight whitespace-nowrap">
                    {formatCurrency(grandDebit)}
                </div>
                <div className="text-[15px] font-bold text-right text-white tracking-tight whitespace-nowrap pr-1">
                    {formatCurrency(grandCredit)}
                </div>
            </div>
        );
    };

    return (
        <DashboardProvider>
            <DashboardLayout>
                <DashboardHeader />

                {/* Header */}
                <div className="flex flex-col gap-4 mb-6 font-['DM_Sans']">
                    <Link href="/dashboard/accounting/reports" className="flex items-center gap-1 text-sm text-[#64748B] hover:text-[#4F46E5] transition-colors w-fit">
                        <ChevronLeft size={16} />
                        Back to Reports
                    </Link>
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <div>
                            <h2 className="text-xl lg:text-[26px] font-bold text-[#0F172A] tracking-[-0.02em]">Journal Entries</h2>
                            <p className="text-sm text-[#64748B] mt-1 font-['Inter']">Comprehensive chronological journal entries report with transaction source & contact details</p>
                        </div>
                    </div>
                </div>

                {/* Table Card */}
                <div className="mx-auto mb-[48px] relative flex w-full max-w-[1550px] flex-col gap-[26px] rounded-2xl bg-white px-8 pb-8 pt-10 shadow-[0_10px_30px_rgba(15,23,42,0.05)] border border-gray-100">

                    <ReportSearchActions
                        searchQuery={searchInput}
                        onSearchChange={setSearchInput}
                        placeholder="Search by entry #, reference, source, contact, or narration..."
                        onFilterClick={() => setShowFilters(!showFilters)}
                        onExportClick={() => setShowExportModal(true)}
                        isFilterActive={showFilters}
                    />

                    {/* Filters Panel */}
                    <div className={`grid transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] ${showFilters ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 overflow-hidden'}`}>
                        <div className="min-h-0">
                            <div className="flex flex-col gap-5 pb-2">
                                <div className="h-px w-full border-b border-[#E9EDF7]" />
                                <div className="flex flex-wrap items-end gap-5">
                                    <div className="flex flex-col gap-2 flex-1 min-w-[170px] max-w-[210px]">
                                        <label className="text-[#0F172A] text-[15px] font-bold leading-[20px] tracking-[-0.02em]">
                                            From Date
                                        </label>
                                        <input
                                            type="date"
                                            value={tempFilters.startDate}
                                            onChange={(e) => setTempFilters(p => ({ ...p, startDate: e.target.value }))}
                                            className="w-full h-11 rounded-xl border border-gray-200 bg-white px-4 text-[14px] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 shadow-sm"
                                        />
                                    </div>
                                    <div className="flex flex-col gap-2 flex-1 min-w-[170px] max-w-[210px]">
                                        <label className="text-[#0F172A] text-[15px] font-bold leading-[20px] tracking-[-0.02em]">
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
                                        label="Entry Type"
                                        value={tempFilters.entryType}
                                        options={[
                                            { label: 'All Types', value: '' },
                                            { label: 'Auto', value: 'AUTO' },
                                            { label: 'Manual', value: 'MANUAL' }
                                        ]}
                                        onChange={(val) => setTempFilters(p => ({ ...p, entryType: val }))}
                                        className="flex-1 min-w-[150px] max-w-[180px]"
                                        labelClassName="text-[#0F172A] text-[15px] font-bold leading-[20px] tracking-[-0.02em]"
                                    />
                                    <FilterSelect
                                        label="Source"
                                        value={tempFilters.sourceType}
                                        options={[
                                            { label: 'All Sources', value: '' },
                                            { label: 'Sales Invoice', value: 'sales_invoice' },
                                            { label: 'Purchase Invoice / Bill', value: 'purchase_invoice' },
                                            { label: 'Customer Payment (Payment In)', value: 'payment_in' },
                                            { label: 'Vendor Payment (Payment Out)', value: 'payment_out' },
                                            { label: 'Reversal', value: 'reversal' },
                                            { label: 'Sales Return', value: 'sales_return' },
                                            { label: 'Purchase Return', value: 'purchase_return' },
                                            { label: 'Manual Journal', value: 'manual' }
                                        ]}
                                        onChange={(val) => setTempFilters(p => ({ ...p, sourceType: val }))}
                                        className="flex-1 min-w-[190px] max-w-[240px]"
                                        labelClassName="text-[#0F172A] text-[15px] font-bold leading-[20px] tracking-[-0.02em]"
                                    />
                                    <div className="h-11 flex items-center gap-3 ml-auto">
                                        <button
                                            onClick={() => {
                                                const defaultFilters = {
                                                    startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
                                                    endDate: new Date().toISOString().split('T')[0],
                                                    sourceType: '',
                                                    entryType: '',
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
                                            className="h-11 px-8 bg-[#4F46E5] text-white rounded-xl text-sm font-bold shadow-md hover:bg-[#4338CA] transition-all active:scale-95"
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
                                records={entries}
                                loading={false}
                                error={error}
                                gridTemplate={GRID_TEMPLATE}
                                minWidth="min-w-[1480px]"
                                rowPadding="px-4"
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

export default JournalEntriesReportPage;
