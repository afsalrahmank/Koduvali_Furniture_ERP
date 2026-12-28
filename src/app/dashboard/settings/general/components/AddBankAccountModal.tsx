'use client';

import React, { useState, useEffect } from 'react';
import { Modal } from '@/components/Modal';
import { ArrowRight, Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { createBankAccount, BankAccountRequest, AccountType } from '../services/bankAccountApi';

interface AddBankAccountModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess?: (newAccountId: string) => void;
}

type ModalView = 'form' | 'success' | 'error';

const ACCOUNT_TYPE_OPTIONS: { value: AccountType; label: string }[] = [
    { value: 'savings', label: 'Savings Account' },
    { value: 'current', label: 'Current / Business Account' },
    { value: 'overdraft', label: 'Overdraft / Credit Line' },
    { value: 'cash', label: 'Physical Cash Drawer' },
];

export default function AddBankAccountModal({ isOpen, onClose, onSuccess }: AddBankAccountModalProps) {
    const [view, setView] = useState<ModalView>('form');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [statusMessage, setStatusMessage] = useState('');

    const [formData, setFormData] = useState<BankAccountRequest>({
        accountName: '',
        bankName: '',
        accountNumber: '',
        accountHolderName: '',
        accountType: 'current',
        ifscCode: '',
        branchName: '',
        openingBalance: 0,
    });

    // Reset form when modal opens
    useEffect(() => {
        if (isOpen) {
            setFormData({
                accountName: '',
                bankName: '',
                accountNumber: '',
                accountHolderName: '',
                accountType: 'current',
                ifscCode: '',
                branchName: '',
                openingBalance: 0,
            });
            setView('form');
            setStatusMessage('');
        }
    }, [isOpen]);

    const handleChange = (field: keyof BankAccountRequest, value: string | number) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);

        try {
            const response = await createBankAccount(formData);
            setView('success');
            setStatusMessage('Bank account created successfully!');
            if (onSuccess) onSuccess(response.id);
        } catch (error: unknown) {
            const errorMessage = error instanceof Error ? error.message : 'Failed to create bank account. Please try again.';
            setView('error');
            setStatusMessage(errorMessage);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={view === 'form' ? "Add New Bank Account" : ""}
            maxWidth="600px"
        >
            <div className="relative overflow-y-auto max-h-[75vh] custom-scrollbar pr-2 pl-1">
                {view === 'form' && (
                    <form onSubmit={handleSubmit} className="flex flex-col gap-5 animate-in fade-in duration-300 pb-2">

                        {/* Account Name */}
                        <div className="flex flex-col gap-1.5">
                            <label className="text-[#1E293B] font-semibold text-[15px]">
                                Account Name <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                value={formData.accountName}
                                onChange={(e) => handleChange('accountName', e.target.value)}
                                placeholder="e.g. HDFC Business A/c"
                                className="w-full h-[46px] px-4 py-2 bg-[#F8FAFC] border border-[#E9EDF7] rounded-[10px] text-[#1E293B] focus:outline-none focus:border-[#4F46E5] transition-colors text-sm"
                                required
                            />
                        </div>

                        {/* Bank Name & Branch */}
                        <div className="grid grid-cols-2 gap-4">
                            <div className="flex flex-col gap-1.5">
                                <label className="text-[#1E293B] font-semibold text-[15px]">
                                    Bank Name <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={formData.bankName}
                                    onChange={(e) => handleChange('bankName', e.target.value)}
                                    placeholder="e.g. HDFC Bank"
                                    className="w-full h-[46px] px-4 py-2 bg-[#F8FAFC] border border-[#E9EDF7] rounded-[10px] text-[#1E293B] focus:outline-none focus:border-[#4F46E5] transition-colors text-sm"
                                    required
                                />
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <label className="text-[#1E293B] font-semibold text-[15px]">
                                    Branch Name
                                </label>
                                <input
                                    type="text"
                                    value={formData.branchName}
                                    onChange={(e) => handleChange('branchName', e.target.value)}
                                    placeholder="e.g. MG Road Branch"
                                    className="w-full h-[46px] px-4 py-2 bg-[#F8FAFC] border border-[#E9EDF7] rounded-[10px] text-[#1E293B] focus:outline-none focus:border-[#4F46E5] transition-colors text-sm"
                                />
                            </div>
                        </div>

                        {/* Account Number & IFSC */}
                        <div className="grid grid-cols-2 gap-4">
                            <div className="flex flex-col gap-1.5">
                                <label className="text-[#1E293B] font-semibold text-[15px]">
                                    Account Number <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={formData.accountNumber}
                                    onChange={(e) => handleChange('accountNumber', e.target.value)}
                                    placeholder="Enter account number"
                                    className="w-full h-[46px] px-4 py-2 bg-[#F8FAFC] border border-[#E9EDF7] rounded-[10px] text-[#1E293B] focus:outline-none focus:border-[#4F46E5] transition-colors text-sm"
                                    required
                                />
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <label className="text-[#1E293B] font-semibold text-[15px]">
                                    IFSC Code
                                </label>
                                <input
                                    type="text"
                                    value={formData.ifscCode}
                                    onChange={(e) => handleChange('ifscCode', e.target.value.toUpperCase())}
                                    placeholder="e.g. HDFC0001234"
                                    className="w-full h-[46px] px-4 py-2 bg-[#F8FAFC] border border-[#E9EDF7] rounded-[10px] text-[#1E293B] focus:outline-none focus:border-[#4F46E5] transition-colors text-sm uppercase"
                                />
                            </div>
                        </div>

                        {/* Account Holder Name */}
                        <div className="flex flex-col gap-1.5">
                            <label className="text-[#1E293B] font-semibold text-[15px]">
                                Account Holder Name <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                value={formData.accountHolderName}
                                onChange={(e) => handleChange('accountHolderName', e.target.value)}
                                placeholder="Name as per bank records"
                                className="w-full h-[46px] px-4 py-2 bg-[#F8FAFC] border border-[#E9EDF7] rounded-[10px] text-[#1E293B] focus:outline-none focus:border-[#4F46E5] transition-colors text-sm"
                                required
                            />
                        </div>

                        {/* Account Type & Opening Balance */}
                        <div className="grid grid-cols-2 gap-4">
                            <div className="flex flex-col gap-1.5">
                                <label className="text-[#1E293B] font-semibold text-[15px]">
                                    Account Type <span className="text-red-500">*</span>
                                </label>
                                <select
                                    value={formData.accountType}
                                    onChange={(e) => handleChange('accountType', e.target.value as AccountType)}
                                    className="w-full h-[46px] px-4 py-2 bg-[#F8FAFC] border border-[#E9EDF7] rounded-[10px] text-[#1E293B] focus:outline-none focus:border-[#4F46E5] transition-colors text-sm appearance-none"
                                    style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' fill=\'none\' viewBox=\'0 0 24 24\' stroke=\'%2364748B\'%3E%3Cpath stroke-linecap=\'round\' stroke-linejoin=\'round\' stroke-width=\'2\' d=\'M19 9l-7 7-7-7\'%3E%3C/path%3E%3C/svg%3E")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right 1rem center', backgroundSize: '1.25rem' }}
                                >
                                    {ACCOUNT_TYPE_OPTIONS.map(opt => (
                                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <label className="text-[#1E293B] font-semibold text-[15px]">
                                    Opening Balance <span className="text-red-500">*</span>
                                </label>
                                <div className="relative">
                                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#1E293B] font-bold text-sm">₹</div>
                                    <input
                                        type="number"
                                        value={formData.openingBalance}
                                        onChange={(e) => handleChange('openingBalance', parseFloat(e.target.value) || 0)}
                                        placeholder="0.00"
                                        step="0.01"
                                        className="w-full h-[46px] pl-10 pr-4 py-2 bg-[#F8FAFC] border border-[#E9EDF7] rounded-[10px] text-[#1E293B] focus:outline-none focus:border-[#4F46E5] transition-colors text-sm font-semibold"
                                        required
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Submit Button */}
                        <div className="mt-4 flex justify-end">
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
                                        Create Bank Account
                                        <ArrowRight className="ml-2 h-4 w-4" />
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                )}

                {(view === 'success' || view === 'error') && (
                    <div className="flex flex-col items-center justify-center py-10 text-center animate-in zoom-in-95 duration-300">
                        <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-6 ${view === 'success' ? 'bg-green-100' : 'bg-red-100'}`}>
                            {view === 'success' ? <CheckCircle2 className="w-10 h-10 text-green-600" /> : <XCircle className="w-10 h-10 text-red-600" />}
                        </div>
                        <h2 className={`text-xl font-bold mb-3 ${view === 'success' ? 'text-green-800' : 'text-red-800'}`}>
                            {view === 'success' ? 'Success!' : 'Request Failed'}
                        </h2>
                        <p className="text-[#64748B] text-base mb-8 max-w-[320px]">{statusMessage}</p>
                        <div className="flex gap-3">
                            {view === 'error' && (
                                <button
                                    onClick={() => setView('form')}
                                    className="px-6 h-11 rounded-full border border-[#E9EDF7] text-[#0F172A] font-bold text-sm hover:bg-gray-50 transition-all"
                                >
                                    Try Again
                                </button>
                            )}
                            <button
                                onClick={onClose}
                                className={`px-8 h-11 rounded-full text-white font-bold text-sm transition-all hover:-translate-y-0.5 ${view === 'success' ? 'bg-green-600' : 'bg-red-600'}`}
                            >
                                Close
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </Modal>
    );
}
