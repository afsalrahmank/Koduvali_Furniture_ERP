'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Search, ChevronDown, Check, User, Truck, BookOpen, Layers, X, Loader2 } from 'lucide-react';

export type LedgerCategory = 'ACCOUNT' | 'CUSTOMER' | 'VENDOR';

export interface UnifiedLedgerItem {
    id: string;
    name: string;
    code?: string;
    category: LedgerCategory;
    typeLabel: string;
    subtitle?: string;
}

interface UnifiedLedgerSelectProps {
    label?: string;
    value: string;
    items: UnifiedLedgerItem[];
    onChange: (value: string, item?: UnifiedLedgerItem) => void;
    className?: string;
    loading?: boolean;
}

export const UnifiedLedgerSelect: React.FC<UnifiedLedgerSelectProps> = ({
    label = 'Select Ledger',
    value,
    items,
    onChange,
    className = '',
    loading = false,
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [activeTab, setActiveTab] = useState<'ALL' | LedgerCategory>('ALL');
    const containerRef = useRef<HTMLDivElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);

    const selectedItem = useMemo(() => items.find((i) => i.id === value), [items, value]);

    // Close on click outside
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Focus search input when dropdown opens
    useEffect(() => {
        if (isOpen && searchInputRef.current) {
            setTimeout(() => searchInputRef.current?.focus(), 50);
        }
    }, [isOpen]);

    // Counts by category
    const counts = useMemo(() => {
        const c = { ALL: items.length, ACCOUNT: 0, CUSTOMER: 0, VENDOR: 0 };
        items.forEach((item) => {
            if (c[item.category] !== undefined) {
                c[item.category]++;
            }
        });
        return c;
    }, [items]);

    // Filter items based on active tab and search query
    const filteredItems = useMemo(() => {
        const q = searchQuery.toLowerCase().trim();
        return items.filter((item) => {
            // Category filter
            if (activeTab !== 'ALL' && item.category !== activeTab) {
                return false;
            }
            // Search query filter
            if (!q) return true;
            return (
                item.name.toLowerCase().includes(q) ||
                (item.code && item.code.toLowerCase().includes(q)) ||
                (item.subtitle && item.subtitle.toLowerCase().includes(q)) ||
                item.typeLabel.toLowerCase().includes(q)
            );
        });
    }, [items, activeTab, searchQuery]);

    const handleSelect = (item: UnifiedLedgerItem) => {
        onChange(item.id, item);
        setIsOpen(false);
    };

    const getCategoryBadge = (category: LedgerCategory) => {
        switch (category) {
            case 'ACCOUNT':
                return (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-blue-50 text-blue-600 border border-blue-100">
                        <BookOpen size={10} />
                        Account
                    </span>
                );
            case 'CUSTOMER':
                return (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-50 text-emerald-600 border border-emerald-100">
                        <User size={10} />
                        Customer
                    </span>
                );
            case 'VENDOR':
                return (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-50 text-amber-600 border border-amber-100">
                        <Truck size={10} />
                        Vendor
                    </span>
                );
        }
    };

    return (
        <div ref={containerRef} className={`relative flex flex-col gap-2 ${className}`}>
            {label && (
                <label className="text-[#0F172A] text-[16px] font-bold leading-[21px] tracking-[-0.02em] font-['DM_Sans']">
                    {label}
                </label>
            )}

            {/* Trigger Button */}
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                disabled={loading}
                className={`w-full h-11 rounded-xl border bg-white px-4 text-left flex items-center justify-between transition-all font-['Inter'] shadow-sm ${
                    isOpen
                        ? 'border-[#4F46E5] ring-2 ring-[#4F46E5]/20'
                        : 'border-gray-200 hover:border-gray-300'
                }`}
            >
                {loading ? (
                    <div className="flex items-center gap-2 text-[#94A3B8] text-[14px]">
                        <Loader2 size={16} className="animate-spin text-[#4F46E5]" />
                        <span>Loading ledgers...</span>
                    </div>
                ) : selectedItem ? (
                    <div className="flex items-center justify-between w-full min-w-0 pr-2">
                        <div className="flex items-center gap-2 truncate min-w-0">
                            {getCategoryBadge(selectedItem.category)}
                            <span className="text-[14px] font-bold text-[#0F172A] truncate">
                                {selectedItem.code ? `${selectedItem.code} - ` : ''}
                                {selectedItem.name}
                            </span>
                        </div>
                    </div>
                ) : (
                    <span className="text-[14px] text-gray-400 font-normal">Search ledger, customer or vendor...</span>
                )}
                <ChevronDown
                    size={16}
                    className={`text-[#64748B] flex-shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                    }`}
                />
            </button>

            {/* Dropdown Menu */}
            {isOpen && (
                <div className="absolute top-[calc(100%+6px)] left-0 right-0 z-50 bg-white rounded-2xl shadow-[0_12px_40px_rgba(0,0,0,0.12)] border border-gray-100 p-3 min-w-[320px] max-w-[480px] flex flex-col gap-3 animate-in fade-in zoom-in-95 duration-150">
                    {/* Category Filter Tabs */}
                    <div className="flex items-center gap-1 p-1 bg-gray-50 rounded-xl border border-gray-100 overflow-x-auto">
                        <button
                            type="button"
                            onClick={() => setActiveTab('ALL')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold font-['DM_Sans'] transition-all whitespace-nowrap flex items-center gap-1.5 ${
                                activeTab === 'ALL'
                                    ? 'bg-white text-[#4F46E5] shadow-sm font-extrabold'
                                    : 'text-[#64748B] hover:text-[#0F172A]'
                            }`}
                        >
                            <Layers size={13} />
                            All ({counts.ALL})
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('ACCOUNT')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold font-['DM_Sans'] transition-all whitespace-nowrap flex items-center gap-1.5 ${
                                activeTab === 'ACCOUNT'
                                    ? 'bg-white text-blue-600 shadow-sm font-extrabold'
                                    : 'text-[#64748B] hover:text-[#0F172A]'
                            }`}
                        >
                            <BookOpen size={13} />
                            Accounts ({counts.ACCOUNT})
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('CUSTOMER')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold font-['DM_Sans'] transition-all whitespace-nowrap flex items-center gap-1.5 ${
                                activeTab === 'CUSTOMER'
                                    ? 'bg-white text-emerald-600 shadow-sm font-extrabold'
                                    : 'text-[#64748B] hover:text-[#0F172A]'
                            }`}
                        >
                            <User size={13} />
                            Customers ({counts.CUSTOMER})
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('VENDOR')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold font-['DM_Sans'] transition-all whitespace-nowrap flex items-center gap-1.5 ${
                                activeTab === 'VENDOR'
                                    ? 'bg-white text-amber-600 shadow-sm font-extrabold'
                                    : 'text-[#64748B] hover:text-[#0F172A]'
                            }`}
                        >
                            <Truck size={13} />
                            Vendors ({counts.VENDOR})
                        </button>
                    </div>

                    {/* Search Input Box */}
                    <div className="relative flex items-center">
                        <Search size={15} className="absolute left-3.5 text-gray-400 pointer-events-none" />
                        <input
                            ref={searchInputRef}
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Type to search ledger name or code..."
                            className="w-full h-10 pl-9 pr-8 rounded-xl bg-gray-50 border border-gray-200 text-[13px] text-[#0F172A] placeholder:text-gray-400 focus:outline-none focus:bg-white focus:border-[#4F46E5] transition-all font-['Inter']"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery('')}
                                className="absolute right-2.5 p-1 text-gray-400 hover:text-gray-600 rounded-full"
                            >
                                <X size={13} />
                            </button>
                        )}
                    </div>

                    {/* Options List */}
                    <div className="max-h-[260px] overflow-y-auto flex flex-col gap-1 pr-1 custom-scrollbar">
                        {filteredItems.length === 0 ? (
                            <div className="py-8 text-center text-xs text-gray-400 font-['DM_Sans'] italic">
                                No ledgers found matching &quot;{searchQuery}&quot;
                            </div>
                        ) : (
                            filteredItems.map((item) => {
                                const isSelected = item.id === value;
                                return (
                                    <button
                                        key={`${item.category}-${item.id}`}
                                        type="button"
                                        onClick={() => handleSelect(item)}
                                        className={`w-full p-2.5 rounded-xl flex items-center justify-between text-left transition-all group ${
                                            isSelected
                                                ? 'bg-[#4F46E5]/5 text-[#4F46E5]'
                                                : 'hover:bg-gray-50 text-[#1E293B]'
                                        }`}
                                    >
                                        <div className="flex items-center gap-3 min-w-0 flex-1">
                                            <div className="flex-shrink-0">
                                                {getCategoryBadge(item.category)}
                                            </div>
                                            <div className="flex flex-col min-w-0 flex-1">
                                                <div className="flex items-center gap-2">
                                                    {item.code && (
                                                        <span className="text-xs font-mono font-semibold text-gray-400">
                                                            {item.code}
                                                        </span>
                                                    )}
                                                    <span className={`text-[13px] font-bold font-['DM_Sans'] truncate ${isSelected ? 'text-[#4F46E5]' : 'text-[#0F172A] group-hover:text-[#4F46E5]'}`}>
                                                        {item.name}
                                                    </span>
                                                </div>
                                                {item.subtitle && (
                                                    <span className="text-[11px] text-gray-400 font-['Inter'] truncate">
                                                        {item.subtitle}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {isSelected && (
                                            <Check size={16} className="text-[#4F46E5] flex-shrink-0 ml-2" />
                                        )}
                                    </button>
                                );
                            })
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default UnifiedLedgerSelect;
