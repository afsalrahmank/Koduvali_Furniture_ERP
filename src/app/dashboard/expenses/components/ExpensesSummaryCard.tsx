import React, { useState, useRef, useEffect } from 'react';
import { Wallet, Plus, X, MoreVertical, Pencil, Trash2 } from 'lucide-react';
import Shimmer from '../../credit/components/Shimmer';
import { Expense, ExpenseCategory } from '../services/expenseApi';

interface ExpensesSummaryCardProps {
    loading?: boolean;
    categories?: ExpenseCategory[];
    expenses?: Expense[];
    onAddNewClick?: () => void;
    onCategoryClick?: (categoryId: string) => void;
    onEditCategory?: (category: ExpenseCategory) => void;
    onDeleteCategory?: (categoryId: string) => void;
    activeCategoryId?: string;
}

const getCategoryColor = (index: number) => {
    const colors = ['#FFCC00', '#10B981', '#4F46E5', '#7595F7', '#FF8F6B', '#8E44AD'];
    const color = colors[index % colors.length];
    return `${color}99`; // Specific hex colors with ~60% transparency
};

export default function ExpensesSummaryCard({
    loading = false,
    categories = [],
    expenses = [],
    onAddNewClick,
    onCategoryClick,
    onEditCategory,
    onDeleteCategory,
    activeCategoryId
}: ExpensesSummaryCardProps) {
    const [openMenuId, setOpenMenuId] = useState<string | null>(null);
    const menuRef = useRef<HTMLDivElement>(null);

    // Handle click outside menu
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setOpenMenuId(null);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);
    // Calculate total expenses
    const totalAmount = expenses.reduce((sum, exp) => sum + parseFloat(exp.amount), 0);

    // Process categories with spending data
    const categorySpending = categories.map((cat, index) => {
        const spent = expenses
            .filter(exp => exp.categoryId === cat.id)
            .reduce((sum, exp) => sum + parseFloat(exp.amount), 0);

        const limit = cat.hasBudgetLimit ? parseFloat(cat.monthlyLimit) : 0;
        const percentage = limit > 0 ? Math.min(Math.round((spent / limit) * 100), 100) : 0;
        const leftAmount = Math.max(limit - spent, 0);

        return {
            ...cat,
            spent,
            limit,
            percentage,
            leftAmount,
            color: getCategoryColor(index)
        };
    });

    return (
        <div className="flex flex-col items-start p-8 pb-4 gap-8 bg-white rounded-2xl w-[335px] h-[814px] shadow-sm overflow-hidden flex-shrink-0">
            {/* Total Expenses Header */}
            <div className="flex flex-col items-start p-5 gap-2.5 w-full h-[94px] bg-white border-b border-[#94A3B8] border-opacity-5">
                <div className="flex flex-row items-center gap-[18px] w-full">
                    <div className="relative w-12 h-12 bg-[#EEF2FF] rounded-[34px] flex items-center justify-center">
                        <div className="w-6 h-6 text-[#4F46E5]">
                            <Wallet size={24} strokeWidth={1.5} />
                        </div>
                    </div>
                    <div className="flex flex-col gap-0 min-w-0 flex-1">
                        <span className="font-['DM_Sans'] font-medium text-[14px] leading-[24px] text-[#64748B]">
                            Total Expense
                        </span>
                        {loading ? (
                            <div className="mt-1"><Shimmer width={120} height={28} /></div>
                        ) : (
                            <span className="font-['Inter'] font-semibold text-[20px] xl:text-[22px] leading-[30px] text-[#1E293B] truncate">
                                ₹ {totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </span>
                        )}
                    </div>
                </div>
            </div>

            {/* Category List Container */}
            <div className="flex flex-col gap-6 w-full h-full overflow-hidden">
                {/* Header - Fixed Layout */}
                <div className="flex flex-row items-center w-full min-h-[40px]">
                    <span className="font-['DM_Sans'] font-semibold text-[20px] leading-[32px] text-black flex-shrink-0">
                        Category
                    </span>
                    <div className="flex-1" />
                    <button
                        onClick={onAddNewClick}
                        className="flex flex-row justify-center items-center px-4 py-2 gap-1.5 bg-[#4F46E5] rounded-[41px] hover:bg-[#3730A3] transition-colors flex-shrink-0"
                    >
                        <Plus size={16} className="text-[#F6F7FB]" strokeWidth={3} />
                        <span className="font-['DM_Sans'] font-semibold text-[14px] leading-[20px] text-[#F6F7FB] whitespace-nowrap">
                            Add New
                        </span>
                    </button>
                </div>

                {/* Categories List Wrapper to isolate scrollbar logic */}
                <div className="flex-1 w-full overflow-hidden">
                    {/* Categories Scrollable Area */}
                    <div
                        className="flex flex-col w-full h-full overflow-y-auto gap-2 custom-scrollbar"
                        style={{
                            scrollbarWidth: 'thin',
                            paddingRight: '24px',
                            marginRight: '-28px'
                        }}
                    >
                        {loading ? (
                            Array(6).fill(0).map((_, i) => (
                                <div key={i} className="flex flex-col p-2 gap-3 w-full border-b border-[#94A3B8] border-opacity-30 last:border-0 pb-4">
                                    <div className="flex flex-row justify-between items-center w-full h-8">
                                        <Shimmer width={100} height={20} />
                                        <Shimmer width={80} height={20} />
                                    </div>
                                    <Shimmer width="100%" height={10} borderRadius={5} />
                                    <div className="flex flex-row justify-between items-center w-full h-[28px]">
                                        <Shimmer width={120} height={12} />
                                        <Shimmer width={40} height={12} />
                                    </div>
                                </div>
                            ))
                        ) : categories.length === 0 ? (
                            <div className="flex items-center justify-center h-40 text-[#94A3B8] text-sm italic">
                                No categories added
                            </div>
                        ) : (
                            categorySpending.map((cat, index) => {
                                const isActive = activeCategoryId === cat.id;
                                return (
                                    <React.Fragment key={`${cat.id}-${index}`}>
                                        <div
                                            onClick={() => onCategoryClick?.(cat.id)}
                                            className={`flex flex-col p-2 gap-3 w-full pb-4 cursor-pointer hover:bg-[#EEF2FF] rounded-lg transition-all group relative ${isActive ? 'bg-[#EEF2FF]' : ''}`}
                                        >
                                            {/* Row 1: Name and Amount + Clear Icon */}
                                            <div className="flex flex-row justify-between items-center w-full h-8">
                                                <div className="flex flex-row items-center gap-2 flex-1 min-w-0">
                                                    <span className={`font-['DM_Sans'] font-semibold text-[16px] leading-[24px] transition-colors truncate ${isActive ? 'text-[#4F46E5]' : 'text-[#1E293B] group-hover:text-[#4F46E5]'}`}>
                                                        {cat.categoryName}
                                                    </span>
                                                </div>

                                                <div className="flex flex-row items-center gap-2 flex-shrink-0">
                                                    <span className={`font-['Inter'] font-semibold text-[14px] leading-[24px] transition-colors whitespace-nowrap ${isActive ? 'text-[#4F46E5]' : 'text-[#1E293B]'}`}>
                                                        ₹ {cat.spent.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                                    </span>
                                                    {isActive && (
                                                        <div
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                onCategoryClick?.('all');
                                                            }}
                                                            className="p-1 hover:bg-[#4F46E5]/10 rounded-full transition-colors"
                                                        >
                                                            <X size={14} className="text-[#4F46E5]" />
                                                        </div>
                                                    )}
                                                    {!isActive && (
                                                        <div className="relative" ref={openMenuId === cat.id ? menuRef : null}>
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    setOpenMenuId(openMenuId === cat.id ? null : cat.id);
                                                                }}
                                                                className="p-1 hover:bg-gray-200 rounded-full transition-colors text-[#94A3B8]"
                                                            >
                                                                <MoreVertical size={16} />
                                                            </button>

                                                            {openMenuId === cat.id && (
                                                                <div className="absolute right-0 top-full mt-1 w-32 bg-white rounded-lg shadow-lg border border-[#E9EDF7] z-20 overflow-hidden animate-in fade-in slide-in-from-top-1 duration-200">
                                                                    <button
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            const fullCategory = categories.find(c => c.id === cat.id);
                                                                            if (fullCategory) onEditCategory?.(fullCategory);
                                                                            setOpenMenuId(null);
                                                                        }}
                                                                        className="flex items-center gap-2 w-full px-4 py-2 text-sm text-[#1E293B] hover:bg-gray-50 transition-colors"
                                                                    >
                                                                        <Pencil size={14} />
                                                                        Edit
                                                                    </button>
                                                                    <button
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            onDeleteCategory?.(cat.id);
                                                                            setOpenMenuId(null);
                                                                        }}
                                                                        className="flex items-center gap-2 w-full px-4 py-2 text-sm text-red-500 hover:bg-red-50 transition-colors"
                                                                    >
                                                                        <Trash2 size={14} />
                                                                        Delete
                                                                    </button>
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Row 2: Progress Bar */}
                                            {cat.hasBudgetLimit ? (
                                                <>
                                                    <div className="relative w-full h-[10px] bg-[#94A3B8] bg-opacity-20 rounded-2xl">
                                                        <div
                                                            className="absolute left-0 top-0 h-full rounded-2xl"
                                                            style={{
                                                                width: `${cat.percentage}%`,
                                                                backgroundColor: cat.color
                                                            }}
                                                        />
                                                    </div>

                                                    {/* Row 3: Left Amount and Percentage */}
                                                    <div className="flex flex-row justify-between items-center w-full h-[28px]">
                                                        <span className={`font-['Inter'] font-normal text-[11px] leading-[32px] transition-colors ${isActive ? 'text-[#4F46E5]/70' : 'text-[#94A3B8]'}`}>
                                                            ₹ {cat.leftAmount.toLocaleString('en-IN')} left for the {cat.budgetPeriod}
                                                        </span>
                                                        <span className={`font-['DM_Sans'] font-semibold text-[12px] leading-[32px] text-right transition-colors ${isActive ? 'text-[#4F46E5]/70' : 'text-[#94A3B8]'}`}>
                                                            {cat.percentage} %
                                                        </span>
                                                    </div>
                                                </>
                                            ) : (
                                                <div className="h-[38px] flex items-center">
                                                    <span className={`font-['DM_Sans'] font-normal text-[11px] transition-colors ${isActive ? 'text-[#4F46E5]/70' : 'text-[#94A3B8]'}`}>
                                                        No budget limit set
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                        {/* Straight Separator Line */}
                                        {index < categorySpending.length - 1 && (
                                            <div className="h-px w-full bg-[#E9EDF7] my-1" />
                                        )}
                                    </React.Fragment>
                                );
                            })
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
