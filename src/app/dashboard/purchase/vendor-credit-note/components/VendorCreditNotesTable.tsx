'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Settings2, Printer, SquareArrowOutUpRight, Trash2 } from 'lucide-react';
import { VendorCreditNoteListItem } from '../services/vendorCreditNoteApi';
import { VendorCreditNoteFilters } from './VendorCreditNoteFilters';
import type { VendorCreditNoteFilters as VendorCreditNoteFiltersType } from './VendorCreditNoteFilters';

interface VendorCreditNotesTableProps {
    records: VendorCreditNoteListItem[];
    onPrint: (id: string) => void;
    onDelete: (record: VendorCreditNoteListItem) => void;
    onExportClick: () => void;
}

const STATUS_STYLES: Record<string, { bg: string; border: string; text: string; label: string }> = {
    draft: { bg: 'bg-[rgba(148,163,184,0.1)]', border: 'border-[#94A3B8]', text: 'text-[#94A3B8]', label: 'Draft' },
    open: { bg: 'bg-[rgba(59,130,246,0.08)]', border: 'border-[#3B82F6]', text: 'text-[#3B82F6]', label: 'Open' },
    applied: { bg: 'bg-[rgba(16,185,129,0.1)]', border: 'border-[#10B981]', text: 'text-[#10B981]', label: 'Applied' },
};

