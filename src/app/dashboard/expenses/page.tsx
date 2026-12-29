'use client';

import React, { useState, useEffect, useCallback } from 'react';
import DashboardLayout from '../components/DashboardLayout';
import DashboardHeader from '../components/DashboardHeader';
import ExpensesSummaryCard from './components/ExpensesSummaryCard';
import ExpensesListCard from './components/ExpensesListCard';
import AddExpenseModal from './components/AddExpenseModal';
import AddCategoryModal from './components/AddCategoryModal';
import ConfirmModal from './components/ConfirmModal';
import { fetchExpenses, fetchExpenseCategories, deleteExpenseCategory, deleteExpense, Expense, ExpenseCategory, ExpenseFilters } from './services/expenseApi';
import { useAuthContext } from '@/context/AuthContext';
import { CustomDateModal } from '../reports/components/CustomDateModal';

export default function TotalExpensesPage() {
    const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false); // Renamed from isModalOpen
    const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [categories, setCategories] = useState<ExpenseCategory[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [activeFilter, setActiveFilter] = useState('Today');
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);
    const [customRange, setCustomRange] = useState({ start: '', end: '' });
    const [showFilters, setShowFilters] = useState(false);
    const [tempCategoryId, setTempCategoryId] = useState('all');
    const [activeCategoryId, setActiveCategoryId] = useState('all');
    const [categoryToEdit, setCategoryToEdit] = useState<ExpenseCategory | null>(null);
    const [expenseToEdit, setExpenseToEdit] = useState<Expense | null>(null);
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [itemIdToDelete, setItemIdToDelete] = useState<string | null>(null);
    const [deleteConfirmType, setDeleteConfirmType] = useState<'category' | 'expense'>('category');
    const [isDeleting, setIsDeleting] = useState(false);
    const { isInitialized } = useAuthContext();

    // Debounce search term
    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedSearch(searchTerm);
        }, 500); // 500ms delay

        return () => {
            clearTimeout(handler);
        };
    }, [searchTerm]);

    const loadExpenses = useCallback(async (filterName: string, search: string = '', customDates?: { start: string, end: string }, categoryId: string = 'all') => {
        setIsLoading(true);
        try {
            const filters: ExpenseFilters = {};

            if (filterName === 'Custom' && customDates) {
                filters.dateFilter = 'custom';
                filters.startDate = customDates.start;
                filters.endDate = customDates.end;
            } else if (filterName !== 'Custom') {
                if (filterName === 'Today') filters.dateFilter = 'today';
                else if (filterName === 'Yesterday') filters.dateFilter = 'yesterday';
                else if (filterName === 'This week') filters.dateFilter = 'this_week';
                else if (filterName === 'This month') filters.dateFilter = 'this_month';
                else if (filterName === 'This year') filters.dateFilter = 'this_year';
            }

            if (search) {
                filters.search = search;
            }

            if (categoryId !== 'all') {
                filters.categoryId = categoryId;
            }

            const [expensesData, categoriesData] = await Promise.all([
                fetchExpenses(filters),
                fetchExpenseCategories()
            ]);
            setExpenses(expensesData);
            setCategories(categoriesData);
        } catch (error) {
            console.error('Failed to load expense data:', error);
        } finally {
            setIsLoading(false);
        }
    }, []);

    const loadData = useCallback(() => {
        if (activeFilter === 'Custom') {
            loadExpenses(activeFilter, debouncedSearch, customRange, activeCategoryId);
        } else {
            loadExpenses(activeFilter, debouncedSearch, undefined, activeCategoryId);
        }
    }, [activeFilter, debouncedSearch, customRange, activeCategoryId, loadExpenses]);

    useEffect(() => {
        if (isInitialized) {
            loadData();
        }
    }, [isInitialized, loadData]);

    // Expenses added from the + menu
    useEffect(() => {
        window.addEventListener('kf:expense-added', loadData);
        return () => window.removeEventListener('kf:expense-added', loadData);
    }, [loadData]);

    const handleSuccess = () => {
        setIsExpenseModalOpen(false);
        setExpenseToEdit(null);
        loadData();
    };

    const handleCategorySuccess = () => {
        setIsCategoryModalOpen(false);
        setCategoryToEdit(null);
        loadData();
    };

    const handleEditCategory = (category: ExpenseCategory) => {
        setCategoryToEdit(category);
        setIsCategoryModalOpen(true);
    };

    const handleEditExpense = (expense: Expense) => {
        setExpenseToEdit(expense);
        setIsExpenseModalOpen(true);
    };

    const handleDeleteCategory = (categoryId: string) => {
        setItemIdToDelete(categoryId);
        setDeleteConfirmType('category');
        setIsConfirmModalOpen(true);
    };

    const handleDeleteExpense = (expenseId: string) => {
        setItemIdToDelete(expenseId);
        setDeleteConfirmType('expense');
        setIsConfirmModalOpen(true);
    };

    const performDelete = async () => {
        if (!itemIdToDelete) return;

        setIsDeleting(true);
        try {
            if (deleteConfirmType === 'category') {
                await deleteExpenseCategory(itemIdToDelete);
            } else {
                await deleteExpense(itemIdToDelete);
            }
            setIsConfirmModalOpen(false);
            setItemIdToDelete(null);
            loadData();
        } catch (error) {
            console.error(`Failed to delete ${deleteConfirmType}:`, error);
            alert(error instanceof Error ? error.message : `Failed to delete ${deleteConfirmType}`);
        } finally {
            setIsDeleting(false);
        }
    };

    const handleCustomDateApply = (startDate: string, endDate: string) => {
        setCustomRange({ start: startDate, end: endDate });
        setActiveFilter('Custom');
    };

    const handleApplyCategoryFilter = () => {
        setActiveCategoryId(tempCategoryId);
    };

    const handleCategoryClick = (categoryId: string) => {
        setTempCategoryId(categoryId);
        setActiveCategoryId(categoryId);
    };

    return (
        <DashboardLayout>
            <DashboardHeader />
            <div className="flex flex-col gap-6 pb-8">
                {/* Page Title */}
                <div className="flex flex-col">
                    <div className="w-full h-[0.5px] bg-[#E9EDF7]" />
                    <div className="flex flex-row justify-between items-center mt-4">
                        <h1 className="text-[#1E293B] font-bold text-2xl leading-6 -tracking-[0.48px]">
                            Expenses
                        </h1>

                        {/* Time Filters */}
                        <div className="flex items-center gap-2">
                            {['Today', 'Yesterday', 'This week', 'This month', 'This year', 'Custom'].map((filter) => (
                                <button
                                    key={filter}
                                    onClick={() => {
                                        if (filter === 'Custom') {
                                            setIsCustomModalOpen(true);
                                        } else {
                                            setActiveFilter(filter);
                                        }
                                    }}
                                    className={`px-3 py-1 text-xs font-medium rounded-full transition-colors whitespace-nowrap ${activeFilter === filter
                                        ? 'bg-[#EEF2FF] text-[#4F46E5] border border-[#E0E7FF]'
                                        : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
                                        }`}
                                >
                                    {filter}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="flex flex-col lg:flex-row gap-6 items-start">
                    {/* Summary Card */}
                    <div className="w-full lg:w-[335px] flex-shrink-0">
                        <ExpensesSummaryCard
                            loading={isLoading}
                            categories={categories}
                            expenses={expenses}
                            onAddNewClick={() => {
                                setCategoryToEdit(null);
                                setIsCategoryModalOpen(true);
                            }}
                            onCategoryClick={handleCategoryClick}
                            onEditCategory={handleEditCategory}
                            onDeleteCategory={handleDeleteCategory}
                            activeCategoryId={activeCategoryId}
                        />
                    </div>

                    {/* List Card */}
                    <div className="lg:flex-1 min-w-0 w-full h-[814px]">
                        <ExpensesListCard
                            expenses={expenses}
                            loading={isLoading}
                            onAddClick={() => {
                                setExpenseToEdit(null);
                                setIsExpenseModalOpen(true);
                            }}
                            onSearchChange={setSearchTerm}
                            onFilterToggle={() => setShowFilters(!showFilters)}
                            isFilterActive={showFilters}
                            selectedCategoryId={tempCategoryId}
                            onCategoryChange={setTempCategoryId}
                            onApplyFilters={handleApplyCategoryFilter}
                            categories={categories}
                            onEdit={handleEditExpense}
                            onDelete={handleDeleteExpense}
                        />
                    </div>
                </div>
            </div>

            <AddExpenseModal
                isOpen={isExpenseModalOpen}
                onClose={() => {
                    setIsExpenseModalOpen(false);
                    setExpenseToEdit(null);
                }}
                onSuccess={handleSuccess}
                categories={categories}
                initialData={expenseToEdit}
            />

            <AddCategoryModal
                isOpen={isCategoryModalOpen}
                onClose={() => {
                    setIsCategoryModalOpen(false);
                    setCategoryToEdit(null);
                }}
                onSuccess={handleCategorySuccess}
                initialData={categoryToEdit}
            />

            <CustomDateModal
                isOpen={isCustomModalOpen}
                onClose={() => setIsCustomModalOpen(false)}
                onApply={handleCustomDateApply}
                initialStartDate={customRange.start}
                initialEndDate={customRange.end}
            />

            <ConfirmModal
                isOpen={isConfirmModalOpen}
                onClose={() => {
                    if (!isDeleting) {
                        setIsConfirmModalOpen(false);
                        setItemIdToDelete(null);
                    }
                }}
                onConfirm={performDelete}
                title={deleteConfirmType === 'category' ? "Delete Category" : "Delete Expense"}
                message={deleteConfirmType === 'category'
                    ? "Are you sure you want to delete this category? It will be unavailable for new expenses."
                    : "Are you sure you want to delete this expense? This action cannot be undone."}
                confirmText="Delete"
                type="danger"
                isLoading={isDeleting}
            />
        </DashboardLayout>
    );
}
