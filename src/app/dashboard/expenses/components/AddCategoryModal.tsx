'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Modal } from '@/components/Modal';
import { CheckCircle2, XCircle, Loader2, ChevronDown } from 'lucide-react';
import { createExpenseCategory, updateExpenseCategory, ExpenseCategoryCreatePayload, ExpenseCategory } from '../services/expenseApi';

interface AddCategoryModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess?: () => void;
    initialData?: ExpenseCategory | null;
}

type ModalView = 'form' | 'success' | 'error';

export default function AddCategoryModal({ isOpen, onClose, onSuccess, initialData }: AddCategoryModalProps) {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [view, setView] = useState<ModalView>('form');
    const [statusMessage, setStatusMessage] = useState('');

    // Form State
    const [categoryName, setCategoryName] = useState('');
    const [description, setDescription] = useState('');
    const [hasBudgetLimit, setHasBudgetLimit] = useState(false);
    const [monthlyLimit, setMonthlyLimit] = useState('');
    const [budgetPeriod, setBudgetPeriod] = useState('monthly');
    const [isPeriodDropdownOpen, setIsPeriodDropdownOpen] = useState(false);

    const dropdownRef = useRef<HTMLDivElement>(null);

    // Reset or Populate form when modal opens or initialData changes
    useEffect(() => {
        if (isOpen) {
            if (initialData) {
                setCategoryName(initialData.categoryName || '');
                setDescription(initialData.description || '');
                setHasBudgetLimit(initialData.hasBudgetLimit || false);
                setMonthlyLimit(initialData.monthlyLimit?.toString() || '');
                setBudgetPeriod(initialData.budgetPeriod || 'monthly');
            } else {
                setCategoryName('');
                setDescription('');
                setHasBudgetLimit(false);
                setMonthlyLimit('');
                setBudgetPeriod('monthly');
            }
            setIsPeriodDropdownOpen(false);
            setView('form');
            setStatusMessage('');
        }
    }, [isOpen, initialData]);

    // Handle click outside dropdown
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsPeriodDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Prevent number inputs from changing on scroll
    useEffect(() => {
        const handleWheel = (e: WheelEvent) => {
            const target = e.target as HTMLElement;
            if (target.tagName === 'INPUT' && (target as HTMLInputElement).type === 'number') {
                e.preventDefault();
            }
        };

        if (isOpen) {
            document.addEventListener('wheel', handleWheel, { passive: false });
        }
        return () => document.removeEventListener('wheel', handleWheel);
    }, [isOpen]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);

        try {
            const payload: ExpenseCategoryCreatePayload = {
                categoryName,
                description,
                isActive: true,
                hasBudgetLimit,
            };

            if (hasBudgetLimit) {
                payload.monthlyLimit = parseFloat(monthlyLimit);
                payload.budgetPeriod = budgetPeriod;
            }

            if (initialData?.id) {
                await updateExpenseCategory(initialData.id, payload);
            } else {
                await createExpenseCategory(payload);
            }

            setView('success');
            setTimeout(() => {
                onSuccess?.();
            }, 2000);
        } catch (error: unknown) {
            console.error('Failed to create category:', error);
            setView('error');
            const errorMessage = error instanceof Error ? error.message : 'Something went wrong while creating the category.';
            setStatusMessage(errorMessage);
        } finally {
            setIsSubmitting(false);
        }
    };

    const isEditing = !!initialData;

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={isEditing ? "Edit Category" : "Add New Category"}>
            <div className="flex flex-col gap-6 w-full max-w-[480px] min-h-[500px] pb-8">
                {view === 'form' && (
                    <form onSubmit={handleSubmit} className="flex flex-col gap-6 animate-in fade-in duration-300">
                        {/* Name Field */}
                        <div className="flex flex-col gap-2">
                            <label className="text-[#1E293B] font-semibold text-[15px]">
                                Category Name <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                value={categoryName}
                                onChange={(e) => setCategoryName(e.target.value)}
                                placeholder="e.g. Fuel, Rent, Food"
                                className="w-full h-[46px] px-4 py-2 bg-[#F8FAFC] border border-[#E9EDF7] rounded-[10px] text-[#1E293B] focus:outline-none focus:border-[#4F46E5] transition-colors text-sm"
                                required
                            />
                        </div>

                        {/* Description Field */}
                        <div className="flex flex-col gap-2">
                            <label className="text-[#1E293B] font-semibold text-[15px]">
                                Description
                            </label>
                            <textarea
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Add a short description..."
                                className="w-full min-h-[100px] px-4 py-3 bg-[#F8FAFC] border border-[#E9EDF7] rounded-[10px] text-[#1E293B] focus:outline-none focus:border-[#4F46E5] transition-colors text-sm resize-none"
                            />
                        </div>

                        {/* Budget Limit Toggle */}
                        <div className="flex flex-row items-center justify-between p-4 bg-[#F8FAFC] rounded-[10px] border border-[#E9EDF7]">
                            <div className="flex flex-col gap-1">
                                <span className="text-[#1E293B] font-semibold text-[15px]">Set Budget Limit</span>
                                <span className="text-[#94A3B8] text-[12px]">Monitor spending for this category</span>
                            </div>
                            <button
                                type="button"
                                onClick={() => setHasBudgetLimit(!hasBudgetLimit)}
                                className={`
                                    relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none
                                    ${hasBudgetLimit ? 'bg-[#4F46E5]' : 'bg-[#E9EDF7]'}
                                `}
                            >
                                <span
                                    className={`
                                        inline-block h-4 w-4 transform rounded-full bg-white transition-transform
                                        ${hasBudgetLimit ? 'translate-x-6' : 'translate-x-1'}
                                    `}
                                />
                            </button>
                        </div>

                        {/* Conditional Budget Fields */}
                        <div className={`overflow-visible transition-all duration-300 ease-in-out ${hasBudgetLimit ? 'max-h-[200px] opacity-100' : 'max-h-0 opacity-0 pointer-events-none'}`}>
                            <div className="flex flex-col gap-5 pt-2">
                                <div className="grid grid-cols-2 gap-4">
                                    {/* Budget Period */}
                                    <div className="flex flex-col gap-2" ref={dropdownRef}>
                                        <label className="text-[#1E293B] font-semibold text-[13px]">Period</label>
                                        <div className="relative">
                                            <button
                                                type="button"
                                                onClick={() => setIsPeriodDropdownOpen(!isPeriodDropdownOpen)}
                                                className={`flex w-full items-center justify-between h-[46px] rounded-xl border border-gray-300 bg-white px-6 text-[14px] text-[#0F172A] transition-all duration-200 focus:outline-none focus:ring-1 focus:ring-gray-700 ${isPeriodDropdownOpen ? 'ring-1 ring-gray-700' : ''
                                                    }`}
                                            >
                                                <span className="truncate">
                                                    {budgetPeriod === 'monthly' ? 'Monthly' : budgetPeriod === 'quarterly' ? 'Quarterly' : 'Yearly'}
                                                </span>
                                                <ChevronDown
                                                    size={20}
                                                    className={`text-[#64748B] transition-transform duration-200 ${isPeriodDropdownOpen ? 'rotate-180' : ''
                                                        }`}
                                                />
                                            </button>

                                            {isPeriodDropdownOpen && (
                                                <div className="absolute top-[calc(100%+4px)] left-0 z-[100] w-full py-2 rounded-xl bg-white shadow-[0_4px_20px_rgba(0,0,0,0.1)] border border-gray-100 max-h-[240px] overflow-y-auto custom-scrollbar animate-in fade-in slide-in-from-top-1 duration-200">
                                                    {[
                                                        { label: 'Monthly', value: 'monthly' },
                                                        { label: 'Quarterly', value: 'quarterly' },
                                                        { label: 'Yearly', value: 'yearly' },
                                                    ].map((option) => (
                                                        <button
                                                            key={option.value}
                                                            type="button"
                                                            onClick={() => {
                                                                setBudgetPeriod(option.value);
                                                                setIsPeriodDropdownOpen(false);
                                                            }}
                                                            className={`flex w-full items-center px-6 py-2.5 text-[15px] transition-colors hover:bg-gray-50 ${option.value === budgetPeriod
                                                                ? 'bg-gray-50 text-[#4F46E5] font-semibold'
                                                                : 'text-[#1E293B]'
                                                                }`}
                                                        >
                                                            {option.label}
                                                        </button>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Limit Amount */}
                                    <div className="flex flex-col gap-2">
                                        <label className="text-[#1E293B] font-semibold text-[13px]">Limit Amount</label>
                                        <div className="relative">
                                            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#1E293B] font-bold text-sm">₹</div>
                                            <input
                                                type="number"
                                                value={monthlyLimit}
                                                onChange={(e) => setMonthlyLimit(e.target.value)}
                                                placeholder="0.00"
                                                className="w-full h-[46px] pl-10 pr-4 bg-white border border-[#E9EDF7] rounded-[10px] text-sm text-[#1E293B] focus:outline-none focus:border-[#4F46E5]"
                                                required={hasBudgetLimit}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="flex flex-row justify-center items-center w-full h-[52px] bg-[#4F46E5] text-white rounded-[14px] font-bold text-[16px] transition-all hover:bg-[#3730A3] disabled:opacity-70 disabled:cursor-not-allowed mt-4"
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 size={18} className="animate-spin mr-2" />
                                    {isEditing ? 'Updating...' : 'Creating...'}
                                </>
                            ) : (
                                isEditing ? 'Update Category' : 'Create Category'
                            )}
                        </button>
                    </form>
                )}

                {view === 'success' && (
                    <div className="flex flex-col flex-1 items-center justify-center gap-4 py-8 animate-in zoom-in duration-300">
                        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center text-green-500">
                            <CheckCircle2 size={40} />
                        </div>
                        <h3 className="text-xl font-bold text-[#1E293B]">
                            {isEditing ? 'Category Updated!' : 'Category Created!'}
                        </h3>
                        <p className="text-[#94A3B8] text-center">
                            {isEditing
                                ? 'Expense category has been updated successfully.'
                                : 'New expense category has been added successfully.'}
                        </p>
                    </div>
                )}

                {view === 'error' && (
                    <div className="flex flex-col flex-1 items-center justify-center gap-4 py-8 animate-in zoom-in duration-300">
                        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center text-red-500">
                            <XCircle size={40} />
                        </div>
                        <h3 className="text-xl font-bold text-[#1E293B]">Creation Failed</h3>
                        <p className="text-[#94A3B8] text-center">{statusMessage}</p>
                        <button
                            onClick={() => setView('form')}
                            className="mt-4 px-6 py-2 bg-white border border-[#E9EDF7] rounded-[10px] text-[#1E293B] font-semibold hover:bg-[#F8FAFC] transition-colors"
                        >
                            Try Again
                        </button>
                    </div>
                )}
            </div>
        </Modal>
    );
}
