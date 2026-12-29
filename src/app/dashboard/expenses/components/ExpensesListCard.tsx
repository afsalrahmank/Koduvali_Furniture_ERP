'use client';

import React from 'react';
import { Search, Plus, ChevronDown, Funnel, SquarePen, Trash2 } from 'lucide-react';
import { Expense, ExpenseCategory } from '../services/expenseApi';
import Shimmer from '../../credit/components/Shimmer';
import { FilterSelect } from '../../reports/components/FilterSelect';

interface ExpensesListCardProps {
    expenses: Expense[];
    loading: boolean;
    onAddClick?: () => void;
    onSearchChange?: (term: string) => void;
    onFilterToggle?: () => void;
    isFilterActive?: boolean;
    selectedCategoryId?: string;
    onCategoryChange?: (categoryId: string) => void;
    onApplyFilters?: () => void;
    categories?: ExpenseCategory[];
    onEdit?: (expense: Expense) => void;
    onDelete?: (expenseId: string) => void;
}

export default function ExpensesListCard({
    expenses,
    loading,
    onAddClick,
    onSearchChange,
    onFilterToggle,
    isFilterActive = false,
    selectedCategoryId = 'all',
    onCategoryChange,
    onApplyFilters,
    categories = [],
    onEdit,
    onDelete
}: ExpensesListCardProps) {
    return (
        <div className="flex flex-col items-start p-6 lg:p-8 gap-[26px] bg-white rounded-2xl w-full h-[814px] shadow-sm overflow-hidden relative">

            {/* Top Toolbar */}
            <div className="flex flex-col sm:flex-row justify-between sm:items-center w-full sm:h-[37px] gap-3 sm:gap-6">
                {/* Search Bar */}
                <div className="relative sm:flex-1 max-w-[480px] h-[37px]">
                    <div className="absolute inset-0 bg-[#94A3B8]/10 rounded-[12px]" />
                    <Search className="absolute left-[20px] top-[10px] text-[#94A3B8]" size={16} />
                    <input
                        type="text"
                        placeholder="Search by expense name"
                        onChange={(e) => onSearchChange?.(e.target.value)}
                        className="absolute inset-0 w-full h-full bg-transparent pl-[42px] pr-4 text-[14px] text-[#1E293B] placeholder-[#94A3B8] font-['DM_Sans'] focus:outline-none rounded-[12px]"
                    />
                </div>

                {/* Filters & Add New Button Group */}
                <div className="flex flex-row items-center gap-4">
                    <button
                        type="button"
                        onClick={onFilterToggle}
                        className={`inline-flex h-[37px] px-6 items-center justify-center gap-2 rounded-full border text-sm font-semibold transition-colors ${isFilterActive
                            ? "border-[#4F46E5] bg-[rgba(79,70,229,0.1)] text-[#4F46E5]"
                            : "border-[#1E293B] border-opacity-60 bg-[rgba(30,41,59,0.05)] text-[#1E293B]"
                            }`}
                    >
                        <Funnel size={16} />
                        Filters
                    </button>

                    <button
                        onClick={onAddClick}
                        className="flex flex-row justify-center items-center px-6 py-2 gap-1.5 bg-[#4F46E5] rounded-[41px] hover:bg-[#3730A3] transition-colors whitespace-nowrap h-[37px]"
                    >
                        <Plus size={16} className="text-[#F6F7FB]" strokeWidth={3} />
                        <span className="font-['DM_Sans'] font-semibold text-[14px] text-[#F6F7FB]">
                            Add New Expense
                        </span>
                    </button>
                </div>
            </div>

            {/* Expandable Filter Section */}
            <div
                className={`w-full grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] ${isFilterActive ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                    }`}
            >
                <div className={`flex flex-col gap-5 min-h-0 ${isFilterActive ? '' : 'overflow-hidden'}`}>
                    <div className="h-px w-full border-b border-[#E9EDF7]" />
                    <div className="flex flex-row items-end gap-4">
                        <FilterSelect
                            label="Category"
                            value={selectedCategoryId}
                            options={[
                                { label: 'All Categories', value: 'all' },
                                ...categories.map(cat => ({ label: cat.categoryName, value: cat.id }))
                            ]}
                            onChange={(val) => onCategoryChange?.(val)}
                        />
                        <button
                            type="button"
                            onClick={onApplyFilters}
                            className="h-[48px] px-8 rounded-xl bg-[#4F46E5] text-white text-sm font-semibold hover:bg-[#3730A3] transition-colors"
                        >
                            Apply Filters
                        </button>
                    </div>
                </div>
            </div>
            {/* Content Container */}
            <div className="flex flex-col w-full flex-1 overflow-hidden">
                {/* Wrapper with horizontal scroll */}
                <div className="w-full h-full overflow-x-auto overflow-y-hidden custom-scrollbar">
                    <div className="min-w-[700px] h-full flex flex-col">
                        {/* Headers */}
                        <div className="flex flex-row items-center w-full h-[30px] border-b border-[#E9EDF7] pb-2 flex-shrink-0 pr-4">
                            {/* Date and Time */}
                            <div className="w-[130px] flex-shrink-0">
                                <span className="font-['DM_Sans'] font-medium text-[14px] text-[#94A3B8]">Date and Time</span>
                            </div>

                            {/* Expense Details */}
                            <div className="flex flex-row items-center gap-2 w-[180px] flex-shrink-0 justify-start">
                                <span className="font-['DM_Sans'] font-medium text-[14px] text-[#94A3B8]">Expense Details</span>
                                <ChevronDown size={18} className="text-[#94A3B8]" />
                            </div>

                            {/* Category */}
                            <div className="flex flex-row items-center gap-2 flex-1 min-w-[100px] justify-start">
                                <span className="font-['DM_Sans'] font-medium text-[14px] text-[#94A3B8]">Category</span>
                                <ChevronDown size={18} className="text-[#94A3B8]" />
                            </div>

                            {/* Status */}
                            <div className="flex flex-row items-center gap-2 w-[90px] flex-shrink-0 justify-center">
                                <span className="font-['DM_Sans'] font-medium text-[14px] text-[#94A3B8]">Status</span>
                                <ChevronDown size={18} className="text-[#94A3B8]" />
                            </div>

                            {/* Amount */}
                            <div className="flex flex-row items-center gap-2 w-[120px] flex-shrink-0 justify-end">
                                <span className="font-['DM_Sans'] font-medium text-[14px] text-[#94A3B8]">Amount</span>
                                <ChevronDown size={18} className="text-[#94A3B8]" />
                            </div>

                            {/* Action */}
                            <div className="flex flex-row items-center gap-2 w-[90px] flex-shrink-0 justify-end">
                                <span className="font-['DM_Sans'] font-medium text-[14px] text-[#94A3B8]">Action</span>
                            </div>
                        </div>

                        {/* List Items Scrollable Area */}
                        <div className="flex flex-col w-full flex-1 overflow-y-auto gap-8 pr-4 custom-scrollbar pt-8" style={{ scrollbarWidth: 'thin' }}>
                            {loading ? (
                                Array(10).fill(0).map((_, i) => (
                                    <div key={i} className="flex flex-row items-center w-full h-[32px]">
                                        <div className="w-[130px] flex-shrink-0">
                                            <Shimmer width={95} height={16} />
                                            <div className="mt-1"><Shimmer width={55} height={12} /></div>
                                        </div>
                                        <div className="w-[180px] flex-shrink-0">
                                            <Shimmer width={130} height={16} />
                                            <div className="mt-1"><Shimmer width={80} height={12} /></div>
                                        </div>
                                        <div className="flex-1 min-w-[100px]">
                                            <Shimmer width={90} height={16} />
                                        </div>
                                        <div className="w-[90px] flex-shrink-0 flex justify-center">
                                            <Shimmer width={55} height={20} borderRadius={10} />
                                        </div>
                                        <div className="w-[120px] flex-shrink-0 flex justify-end">
                                            <Shimmer width={80} height={16} />
                                        </div>
                                        <div className="w-[90px] flex-shrink-0 flex justify-end gap-3">
                                            <Shimmer width={18} height={18} />
                                            <Shimmer width={18} height={18} />
                                        </div>
                                    </div>
                                ))
                            ) : expenses.length === 0 ? (
                                <div className="flex items-center justify-center h-40 text-[#94A3B8]">
                                    No expenses found
                                </div>
                            ) : (
                                expenses.map((item) => (
                                    <div key={item.id} className="flex flex-row items-center w-full h-[32px]">
                                        {/* Date Time */}
                                        <div className="w-[130px] flex-shrink-0">
                                            <span className="font-['DM_Sans'] font-semibold text-[14px] text-[#1E293B] block leading-[24px]">
                                                {new Date(item.expenseDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                                            </span>
                                            <span className="font-['DM_Sans'] font-normal text-[12px] text-[#94A3B8] block -mt-1">
                                                {new Date(item.expenseTime || item.expenseDate).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}
                                            </span>
                                        </div>

                                        {/* Details */}
                                        <div className="w-[180px] flex-shrink-0">
                                            <span className="font-['DM_Sans'] font-semibold text-[14px] text-[#1E293B] block leading-[24px]">
                                                {item.expenseNumber}
                                            </span>
                                            <span className="font-['DM_Sans'] font-normal text-[12px] text-[#94A3B8] block -mt-1">
                                                {item.givenBy || 'N/A'}
                                            </span>
                                        </div>

                                        {/* Category */}
                                        <div className="flex-1 min-w-[100px]">
                                            <span className="font-['DM_Sans'] font-bold text-[14px] text-[#1E293B]">
                                                {item.categoryName}
                                            </span>
                                        </div>

                                        {/* Status */}
                                        <div className="w-[90px] flex-shrink-0 flex justify-center">
                                            <div className={`flex items-center justify-center px-2.5 h-[24px] rounded-[33px] border-[0.4px] ${item.paymentStatus === 'paid'
                                                ? 'bg-[#10B981]/10 border-[#10B981] text-[#10B981]'
                                                : item.paymentStatus === 'partial'
                                                    ? 'bg-[#F4A261]/10 border-[#F4A261] text-[#F4A261]'
                                                    : 'bg-[#4F46E5]/10 border-[#4F46E5] text-[#4F46E5]'
                                                }`}>
                                                <span className="font-['DM_Sans'] font-medium text-[12px] capitalize">
                                                    {item.paymentStatus}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Amount */}
                                        <div className="w-[120px] flex-shrink-0 text-right">
                                            <span className="font-['DM_Sans'] font-bold text-[14px] text-[#1E293B]">
                                                ₹ {parseFloat(item.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                            </span>
                                        </div>

                                        {/* Action */}
                                        <div className="w-[90px] flex-shrink-0 flex items-center justify-end gap-3">
                                            <button
                                                onClick={() => onEdit?.(item)}
                                                className="text-[#1E293B] hover:text-[#4F46E5] transition-colors"
                                                aria-label="Edit"
                                            >
                                                <SquarePen size={18} />
                                            </button>
                                            <button
                                                onClick={() => onDelete?.(item.id)}
                                                className="text-[#1E293B] hover:text-[#4F46E5] transition-colors"
                                                aria-label="Delete"
                                            >
                                                <Trash2 size={18} />
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