export default function VendorCreditNotesTable({
    records,
    onPrint,
    onDelete,
    onExportClick,
}: VendorCreditNotesTableProps) {
    const router = useRouter();
    const [searchQuery, setSearchQuery] = useState('');
    const [showFilters, setShowFilters] = useState(false);
    const [activeFilters, setActiveFilters] = useState<VendorCreditNoteFiltersType>({});
    const [tempFilters, setTempFilters] = useState<VendorCreditNoteFiltersType>({});

    const formatCurrency = (amount: number) =>
        new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount);

    const formatDate = (dateString: string) => {
        if (!dateString) return { date: '', time: '' };
        const d = new Date(dateString);
        if (isNaN(d.getTime())) return { date: dateString, time: '' };
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const date = `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
        let h = d.getHours();
        const m = d.getMinutes();
        const ampm = h >= 12 ? 'PM' : 'AM';
        h = h % 12 || 12;
        const time = `${h}:${m < 10 ? '0' + m : m} ${ampm}`;
        return { date, time };
    };

    const filtered = useMemo(() => {
        return records.filter((r) => {
            if (searchQuery) {
                const q = searchQuery.toLowerCase();
                const match =
                    r.vendorCreditNoteNumber?.toLowerCase().includes(q) ||
                    r.creditNoteNumber?.toLowerCase().includes(q) ||
                    r.vendorName?.toLowerCase().includes(q) ||
                    r.vendorPhone?.includes(q) ||
                    r.purchaseInvoiceNumber?.toLowerCase().includes(q);
                if (!match) return false;
            }

            if (activeFilters.status && r.status !== activeFilters.status) return false;

            if (activeFilters.startDate || activeFilters.endDate) {
                const d = new Date(r.creditNoteDate || r.createdAt);
                if (activeFilters.startDate) {
                    const start = new Date(activeFilters.startDate);
                    start.setHours(0, 0, 0, 0);
                    if (d < start) return false;
                }
                if (activeFilters.endDate) {
                    const end = new Date(activeFilters.endDate);
                    end.setHours(23, 59, 59, 999);
                    if (d > end) return false;
                }
            }

            return true;
        });
    }, [records, searchQuery, activeFilters]);

    const handleFilterChange = (key: keyof VendorCreditNoteFiltersType, value: string) => {
        setTempFilters((prev) => ({ ...prev, [key]: value || undefined }));
    };

    const handleApplyFilters = () => setActiveFilters({ ...tempFilters });
    const handleClearFilters = () => { setTempFilters({}); setActiveFilters({}); };

    return (
        <div className="flex flex-col gap-[26px]">
            {/* Search / Filter / Export bar */}
            <div className="flex flex-row items-center gap-4 px-[30px]">
                <div className="relative flex-1" style={{ height: '37px' }}>
                    <input
                        type="text"
                        placeholder="Search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full h-[37px] pl-[42px] pr-5 bg-[rgba(148,163,184,0.1)] rounded-xl text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20"
                    />
                    <div className="absolute left-[20px] top-[13px] pointer-events-none">
                        <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
                            <circle cx="5" cy="5" r="4" stroke="#64748B" strokeWidth="1.4" fill="none" />
                            <line x1="7.5" y1="7.5" x2="10" y2="10" stroke="#2B3674" strokeWidth="1.4" strokeLinecap="round" />
                        </svg>
                    </div>
                </div>

                <button
                    onClick={() => setShowFilters(!showFilters)}
                    className={`flex justify-center items-center px-4 py-2 gap-3 border-[0.6px] rounded-[41px] transition-colors whitespace-nowrap flex-shrink-0 ${showFilters ? 'bg-[rgba(79,70,229,0.08)] border-[#4F46E5]' : 'bg-[rgba(79,70,229,0.05)] border-[#4F46E5] hover:bg-[rgba(79,70,229,0.08)]'}`}
                    style={{ width: '94px', height: '36px' }}
                >
                    <Settings2 size={16} color="#4F46E5" />
                    <span className="text-[#4F46E5] font-semibold text-sm -tracking-[0.28px]">Filter</span>
                </button>

                <button
                    onClick={onExportClick}
                    className="flex justify-center items-center px-4 py-2 gap-3 bg-[rgba(79,70,229,0.05)] border-[0.6px] border-[#4F46E5] rounded-[41px] hover:bg-[rgba(79,70,229,0.08)] transition-colors whitespace-nowrap flex-shrink-0"
                    style={{ width: '108px', height: '36px' }}
                >
                    <SquareArrowOutUpRight size={18} strokeWidth={2.4} color="#4F46E5" />
                    <span className="text-[#4F46E5] font-semibold text-sm -tracking-[0.28px]">Export</span>
                </button>
            </div>

            {/* Filter panel */}
            {showFilters && (
                <div className="px-[30px] pt-1 pb-4 border-b border-[#E9EDF7]">
                    <VendorCreditNoteFilters
                        filters={tempFilters}
                        onFilterChange={handleFilterChange}
                        onApply={handleApplyFilters}
                        onClear={handleClearFilters}
                    />
                </div>
            )}

            {/* Table */}
            <div className="flex flex-col gap-[19px]">
                {/* Header */}
                <div className="flex flex-col gap-[6px]">
                    <div className="grid grid-cols-[140px_140px_180px_150px_130px_130px_120px_80px] gap-3 items-start px-[30px]">
                        <span className="text-[#94A3B8] font-medium text-sm leading-6 -tracking-[0.28px] whitespace-nowrap">Date</span>
                        <span className="text-[#94A3B8] font-medium text-sm leading-6 -tracking-[0.28px] whitespace-nowrap">Credit Note #</span>
                        <span className="text-[#94A3B8] font-medium text-sm leading-6 -tracking-[0.28px] whitespace-nowrap">Vendor Details</span>
                        <span className="text-[#94A3B8] font-medium text-sm leading-6 -tracking-[0.28px] whitespace-nowrap">Invoice #</span>
                        <span className="text-[#94A3B8] font-medium text-sm leading-6 -tracking-[0.28px] whitespace-nowrap">Total Amount</span>
                        <span className="text-[#94A3B8] font-medium text-sm leading-6 -tracking-[0.28px] whitespace-nowrap">Available Credit</span>
                        <span className="text-[#94A3B8] font-medium text-sm leading-6 -tracking-[0.28px] whitespace-nowrap">Status</span>
                        <span className="text-[#94A3B8] font-medium text-sm leading-6 -tracking-[0.28px] whitespace-nowrap text-right pr-2">Action</span>
                    </div>
                    <div className="w-full h-0 border border-[#E9EDF7]" />
                </div>

                {/* Rows */}
                <div className="flex flex-col gap-6 max-h-[400px] overflow-y-auto pr-2">
                    {filtered.length === 0 ? (
                        <div className="text-center py-10 text-gray-400">No vendor credit notes found</div>
                    ) : (
                        filtered.map((record) => {
                            const { date, time } = formatDate(record.creditNoteDate || record.createdAt);
                            const statusKey = (record.status || 'draft').toLowerCase();
                            const style = STATUS_STYLES[statusKey] || STATUS_STYLES.draft;

                            return (
                                <div
                                    key={record.id}
                                    className="grid grid-cols-[140px_140px_180px_150px_130px_130px_120px_80px] gap-3 items-start py-1 px-[30px] cursor-pointer hover:bg-[rgba(148,163,184,0.05)] rounded-lg transition-colors"
                                    onClick={() => router.push(`/dashboard/purchase/vendor-credit-note/${record.id}`)}
                                >
                                    {/* Date */}
                                    <div className="flex flex-col">
                                        <span className="text-[#1E293B] font-semibold text-sm leading-6 -tracking-[0.28px]">{date}</span>
                                        <span className="text-[#94A3B8] font-medium text-xs leading-[18px] -tracking-[0.24px]">{time}</span>
                                    </div>

                                    {/* Credit Note # */}
                                    <span className="text-[#1E293B] font-bold text-sm leading-6 -tracking-[0.28px]">
                                        {record.vendorCreditNoteNumber || record.creditNoteNumber}
                                    </span>

                                    {/* Vendor Details */}
                                    <div className="flex flex-col">
                                        <span className="text-[#1E293B] font-semibold text-sm leading-6 -tracking-[0.28px]">{record.vendorName}</span>
                                        <span className="text-[#94A3B8] font-medium text-xs leading-[18px] -tracking-[0.24px]">{record.vendorPhone}</span>
                                    </div>

                                    {/* Invoice # */}
                                    <span className="text-[#1E293B] font-bold text-sm leading-6 -tracking-[0.28px]">
                                        {record.purchaseInvoiceNumber || '—'}
                                    </span>

                                    {/* Total Amount */}
                                    <span className="text-[#1E293B] font-bold text-sm leading-6 -tracking-[0.28px]">
                                        ₹ {formatCurrency(Number(record.totalAmount) || 0)}
                                    </span>

                                    {/* Available Credit */}
                                    <span className="text-[#1E293B] font-bold text-sm leading-6 -tracking-[0.28px]">
                                        ₹ {formatCurrency(Number(record.availableAmount) || 0)}
                                    </span>

                                    {/* Status */}
                                    <div className={`inline-flex items-center justify-center px-3 py-0 h-6 rounded-[33px] border ${style.bg} ${style.border} w-fit`}>
                                        <span className={`font-medium text-xs leading-6 -tracking-[0.24px] whitespace-nowrap ${style.text}`}>
                                            {style.label}
                                        </span>
                                    </div>

                                    {/* Actions */}
                                    <div className="flex flex-row justify-end items-center gap-3 pr-2" onClick={(e) => e.stopPropagation()}>
                                        <button
                                            onClick={() => onPrint(record.id)}
                                            className="w-[18px] h-[18px] hover:opacity-70 transition-opacity flex items-center justify-center flex-shrink-0"
                                            aria-label="Print"
                                        >
                                            <Printer size={18} color="#171717" />
                                        </button>
                                        <button
                                            onClick={() => onDelete(record)}
                                            className="w-[18px] h-[18px] hover:opacity-70 transition-opacity flex items-center justify-center flex-shrink-0"
                                            aria-label="Delete"
                                        >
                                            <Trash2 size={18} color="#171717" />
                                        </button>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
        </div>
    );
}
