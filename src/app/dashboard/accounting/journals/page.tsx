"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { PlusCircle, Search, Funnel, SquareArrowOutUpRight, Loader2, Pencil, Trash2 } from 'lucide-react';
import DashboardLayout, { CardGrid } from "../../components/DashboardLayout";
import DashboardHeader from "../../components/DashboardHeader";
import { DashboardProvider } from "../../context/DashboardContext";
import {
    ExportModal,
    FilterSelect,
    type ExportParams,
} from "@/app/dashboard/reports/components";
import {
    generateCSV,
    generateXLS,
    generatePDF,
    type ExportData,
} from "@/app/dashboard/reports/utils/exportUtils";
import { ManualJournalModal } from "./components/ManualJournalModal";
import { getJournalEntries, postJournalEntry, deleteJournalEntry, JournalEntry } from "./services/journalEntriesApi";
import { useAuthContext } from "@/context/AuthContext";

// ─── Types ────────────────────────────────────────────────────────────────────

interface FilterState {
    entryType: string;
    status: string;
    sourceType: string;
    startDate: string;
    endDate: string;
}

const EMPTY_FILTERS: FilterState = {
    entryType: '',
    status: '',
    sourceType: '',
    startDate: '',
    endDate: '',
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const getStatusClasses = (status: JournalEntry['status']): string => {
    switch (status) {
        case 'POSTED':
            return 'bg-[rgba(16,185,129,0.1)] border-[#10B981] text-[#10B981]';
        case 'DRAFT':
            return 'bg-[rgba(255,204,0,0.1)] border-[#FFCC00] text-[#B7791F]';
        case 'VOID':
            return 'bg-[rgba(79,70,229,0.05)] border-[#4F46E5] text-[#4F46E5]';
        default:
            return 'bg-[rgba(156,163,175,0.1)] border-[#9CA3AF] text-[#6B7280]';
    }
};

const formatStatus = (status: JournalEntry['status'] | string): string => {
    if (!status) return '';
    const s = status.toUpperCase();
    if (s === 'VOID') return 'Reversed';
    return status.charAt(0) + status.slice(1).toLowerCase();
};

const getTypeClasses = (type: JournalEntry['entryType']): string => {
    return type === 'AUTO'
        ? 'bg-[rgba(99,102,241,0.08)] border-[#6366F1] text-[#6366F1]'
        : 'bg-[rgba(245,158,11,0.08)] border-[#D97706] text-[#D97706]';
};

const formatDate = (iso: string): string => {
    const d = new Date(iso);
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const formatAmount = (amount: string | number): string => {
    const n = typeof amount === 'string' ? parseFloat(amount) : amount;
    return `₹ ${(isNaN(n) ? 0 : n).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
};

const hasActiveFilters = (f: FilterState): boolean =>
    !!(f.entryType || f.status || f.sourceType || f.startDate || f.endDate);

// Date, Journal ID, Narration, Type, Source, Debit, Credit, Status, Actions
const GRID_TEMPLATE = "grid-cols-[0.8fr_1fr_1.8fr_0.7fr_1.2fr_0.9fr_0.9fr_0.7fr_70px]";

// ─── Main Page ─────────────────────────────────────────────────────────────────

const JournalsPage = () => {
    const router = useRouter();
    const { isInitialized } = useAuthContext();

    // Search is sent directly to the API
    const [searchQuery, setSearchQuery] = useState('');
    const [searchInput, setSearchInput] = useState(''); // local input before debounce

    const [showFilters, setShowFilters] = useState(false);
    const [tempFilters, setTempFilters] = useState<FilterState>(EMPTY_FILTERS);
    const [activeFilters, setActiveFilters] = useState<FilterState>(EMPTY_FILTERS);

    const [entries, setEntries] = useState<JournalEntry[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [showExportModal, setShowExportModal] = useState(false);
    const [exportLoading, setExportLoading] = useState(false);
    const [showJournalModal, setShowJournalModal] = useState(false);
    const [editingEntry, setEditingEntry] = useState<JournalEntry | null>(null);
    const [isDeleting, setIsDeleting] = useState<string | null>(null);

    // Status Update Modal State
    const [statusUpdateTarget, setStatusUpdateTarget] = useState<JournalEntry | null>(null);
    const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

    const isFilterActive = hasActiveFilters(activeFilters);

    // ── Fetch ──────────────────────────────────────────────────────────────────

    const fetchEntries = useCallback(async (filters: FilterState, search: string) => {
        setIsLoading(true);
        setError(null);
        try {
            const data = await getJournalEntries({
                ...(filters.startDate && { startDate: filters.startDate }),
                ...(filters.endDate && { endDate: filters.endDate }),
                ...(filters.entryType && { entryType: filters.entryType }),
                ...(filters.status && { status: filters.status }),
                ...(filters.sourceType && { sourceType: filters.sourceType }),
                ...(search.trim() && { search: search.trim() }),
            });
            console.log('📥 Journal Entries Fetch Response:', data);
            setEntries(data);
        } catch (err) {
            console.error('Failed to fetch journal entries:', err);
            setError('Failed to load journal entries. Please try again.');
        } finally {
            setIsLoading(false);
        }
    }, []);

    // Initial load
    useEffect(() => {
        if (!isInitialized) return;
        fetchEntries(activeFilters, searchQuery);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isInitialized]);

    // Debounce search input → triggers API call
    useEffect(() => {
        const timer = setTimeout(() => {
            setSearchQuery(searchInput);
            if (isInitialized) fetchEntries(activeFilters, searchInput);
        }, 400);
        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchInput]);

    // ── Filter handlers ────────────────────────────────────────────────────────

    const handleApply = () => {
        setActiveFilters({ ...tempFilters });
        setShowFilters(false);
        fetchEntries(tempFilters, searchQuery);
    };

    const handleClear = () => {
        setTempFilters(EMPTY_FILTERS);
        setActiveFilters(EMPTY_FILTERS);
        fetchEntries(EMPTY_FILTERS, searchQuery);
    };

    // ── Manual journal ─────────────────────────────────────────────────────────

    const handleJournalSaved = () => {
        setShowJournalModal(false);
        setEditingEntry(null);
        // Refresh the list to show the newly created/updated entry
        fetchEntries(activeFilters, searchQuery);
    };

    const handleStatusUpdate = async (newStatus: 'POSTED' | 'DRAFT') => {
        if (!statusUpdateTarget) return;
        
        // As per the new backend route, we can only POST an entry.
        // If they click DRAFT while it is DRAFT, nothing will happen (button disabled).
        if (newStatus !== 'POSTED') return;

        setIsUpdatingStatus(true);
        try {
            await postJournalEntry(statusUpdateTarget.id);
            setEntries(prev => prev.map(e => e.id === statusUpdateTarget.id ? { ...e, status: newStatus } : e));
            setStatusUpdateTarget(null);
        } catch (err) {
            console.error('Failed to post entry', err);
            alert((err as Error).message || 'Failed to post entry');
        } finally {
            setIsUpdatingStatus(false);
        }
    };

    const handleDeleteEntry = async (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        if (!window.confirm('Are you sure you want to delete this journal entry? This action cannot be undone.')) return;
        setIsDeleting(id);
        try {
            await deleteJournalEntry(id);
            fetchEntries(activeFilters, searchQuery);
        } catch (err) {
            console.error('Failed to delete entry', err);
            alert((err as Error).message || 'Failed to delete entry');
        } finally {
            setIsDeleting(null);
        }
    };

    // ── Export ─────────────────────────────────────────────────────────────────

    const handleExport = async (params: ExportParams) => {
        try {
            setExportLoading(true);

            const storeInfo = typeof window !== 'undefined'
                ? JSON.parse(localStorage.getItem('store') || '{}')
                : {};
            const storeName = storeInfo.storeName || 'Koduvali Furniture';

            const fmtDate = (dateStr: string | undefined) => {
                if (!dateStr) return 'N/A';
                const [year, month, day] = dateStr.split('-');
                return `${day}/${month}/${year}`;
            };

            const exportData: ExportData = {
                storeName,
                dateRange: params.startDate && params.endDate
                    ? `${fmtDate(params.startDate)} to ${fmtDate(params.endDate)}`
                    : 'All Dates',
                summary: [
                    { label: 'Total Entries', value: String(entries.length) },
                ],
                columns: [
                    { key: 'date', label: 'Date' },
                    { key: 'entryNumber', label: 'Journal ID' },
                    { key: 'narration', label: 'Narration' },
                    { key: 'entryType', label: 'Type' },
                    { key: 'sourceType', label: 'Source' },
                    { key: 'totalDebit', label: 'Debit' },
                    { key: 'totalCredit', label: 'Credit' },
                    { key: 'status', label: 'Status' },
                ],
                rows: entries.map(j => ({
                    date: formatDate(j.entryDate),
                    entryNumber: j.entryNumber,
                    narration: j.narration,
                    entryType: j.entryType,
                    sourceType: j.sourceType ?? '-',
                    totalDebit: formatAmount(j.totalDebit),
                    totalCredit: formatAmount(j.totalCredit),
                    status: formatStatus(j.status),
                })),
            };

            const filename = `Journal_Report_${params.startDate || 'all'}_to_${params.endDate || 'all'}`;

            if (params.fileType === 'pdf') {
                generatePDF(exportData, filename, 'Journal Report');
            } else if (params.fileType === 'xls') {
                generateXLS(exportData, filename);
            } else {
                generateCSV(exportData, filename);
            }

            setShowExportModal(false);
        } catch (err) {
            console.error('Export error:', err);
        } finally {
            setExportLoading(false);
        }
    };

    // ── Render ─────────────────────────────────────────────────────────────────

    return (
        <DashboardProvider>
            <DashboardLayout>
                <DashboardHeader />

                {/* ── Page Header ── */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4 w-full">
                    <div>
                        <h2 className="text-xl lg:text-2xl font-bold text-[#1E293B] font-['DM_Sans'] tracking-[-0.02em]">
                            Journals
                        </h2>
                        <p className="text-sm text-[#64748B] mt-1 font-['DM_Sans']">
                            View and manage all accounting journal entries
                        </p>
                    </div>
                    <button
                        onClick={() => setShowJournalModal(true)}
                        className="flex items-center gap-2 px-6 py-2.5 bg-[#4F46E5] text-white rounded-xl text-sm font-bold hover:bg-[#4338CA] transition-all shadow-sm hover:shadow-md hover:scale-105 active:scale-95 whitespace-nowrap"
                    >
                        <PlusCircle size={18} />
                        New Manual Journal
                    </button>
                </div>

                <CardGrid>
                    {/* ── Table Card ── */}
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-50 w-full">

                        {/* ── Search + Filter/Export Row ── */}
                        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                            {/* Search */}
                            <div className="relative flex-1">
                                <div className="absolute inset-0 rounded-[12px] bg-[rgba(148,163,184,0.1)] pointer-events-none" />
                                <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none" size={16} />
                                <input
                                    type="search"
                                    value={searchInput}
                                    onChange={(e) => setSearchInput(e.target.value)}
                                    placeholder="Search by journal ID or narration..."
                                    className="relative h-[37px] w-full rounded-[12px] border-none bg-transparent pl-12 pr-4 text-[14px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none [&::-webkit-search-cancel-button]:appearance-none"
                                />
                            </div>
                            {/* Buttons */}
                            <div className="flex gap-3 flex-shrink-0">
                                <button
                                    type="button"
                                    onClick={() => setShowFilters(prev => !prev)}
                                    className={`inline-flex h-[36px] w-[125px] items-center justify-center gap-2 rounded-full border px-6 text-sm font-semibold transition-colors ${isFilterActive || showFilters
                                        ? 'border-[#4F46E5] bg-[rgba(79,70,229,0.1)] text-[#4F46E5]'
                                        : 'border-[#1E293B] border-opacity-60 bg-[rgba(30,41,59,0.05)] text-[#1E293B]'
                                        }`}
                                >
                                    <Funnel size={16} />
                                    Filters
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setShowExportModal(true)}
                                    className="inline-flex h-[36px] w-[125px] items-center justify-center gap-2 rounded-xl border border-[#4F46E5] border-opacity-60 bg-[rgba(79,70,229,0.05)] px-6 text-sm font-semibold text-[#4F46E5]"
                                >
                                    <SquareArrowOutUpRight size={16} />
                                    Export
                                </button>
                            </div>
                        </div>

                        {/* ── Expandable Filter Panel ── */}
                        <div
                            className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] ${showFilters ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
                        >
                            <div className={`flex flex-col gap-5 pb-2 min-h-0 ${showFilters ? '' : 'overflow-hidden'}`}>
                                <div className={`h-px w-full border-b border-[#E9EDF7] transition-opacity duration-500 ${showFilters ? 'opacity-100' : 'opacity-0'}`} />
                                <div className="flex flex-wrap items-end gap-4">

                                    {/* Entry Type */}
                                    <FilterSelect
                                        label="Type"
                                        value={tempFilters.entryType}
                                        options={[
                                            { label: "All Types", value: "" },
                                            { label: "Auto", value: "AUTO" },
                                            { label: "Manual", value: "MANUAL" }
                                        ]}
                                        onChange={(value: string) => setTempFilters(p => ({ ...p, entryType: value }))}
                                        className="flex-1 min-w-[180px] max-w-[220px]"
                                    />

                                    {/* Status */}
                                    <FilterSelect
                                        label="Status"
                                        value={tempFilters.status}
                                        options={[
                                            { label: "All Statuses", value: "" },
                                            { label: "Posted", value: "POSTED" },
                                            { label: "Draft", value: "DRAFT" },
                                            { label: "Reversed", value: "VOID" }
                                        ]}
                                        onChange={(value: string) => setTempFilters(p => ({ ...p, status: value }))}
                                        className="flex-1 min-w-[180px] max-w-[220px]"
                                    />

                                    {/* Source Type */}
                                    <FilterSelect
                                        label="Source"
                                        value={tempFilters.sourceType}
                                        options={[
                                            { label: "All Sources", value: "" },
                                            { label: "Sales Invoice", value: "sales_invoice" },
                                            { label: "Purchase Invoice", value: "purchase_invoice" },
                                            { label: "Sales Return", value: "sales_return" },
                                            { label: "Purchase Return", value: "purchase_return" },
                                            { label: "Payment In", value: "payment_in" },
                                            { label: "Payment Out", value: "payment_out" },
                                            { label: "Manual", value: "manual" }
                                        ]}
                                        onChange={(value: string) => setTempFilters(p => ({ ...p, sourceType: value }))}
                                        className="flex-1 min-w-[180px] max-w-[220px]"
                                    />

                                    {/* Date From */}
                                    <div className="flex flex-col gap-2 flex-1 min-w-[180px] max-w-[220px]">
                                        <label className="text-[#0F172A] text-[16px] font-semibold leading-[21px] tracking-[-0.02em]">From Date</label>
                                        <input
                                            type="date"
                                            value={tempFilters.startDate}
                                            onChange={(e) => setTempFilters(p => ({ ...p, startDate: e.target.value }))}
                                            className="w-full h-10 rounded-xl border border-gray-300 bg-white px-4 text-[16px] text-[#0F172A] focus:outline-none focus:ring-1 focus:ring-gray-700 transition-all font-['Inter']"
                                        />
                                    </div>

                                    {/* Date To */}
                                    <div className="flex flex-col gap-2 flex-1 min-w-[180px] max-w-[220px]">
                                        <label className="text-[#0F172A] text-[16px] font-semibold leading-[21px] tracking-[-0.02em]">To Date</label>
                                        <input
                                            type="date"
                                            value={tempFilters.endDate}
                                            onChange={(e) => setTempFilters(p => ({ ...p, endDate: e.target.value }))}
                                            className="w-full h-10 rounded-xl border border-gray-300 bg-white px-4 text-[16px] text-[#0F172A] focus:outline-none focus:ring-1 focus:ring-gray-700 transition-all font-['Inter']"
                                        />
                                    </div>

                                    {/* Action Buttons */}
                                    <div className="flex gap-3 flex-shrink-0">
                                        <button
                                            type="button"
                                            onClick={handleClear}
                                            className="inline-flex h-10 items-center justify-center rounded-full border border-gray-300 bg-white px-8 text-sm font-semibold text-[#64748B] transition-all hover:bg-gray-50"
                                        >
                                            Clear
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleApply}
                                            className="inline-flex h-10 items-center justify-center rounded-xl bg-[#4F46E5] px-8 text-sm font-semibold text-white whitespace-nowrap transition-all hover:bg-[#4338CA]"
                                        >
                                            Apply
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* ── Grid-based Table ── */}
                        <div className="flex flex-col gap-6 overflow-x-auto mt-4">
                            {isLoading ? (
                                <div className="flex items-center justify-center py-16 gap-3 text-[#94A3B8] text-sm font-['Inter']">
                                    <Loader2 size={18} className="animate-spin text-[#4F46E5]" />
                                    Loading journal entries…
                                </div>
                            ) : error ? (
                                <div className="flex flex-col items-center justify-center py-16 gap-3">
                                    <p className="text-red-500 text-sm font-['Inter']">{error}</p>
                                    <button
                                        onClick={() => fetchEntries(activeFilters, searchQuery)}
                                        className="px-5 py-2 bg-[#4F46E5] text-white text-sm font-bold rounded-xl hover:bg-[#4338CA] transition-all"
                                    >
                                        Retry
                                    </button>
                                </div>
                            ) : (
                                <>
                                    {/* Header */}
                                    <div className={`grid w-full items-center gap-6 text-[14px] font-medium text-[#94A3B8] tracking-[-0.02em] leading-[16px] ${GRID_TEMPLATE}`}>
                                        <div className="flex items-center justify-start">Date</div>
                                        <div className="flex items-center justify-start">Journal ID</div>
                                        <div className="flex items-center justify-start">Narration</div>
                                        <div className="flex items-center justify-start">Type</div>
                                        <div className="flex items-center justify-start">Source</div>
                                        <div className="flex items-center justify-center text-center">Debit</div>
                                        <div className="flex items-center justify-center text-center">Credit</div>
                                        <div className="flex items-center justify-end text-right">Status</div>
                                        <div className="flex items-center justify-end text-right">Action</div>
                                    </div>

                                    {/* Divider */}
                                    <div className="h-px w-full border-b border-[#E9EDF7]" />

                                    {/* Body */}
                                    <div className="flex flex-col gap-6">
                                        {entries.length === 0 ? (
                                            <div className="rounded-[16px] border border-dashed border-[#E5E7EB] py-10 text-center text-sm text-[#9CA3AF]">
                                                No journal entries found.
                                            </div>
                                        ) : (
                                            entries.map((entry) => (
                                                <div 
                                                    key={entry.id} 
                                                    onClick={() => router.push(`/dashboard/accounting/journals/${entry.id}`)}
                                                    className="border-b border-[#F3F4F6] pb-4 group cursor-pointer hover:bg-gray-50/50 transition-colors"
                                                >
                                                    <div className={`grid w-full items-center gap-6 text-[14px] ${GRID_TEMPLATE}`}>
                                                        {/* Date */}
                                                        <div className="flex items-center justify-start text-[#64748B] font-['Inter']">
                                                            {formatDate(entry.entryDate)}
                                                        </div>

                                                        {/* Journal ID */}
                                                        <div className="flex items-center justify-start font-bold leading-6 text-[#1E293B] font-['Inter'] group-hover:text-[#4F46E5] transition-colors">
                                                            {entry.entryNumber}
                                                        </div>

                                                        {/* Narration */}
                                                        <div className="flex items-center justify-start text-[#64748B] font-['Inter'] truncate" title={entry.narration}>
                                                            {entry.narration || '-'}
                                                        </div>

                                                        {/* Type */}
                                                        <div className="flex items-center justify-start">
                                                            <span className={`inline-flex items-center justify-center px-3 h-6 rounded-full border-[0.4px] font-['DM_Sans'] font-medium text-[11px] whitespace-nowrap ${getTypeClasses(entry.entryType)}`}>
                                                                {entry.entryType === 'AUTO' ? 'Auto' : 'Manual'}
                                                            </span>
                                                        </div>

                                                        {/* Source */}
                                                        <div className="flex items-center justify-start text-[#64748B] font-['Inter'] truncate">
                                                            {entry.sourceNumber
                                                                ? <span className="font-medium text-[#1E293B]">{entry.sourceNumber}</span>
                                                                : entry.sourceType && entry.sourceType !== 'manual'
                                                                    ? <span className="font-medium text-[#1E293B]">{entry.sourceType.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</span>
                                                                    : '-'
                                                            }
                                                        </div>

                                                        {/* Debit */}
                                                        <div className="flex items-center justify-center text-center font-bold text-[#1E293B] font-['Inter'] truncate px-2" title={formatAmount(entry.totalDebit)}>
                                                            <span className="truncate">{formatAmount(entry.totalDebit)}</span>
                                                        </div>

                                                        {/* Credit */}
                                                        <div className="flex items-center justify-center text-center font-bold text-[#1E293B] font-['Inter'] truncate px-2" title={formatAmount(entry.totalCredit)}>
                                                            <span className="truncate">{formatAmount(entry.totalCredit)}</span>
                                                        </div>

                                                        {/* Status */}
                                                        <div className="flex items-center justify-end relative">
                                                            {entry.entryType === 'AUTO' || entry.status === 'VOID' ? (
                                                                <span className={`inline-flex items-center justify-center px-3 h-6 rounded-full border-[0.4px] font-['DM_Sans'] font-medium text-[11px] whitespace-nowrap ${getStatusClasses(entry.status)}`}>
                                                                    {formatStatus(entry.status)}
                                                                </span>
                                                            ) : (
                                                                <button
                                                                    className={`hover:opacity-80 transition-opacity focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-[#4F46E5]/50 rounded-full`}
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        setStatusUpdateTarget(entry);
                                                                    }}
                                                                >
                                                                    <span className={`inline-flex items-center justify-center px-3 h-6 rounded-full border-[0.4px] font-['DM_Sans'] font-medium text-[11px] whitespace-nowrap ${getStatusClasses(entry.status)} cursor-pointer`}>
                                                                        {formatStatus(entry.status)}
                                                                    </span>
                                                                </button>
                                                            )}
                                                        </div>

                                                        {/* Actions */}
                                                        <div className="flex items-center justify-end gap-4 text-black">
                                                            {entry.entryType === 'MANUAL' && entry.status === 'DRAFT' && (
                                                                <>
                                                                    <button
                                                                        type="button"
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            setEditingEntry(entry);
                                                                            setShowJournalModal(true);
                                                                        }}
                                                                        className="p-1 hover:text-[#111827] transition-colors"
                                                                        title="Edit Entry"
                                                                    >
                                                                        <Pencil size={18} />
                                                                    </button>
                                                                    
                                                                    <button
                                                                        type="button"
                                                                        onClick={(e) => handleDeleteEntry(entry.id, e)}
                                                                        disabled={isDeleting === entry.id}
                                                                        className="p-1 hover:text-[#4F46E5] transition-colors disabled:opacity-50"
                                                                        title="Delete Entry"
                                                                    >
                                                                        {isDeleting === entry.id ? <Loader2 size={18} className="animate-spin text-[#4F46E5]" /> : <Trash2 size={18} />}
                                                                    </button>
                                                                </>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </CardGrid>

                <ExportModal
                    isOpen={showExportModal}
                    onClose={() => setShowExportModal(false)}
                    onExport={handleExport}
                    loading={exportLoading}
                    showDateFilters={true}
                />

                <ManualJournalModal
                    isOpen={showJournalModal}
                    onClose={() => {
                        setShowJournalModal(false);
                        setEditingEntry(null);
                    }}
                    onSaved={handleJournalSaved}
                    initialEntry={editingEntry}
                />

                {/* ── Status Update Modal ── */}
                {statusUpdateTarget && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
                        <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 transform transition-all">
                            <h3 className="text-xl font-bold text-[#1E293B] mb-2 font-['DM_Sans'] tracking-tight">Update Status</h3>
                            <p className="text-sm text-[#64748B] mb-6 font-['Inter'] leading-relaxed">
                                Select a new status for journal <b className="text-[#0F172A] font-semibold">{statusUpdateTarget.entryNumber}</b>.
                            </p>
                            
                            <div className="flex flex-col gap-3">
                                {(['DRAFT', 'POSTED'] as const).map(status => (
                                    <button
                                        key={status}
                                        onClick={() => handleStatusUpdate(status)}
                                        disabled={isUpdatingStatus || statusUpdateTarget.status === status}
                                        className={`flex items-center justify-between px-4 py-3.5 rounded-xl border transition-all ${statusUpdateTarget.status === status ? 'border-[#4F46E5] bg-[#4F46E5]/5 pointer-events-none' : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50 active:scale-[0.98]'}`}
                                    >
                                        <div className="flex items-center gap-3">
                                            <span className={`inline-flex items-center justify-center px-4 h-7 rounded-full border-[0.4px] font-['DM_Sans'] font-medium text-[12px] whitespace-nowrap ${getStatusClasses(status)}`}>
                                                {status.charAt(0) + status.slice(1).toLowerCase()}
                                            </span>
                                        </div>
                                        {statusUpdateTarget.status === status && <span className="text-[11px] text-[#4F46E5] font-bold tracking-wide uppercase font-['Inter']">Current</span>}
                                        {isUpdatingStatus && statusUpdateTarget.status !== status && <Loader2 size={16} className="animate-spin text-gray-400" />}
                                    </button>
                                ))}
                            </div>
                            
                            <div className="flex justify-end mt-8">
                                <button
                                    onClick={() => setStatusUpdateTarget(null)}
                                    disabled={isUpdatingStatus}
                                    className="w-full h-[40px] rounded-full border border-gray-200 text-sm font-semibold text-[#64748B] hover:bg-gray-50 hover:text-[#0F172A] transition-colors"
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </DashboardLayout>
        </DashboardProvider>
    );
};

export default JournalsPage;
