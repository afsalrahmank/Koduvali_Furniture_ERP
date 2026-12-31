'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Modal } from '@/components/Modal';
import { Calendar, ChevronDown, CheckCircle2, XCircle, ArrowRight, Loader2 } from 'lucide-react';
import { fetchExpenseCategories, createExpense, updateExpense, Expense, ExpenseCategory, ExpenseCreatePayload, PaymentBreakdownItem } from '../services/expenseApi';
import { CustomDateInput } from '@/components/CustomDateInput';
import BankAccountSelector from '@/components/BankAccountSelector';

interface AddExpenseModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess?: () => void;
    categories?: ExpenseCategory[];
    initialData?: Expense | null;
}

type ModalView = 'form' | 'success' | 'error';
type PaymentMethod = 'cash' | 'upi' | 'card' | 'check' | 'both';

export default function AddExpenseModal({ isOpen, onClose, onSuccess, categories: propCategories, initialData }: AddExpenseModalProps) {
    const [localCategories, setLocalCategories] = useState<ExpenseCategory[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);
    const [view, setView] = useState<ModalView>('form');
    const [statusMessage, setStatusMessage] = useState('');

    const categories = propCategories || localCategories;

    const categoryDropdownRef = useRef<HTMLDivElement>(null);
    const paymentMethodRef = useRef<HTMLDivElement>(null);

    // Form State
    const [amount, setAmount] = useState('');
    const [categoryId, setCategoryId] = useState('');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [employeeName, setEmployeeName] = useState('');
    const [status, setStatus] = useState<'Paid' | 'Unpaid'>('Paid');
    const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PaymentMethod>('cash');
    const [paidAmount, setPaidAmount] = useState('');

    // Transaction Details
    const [upiTransactionId, setUpiTransactionId] = useState('');
    const [cardTransactionId, setCardTransactionId] = useState('');
    const [chequeNumber, setChequeNumber] = useState('');
    const [chequeDate, setChequeDate] = useState('');

    // Multipayment (Both) State
    const [bothAmounts, setBothAmounts] = useState({
        cash: '',
        upi: '',
        card: '',
        check: ''
    });

    // Bank Account States
    const [upiBankAccountId, setUpiBankAccountId] = useState('');
    const [cardBankAccountId, setCardBankAccountId] = useState('');
    const [chequeBankAccountId, setChequeBankAccountId] = useState('');
    const [bothBankAccounts, setBothBankAccounts] = useState<Record<string, string>>({});

    const setBothBankAccount = (method: string, accountId: string) => {
        setBothBankAccounts((prev) => ({ ...prev, [method]: accountId }));
    };

    // Reset form and view when modal opens
    useEffect(() => {
        if (isOpen) {
            if (initialData) {
                populateForm(initialData);
            } else {
                resetForm();
            }
            setView('form');
        }
    }, [isOpen, initialData]);

    const populateForm = (data: Expense) => {
        setAmount(parseFloat(data.amount).toString());
        setCategoryId(data.categoryId);
        setDate(data.expenseDate.split('T')[0]);
        setEmployeeName(data.givenBy || '');
        setStatus(parseFloat(data.paidAmount) > 0 ? 'Paid' : 'Unpaid');

        if (data.paymentMethod === 'multiple') {
            setSelectedPaymentMethod('both');
            const amounts = { cash: '', upi: '', card: '', check: '' };
            const bAccounts: Record<string, string> = {};
            data.paymentBreakdown.forEach(item => {
                if (item.method === 'cash') amounts.cash = item.amount.toString();
                if (item.method === 'upi') {
                    amounts.upi = item.amount.toString();
                    setUpiTransactionId(item.transactionId || '');
                    if (item.bankAccountId) bAccounts['upi'] = item.bankAccountId;
                }
                if (item.method === 'card') {
                    amounts.card = item.amount.toString();
                    setCardTransactionId(item.transactionId || '');
                    if (item.bankAccountId) bAccounts['card'] = item.bankAccountId;
                }
                if (item.method === 'check') {
                    amounts.check = item.amount.toString();
                    setChequeNumber(item.transactionId || '');
                    if (item.bankAccountId) bAccounts['check'] = item.bankAccountId;
                }
            });
            setBothAmounts(amounts);
            setBothBankAccounts(bAccounts);
        } else {
            const method = (data.paymentMethod as PaymentMethod) || 'cash';
            setSelectedPaymentMethod(method);
            setPaidAmount(parseFloat(data.paidAmount).toString());
            if (method === 'upi') {
                setUpiTransactionId(data.transactionId || '');
                setUpiBankAccountId(data.paymentBreakdown?.[0]?.bankAccountId || '');
            }
            if (method === 'card') {
                setCardTransactionId(data.transactionId || '');
                setCardBankAccountId(data.paymentBreakdown?.[0]?.bankAccountId || '');
            }
            if (method === 'check') {
                setChequeNumber(data.checkNumber || '');
                setChequeBankAccountId(data.paymentBreakdown?.[0]?.bankAccountId || '');
            }
        }
        setStatusMessage('');
    };

    const resetForm = () => {
        setAmount('');
        setCategoryId('');
        setDate(new Date().toISOString().split('T')[0]);
        setEmployeeName('');
        setStatus('Paid');
        setSelectedPaymentMethod('cash');
        setPaidAmount('');
        setUpiBankAccountId('');
        setCardBankAccountId('');
        setChequeBankAccountId('');
        setBothBankAccounts({});
        setBothAmounts({ cash: '', upi: '', card: '', check: '' });
        setStatusMessage('');
    };

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (categoryDropdownRef.current && !categoryDropdownRef.current.contains(event.target as Node)) {
                setIsCategoryDropdownOpen(false);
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

        document.addEventListener('wheel', handleWheel, { passive: false });
        return () => document.removeEventListener('wheel', handleWheel);
    }, []);

    // Load categories only if not provided by prop
    useEffect(() => {
        const loadCategories = async () => {
            if (propCategories && propCategories.length > 0) {
                // If categories are provided via props, use them and set initial categoryId if not already set
                if (!categoryId && propCategories.length > 0) {
                    setCategoryId(propCategories[0].id);
                }
                return; // Skip fetching if props are provided
            }

            try {
                const data = await fetchExpenseCategories();
                const activeCategories = data.filter(c => c.isActive);
                setLocalCategories(activeCategories);
                if (activeCategories.length > 0) {
                    setCategoryId(activeCategories[0].id);
                }
            } catch (error) {
                console.error('Failed to load categories:', error);
            }
        };

        if (isOpen) {
            loadCategories();
        }
    }, [isOpen, propCategories, categoryId]); // Added categoryId to dependencies to prevent re-setting if already selected

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!categoryId || !amount || !date) return;

        setIsSubmitting(true);
        try {
            const now = new Date();
            const breakdown: PaymentBreakdownItem[] = [];
            const methodsArr: string[] = [];

            if (status === 'Paid') {
                if (selectedPaymentMethod === 'both') {
                    Object.entries(bothAmounts).forEach(([method, val]) => {
                        const amt = parseFloat(val);
                        if (amt > 0) {
                            methodsArr.push(method);
                            const item: PaymentBreakdownItem = { method, amount: amt };
                            if (method === 'upi') {
                                item.transactionId = upiTransactionId;
                                item.bankAccountId = bothBankAccounts['upi'];
                            }
                            if (method === 'card') {
                                item.transactionId = cardTransactionId;
                                item.bankAccountId = bothBankAccounts['card'];
                            }
                            if (method === 'check') {
                                item.transactionId = chequeNumber;
                                item.bankAccountId = bothBankAccounts['check'];
                            }
                            breakdown.push(item);
                        }
                    });
                } else {
                    methodsArr.push(selectedPaymentMethod);
                    const item: PaymentBreakdownItem = { method: selectedPaymentMethod, amount: parseFloat(paidAmount || amount) };
                    if (selectedPaymentMethod === 'upi') {
                        item.transactionId = upiTransactionId;
                        item.bankAccountId = upiBankAccountId || undefined;
                    }
                    if (selectedPaymentMethod === 'card') {
                        item.transactionId = cardTransactionId;
                        item.bankAccountId = cardBankAccountId || undefined;
                    }
                    if (selectedPaymentMethod === 'check') {
                        item.transactionId = chequeNumber;
                        item.bankAccountId = chequeBankAccountId || undefined;
                    }
                    breakdown.push(item);
                }
            }

            const payload: ExpenseCreatePayload = {
                amount: parseFloat(amount),
                categoryId: categoryId,
                expenseDate: date,
                expenseTime: new Date(`${date}T${now.toTimeString().split(' ')[0]}`).toISOString(),
                givenBy: employeeName,
                paidAmount: status === 'Paid' ? (selectedPaymentMethod === 'both' ? breakdown.reduce((sum, b) => sum + b.amount, 0) : parseFloat(paidAmount || amount)) : 0,
                remarks: `Status: ${status}`,
            };

            // Only add payment-related fields if status is 'Paid'
            if (status === 'Paid') {
                payload.paymentMethod = selectedPaymentMethod === 'both' ? 'multiple' : selectedPaymentMethod;
                payload.paymentMethods = methodsArr;
                payload.paymentBreakdown = breakdown;

                // Add transaction-specific fields
                if (selectedPaymentMethod === 'upi') {
                    payload.transactionId = upiTransactionId;
                } else if (selectedPaymentMethod === 'card') {
                    payload.transactionId = cardTransactionId;
                } else if (selectedPaymentMethod === 'check') {
                    payload.checkNumber = chequeNumber;
                }
            }

            if (initialData?.id) {
                await updateExpense(initialData.id, payload);
            } else {
                await createExpense(payload);
            }

            setView('success');
            setStatusMessage(`Successfully ${initialData ? 'updated' : 'added'} the expense`);

            if (onSuccess) onSuccess();
        } catch (error: unknown) {
            const errorMessage = error instanceof Error ? error.message : 'Failed to add expense. Please try again.';
            setView('error');
            setStatusMessage(errorMessage);
        } finally {
            setIsSubmitting(false);
        }
    };

    const selectedCategory = categories.find(c => c.id === categoryId);
    const paymentOptions: { label: string, value: PaymentMethod }[] = [
        { label: 'UPI', value: 'upi' },
        { label: 'CARD', value: 'card' },
        { label: 'CASH', value: 'cash' },
        { label: 'CHEQUE', value: 'check' },
        { label: 'BOTH', value: 'both' },
    ];

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={view === 'form' ? (initialData ? "Edit Expense" : "Add New Expense") : ""}
            maxWidth="650px"
        >
            <style jsx global>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 6px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: #E2E8F0;
                    border-radius: 10px;
                }
            `}</style>

            <div className="relative overflow-y-auto max-h-[70vh] custom-scrollbar pr-4 pl-1">
                {view === 'form' && (
                    <form onSubmit={handleSubmit} className="flex flex-col gap-5 animate-in fade-in duration-300 pb-2">
                        {/* Date Field */}
                        <div className="flex flex-row items-center gap-4">
                            <label className="w-[140px] text-[#1E293B] font-semibold text-[15px]">
                                Date <span className="text-red-500">*</span>
                            </label>
                            <div className="relative flex-1 group">
                                <CustomDateInput
                                    value={date}
                                    onChange={(e) => setDate(e.target.value)}
                                    className="w-full h-[46px] px-4 py-2 bg-[#F8FAFC] border border-[#E9EDF7] rounded-[10px] text-[#1E293B] focus:outline-none focus:border-[#4F46E5] transition-colors cursor-pointer text-sm"
                                    required
                                />
                                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-[#94A3B8] group-hover:text-[#4F46E5] transition-colors">
                                    <Calendar size={18} />
                                </div>
                            </div>
                        </div>

                        {/* Category Field */}
                        <div className="flex flex-row items-center gap-4">
                            <label className="w-[140px] text-[#1E293B] font-semibold text-[15px]">
                                Category <span className="text-red-500">*</span>
                            </label>
                            <div className="relative flex-1" ref={categoryDropdownRef}>
                                <button
                                    type="button"
                                    onClick={() => setIsCategoryDropdownOpen(!isCategoryDropdownOpen)}
                                    className={`
                                        flex w-full items-center justify-between h-[46px] px-4 rounded-[10px] border border-[#E9EDF7] 
                                        bg-[#F8FAFC] text-sm text-[#1E293B] transition-all duration-200 
                                        focus:outline-none focus:ring-1 focus:ring-[#4F46E5]
                                        ${isCategoryDropdownOpen ? 'ring-1 ring-[#4F46E5]' : ''}
                                    `}
                                >
                                    <span className="truncate">{selectedCategory?.categoryName || 'Select a category'}</span>
                                    <ChevronDown
                                        size={18}
                                        className={`text-[#94A3B8] transition-transform duration-200 ${isCategoryDropdownOpen ? 'rotate-180' : ''}`}
                                    />
                                </button>

                                {isCategoryDropdownOpen && (
                                    <div className="absolute top-[calc(100%+4px)] left-0 z-[60] w-full py-1.5 rounded-xl bg-white shadow-[0_10px_30px_rgba(0,0,0,0.1)] border border-[#E9EDF7] max-h-[200px] overflow-y-auto custom-scrollbar animate-in fade-in slide-in-from-top-1 duration-200">
                                        {categories.length > 0 ? (
                                            categories.map((cat) => (
                                                <button
                                                    key={cat.id}
                                                    type="button"
                                                    onClick={() => { setCategoryId(cat.id); setIsCategoryDropdownOpen(false); }}
                                                    className={`
                                                        flex w-full items-center px-4 py-2 text-sm transition-colors hover:bg-[#F8FAFC] 
                                                        ${cat.id === categoryId ? 'bg-[#F8FAFC] text-[#4F46E5] font-semibold' : 'text-[#1E293B]'}
                                                    `}
                                                >
                                                    {cat.categoryName}
                                                </button>
                                            ))
                                        ) : (
                                            <div className="px-4 py-2 text-sm text-[#94A3B8]">No categories found</div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Amount Field */}
                        <div className="flex flex-row items-center gap-4">
                            <label className="w-[140px] text-[#1E293B] font-semibold text-[15px]">
                                Total Amount <span className="text-red-500">*</span>
                            </label>
                            <div className="relative flex-1">
                                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#1E293B] font-bold text-sm">₹</div>
                                <input
                                    type="number"
                                    value={amount}
                                    onChange={(e) => setAmount(e.target.value)}
                                    placeholder="0.00"
                                    step="0.01"
                                    className="w-full h-[46px] pl-10 pr-4 py-2 bg-[#F8FAFC] border border-[#E9EDF7] rounded-[10px] text-[#1E293B] font-bold text-base focus:outline-none focus:border-[#4F46E5] transition-colors"
                                    required
                                />
                            </div>
                        </div>

                        {/* Employee Name Field */}
                        <div className="flex flex-row items-center gap-4">
                            <label className="w-[140px] text-[#1E293B] font-semibold text-[15px]">
                                Employee Name
                            </label>
                            <input
                                type="text"
                                value={employeeName}
                                onChange={(e) => setEmployeeName(e.target.value)}
                                placeholder="Enter employee name"
                                className="flex-1 h-[46px] px-4 py-2 bg-[#F8FAFC] border border-[#E9EDF7] rounded-[10px] text-[#1E293B] focus:outline-none focus:border-[#4F46E5] transition-colors text-sm"
                            />
                        </div>

                        {/* Status Toggle */}
                        <div className="flex flex-row items-center gap-4">
                            <label className="w-[140px] text-[#1E293B] font-semibold text-[15px]">
                                Status
                            </label>
                            <div className="flex items-center gap-3">
                                {['Paid', 'Unpaid'].map((s) => (
                                    <button
                                        key={s}
                                        type="button"
                                        onClick={() => {
                                            setStatus(s as 'Paid' | 'Unpaid');
                                            if (s === 'Unpaid') {
                                                setPaidAmount('0');
                                            } else if (s === 'Paid') {
                                                // Scroll to payment method section after a brief delay
                                                setTimeout(() => {
                                                    paymentMethodRef.current?.scrollIntoView({
                                                        behavior: 'smooth',
                                                        block: 'start'
                                                    });
                                                }, 200);
                                            }
                                        }}
                                        className={`px-6 py-2 rounded-full font-bold text-[13px] transition-all border ${status === s ? 'bg-[#4F46E5] text-white border-[#4F46E5]' : 'bg-white text-[#64748B] border-[#E9EDF7] hover:border-[#4F46E5]/30'}`}
                                    >
                                        {s}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Payment Details (Shown if Status is Paid) */}
                        <div className={`overflow-hidden transition-all duration-500 ease-in-out ${status === 'Paid' ? 'max-h-[800px] opacity-100' : 'max-h-0 opacity-0 pointer-events-none'}`}>
                            <div ref={paymentMethodRef} className="flex flex-col gap-5 p-5 bg-[#F8FAFC] rounded-[14px] border border-[#E9EDF7]">
                                <div className="flex flex-col gap-3">
                                    <label className="text-[#0F172A] font-bold text-[14px]">Payment Method</label>
                                    <div className="flex flex-wrap gap-2">
                                        {paymentOptions.map((opt) => (
                                            <button
                                                key={opt.value}
                                                type="button"
                                                onClick={() => setSelectedPaymentMethod(opt.value)}
                                                className={`px-4 py-2 rounded-lg font-semibold text-[12px] transition-all uppercase border ${selectedPaymentMethod === opt.value ? 'bg-[#4F46E5] text-white border-[#4F46E5] shadow-sm' : 'bg-white border-[#E9EDF7] text-[#64748B] hover:border-[#4F46E5]/50'}`}
                                            >
                                                {opt.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {selectedPaymentMethod === 'both' ? (
                                    <div className="flex flex-col gap-4 animate-in fade-in slide-in-from-top-2 duration-300">
                                        <div className="grid grid-cols-2 gap-4">
                                            {/* Cash */}
                                            <div className="flex flex-col gap-1.5">
                                                <label className="text-[#1E293B] font-semibold text-[12px]">Cash Amount</label>
                                                <input type="number" value={bothAmounts.cash} onChange={(e) => setBothAmounts({ ...bothAmounts, cash: e.target.value })} placeholder="0.00" className="h-[40px] px-3 bg-white border border-[#E9EDF7] rounded-lg text-sm text-[#1E293B] focus:outline-none focus:border-[#4F46E5]" />
                                            </div>
                                            {/* UPI */}
                                            <div className="flex flex-col gap-1.5">
                                                <label className="text-[#1E293B] font-semibold text-[12px]">UPI Amount</label>
                                                <input type="number" value={bothAmounts.upi} onChange={(e) => setBothAmounts({ ...bothAmounts, upi: e.target.value })} placeholder="0.00" className="h-[40px] px-3 bg-white border border-[#E9EDF7] rounded-lg text-sm text-[#1E293B] focus:outline-none focus:border-[#4F46E5]" />
                                            </div>
                                            {/* Card */}
                                            <div className="flex flex-col gap-1.5">
                                                <label className="text-[#1E293B] font-semibold text-[12px]">Card Amount</label>
                                                <input type="number" value={bothAmounts.card} onChange={(e) => setBothAmounts({ ...bothAmounts, card: e.target.value })} placeholder="0.00" className="h-[40px] px-3 bg-white border border-[#E9EDF7] rounded-lg text-sm text-[#1E293B] focus:outline-none focus:border-[#4F46E5]" />
                                            </div>
                                            {/* Cheque */}
                                            <div className="flex flex-col gap-1.5">
                                                <label className="text-[#1E293B] font-semibold text-[12px]">Cheque Amount</label>
                                                <input type="number" value={bothAmounts.check} onChange={(e) => setBothAmounts({ ...bothAmounts, check: e.target.value })} placeholder="0.00" className="h-[40px] px-3 bg-white border border-[#E9EDF7] rounded-lg text-sm text-[#1E293B] focus:outline-none focus:border-[#4F46E5]" />
                                            </div>
                                        </div>
                                        {(parseFloat(bothAmounts.upi) > 0 || parseFloat(bothAmounts.card) > 0 || parseFloat(bothAmounts.check) > 0) && (
                                            <div className="flex flex-col gap-3 p-3 bg-white border border-[#E9EDF7] rounded-lg mt-1">
                                                {parseFloat(bothAmounts.upi) > 0 && (
                                                    <div className="flex flex-col gap-1.5">
                                                        <label className="text-[#1E293B] font-semibold text-[12px]">UPI Transaction ID</label>
                                                        <input type="text" value={upiTransactionId} onChange={(e) => setUpiTransactionId(e.target.value)} placeholder="TXN123456" className="h-[36px] px-3 border border-[#E9EDF7] rounded-md text-xs" />
                                                        <BankAccountSelector
                                                            value={bothBankAccounts['upi'] || ''}
                                                            onChange={(id) => setBothBankAccount('upi', id)}
                                                            className="mt-1"
                                                        />
                                                    </div>
                                                )}
                                                {parseFloat(bothAmounts.card) > 0 && (
                                                    <div className="flex flex-col gap-1.5">
                                                        <label className="text-[#1E293B] font-semibold text-[12px]">Card Transaction ID</label>
                                                        <input type="text" value={cardTransactionId} onChange={(e) => setCardTransactionId(e.target.value)} placeholder="TXN123456" className="h-[36px] px-3 border border-[#E9EDF7] rounded-md text-xs" />
                                                        <BankAccountSelector
                                                            value={bothBankAccounts['card'] || ''}
                                                            onChange={(id) => setBothBankAccount('card', id)}
                                                            className="mt-1"
                                                        />
                                                    </div>
                                                )}
                                                {parseFloat(bothAmounts.check) > 0 && (
                                                    <div className="grid grid-cols-2 gap-3">
                                                        <div className="flex flex-col gap-1.5">
                                                            <label className="text-[#1E293B] font-semibold text-[12px]">Cheque Number</label>
                                                            <input type="text" value={chequeNumber} onChange={(e) => setChequeNumber(e.target.value)} placeholder="123456" className="h-[36px] px-3 border border-[#E9EDF7] rounded-md text-xs" />
                                                        </div>
                                                        <div className="flex flex-col gap-1.5">
                                                            <label className="text-[#1E293B] font-semibold text-[12px]">Cheque Date</label>
                                                            <div className="relative group">
                                                                <CustomDateInput
                                                                    value={chequeDate}
                                                                    onChange={(e) => setChequeDate(e.target.value)}
                                                                    className="w-full h-[36px] px-3 border border-[#E9EDF7] rounded-md text-xs bg-white focus:outline-none focus:border-[#4F46E5] cursor-pointer"
                                                                />
                                                                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#94A3B8] group-hover:text-[#4F46E5] transition-colors">
                                                                    <Calendar size={14} />
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div className="flex flex-col gap-4 animate-in fade-in slide-in-from-top-1 duration-200">
                                        <div className="flex flex-col gap-1.5">
                                            <label className="text-[#1E293B] font-semibold text-[12px]">Paid Amount</label>
                                            <input
                                                type="number"
                                                value={paidAmount}
                                                onChange={(e) => setPaidAmount(e.target.value)}
                                                placeholder={`Enter amount (Max: ${amount || '0.00'})`}
                                                className="h-[44px] px-4 bg-white border border-[#E9EDF7] rounded-lg text-sm text-[#1E293B] focus:outline-none focus:border-[#4F46E5]"
                                            />
                                        </div>

                                        {selectedPaymentMethod === 'upi' && (
                                            <div className="flex flex-col gap-1.5">
                                                <label className="text-[#1E293B] font-semibold text-[12px]">UPI Transaction ID</label>
                                                <input type="text" value={upiTransactionId} onChange={(e) => setUpiTransactionId(e.target.value)} placeholder="TXN123456" className="h-[40px] px-4 bg-white border border-[#E9EDF7] rounded-lg text-sm" />
                                                <BankAccountSelector
                                                    value={upiBankAccountId}
                                                    onChange={setUpiBankAccountId}
                                                    className="mt-1"
                                                />
                                            </div>
                                        )}
                                        {selectedPaymentMethod === 'card' && (
                                            <div className="flex flex-col gap-1.5">
                                                <label className="text-[#1E293B] font-semibold text-[12px]">Card Transaction ID</label>
                                                <input type="text" value={cardTransactionId} onChange={(e) => setCardTransactionId(e.target.value)} placeholder="TXN123456" className="h-[40px] px-4 bg-white border border-[#E9EDF7] rounded-lg text-sm" />
                                                <BankAccountSelector
                                                    value={cardBankAccountId}
                                                    onChange={setCardBankAccountId}
                                                    className="mt-1"
                                                />
                                            </div>
                                        )}
                                        {selectedPaymentMethod === 'check' && (
                                            <div className="flex flex-col gap-3">
                                                <div className="grid grid-cols-2 gap-4">
                                                    <div className="flex flex-col gap-1.5">
                                                        <label className="text-[#1E293B] font-semibold text-[12px]">Cheque Number</label>
                                                        <input type="text" value={chequeNumber} onChange={(e) => setChequeNumber(e.target.value)} placeholder="123456" className="h-[40px] px-4 bg-white border border-[#E9EDF7] rounded-lg text-sm" />
                                                    </div>
                                                    <div className="flex flex-col gap-1.5">
                                                        <label className="text-[#1E293B] font-semibold text-[12px]">Cheque Date</label>
                                                        <div className="relative group">
                                                            <CustomDateInput
                                                                value={chequeDate}
                                                                onChange={(e) => setChequeDate(e.target.value)}
                                                                className="w-full h-[40px] px-4 bg-white border border-[#E9EDF7] rounded-lg text-sm focus:outline-none focus:border-[#4F46E5] cursor-pointer"
                                                            />
                                                            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-[#94A3B8] group-hover:text-[#4F46E5] transition-colors">
                                                                <Calendar size={16} />
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                                <BankAccountSelector
                                                    value={chequeBankAccountId}
                                                    onChange={setChequeBankAccountId}
                                                    className="mt-1"
                                                />
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>



                        {/* Submit Button */}
                        <div className="mt-2 flex justify-end">
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className={`
                                    flex flex-row justify-center items-center px-8 h-[48px] bg-[#4F46E5] rounded-[10px] 
                                    hover:bg-[#4338CA] transition-all text-white font-bold text-sm
                                    ${isSubmitting ? 'opacity-80 cursor-not-allowed' : 'hover:-translate-y-0.5 active:translate-y-0'}
                                `}
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Processing...
                                    </>
                                ) : (
                                    <>
                                        {initialData ? 'Update Expense' : 'Add Expense'}
                                        <ArrowRight className="ml-2 h-4 w-4" />
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                )}

                {(view === 'success' || view === 'error') && (
                    <div className="flex flex-col items-center justify-center py-12 text-center animate-in zoom-in-95 duration-300">
                        <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-6 ${view === 'success' ? 'bg-green-100' : 'bg-red-100'}`}>
                            {view === 'success' ? <CheckCircle2 className="w-10 h-10 text-green-600" /> : <XCircle className="w-10 h-10 text-red-600" />}
                        </div>
                        <h2 className={`text-xl font-bold mb-3 ${view === 'success' ? 'text-green-800' : 'text-red-800'}`}>
                            {view === 'success' ? 'Success!' : 'Submission Failed'}
                        </h2>
                        <p className="text-[#64748B] text-base mb-10 max-w-[320px]">{statusMessage}</p>
                        <div className="flex gap-3">
                            {view === 'error' ? (
                                <button onClick={() => setView('form')} className="px-6 h-11 rounded-full border border-[#E9EDF7] text-[#0F172A] font-bold text-sm hover:bg-gray-50 transition-all">Go Back</button>
                            ) : (
                                <button onClick={() => { resetForm(); setView('form'); }} className="px-6 h-11 rounded-full border border-[#E9EDF7] text-[#0F172A] font-bold text-sm hover:bg-gray-50 transition-all">Add Another</button>
                            )}
                            <button onClick={onClose} className={`px-8 h-11 rounded-full text-white font-bold text-sm transition-all hover:-translate-y-0.5 ${view === 'success' ? 'bg-green-600' : 'bg-red-600'}`}>Close</button>
                        </div>
                    </div>
                )}
            </div>
        </Modal>
    );
}
