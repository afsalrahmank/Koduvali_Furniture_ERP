'use client';

import React, { useState, useEffect } from 'react';
import { X, ChevronDown, Loader2 } from 'lucide-react';
import {
    createLedgerAccount,
    updateLedgerAccount,
    getLedgerAccountById,
    CreateAccountPayload,
    LedgerAccount,
} from '../services/chartOfAccountsApi';

interface AccountModalProps {
    isOpen: boolean;
    onClose: () => void;
    /** Pass undefined for create mode, an account id for edit mode */
    editAccountId?: string;
    /** Pass a parent account id to pre-select it when creating a subledger */
    defaultParentId?: string;
    /** All accounts to pick a parent account from */
    accounts?: LedgerAccount[];
    onCreated: (account: LedgerAccount) => void;
    onUpdated: (account: LedgerAccount) => void;
}

const ACCOUNT_TYPES: { label: string; value: CreateAccountPayload['type'] }[] = [
    { label: 'Asset', value: 'ASSET' },
    { label: 'Liability', value: 'LIABILITY' },
    { label: 'Equity', value: 'EQUITY' },
    { label: 'Income', value: 'INCOME' },
    { label: 'Expense', value: 'EXPENSE' },
];

const SUB_TYPES: Record<CreateAccountPayload['type'], { label: string; value: string }[]> = {
    ASSET: [
        { label: 'Other Asset', value: 'other_asset' },
        { label: 'Current Asset', value: 'current_asset' },
        { label: 'Cash', value: 'cash' },
        { label: 'Bank', value: 'bank' },
        { label: 'Fixed Asset', value: 'fixed_asset' },
        { label: 'Accounts Receivable', value: 'accounts_receivable' },
        { label: 'Stock', value: 'stock' },
        { label: 'Payment Clearing Account', value: 'payment_clearing_account' },
        { label: 'Intangible Asset', value: 'intangible_asset' },
        { label: 'Non Current Asset', value: 'non_current_asset' },
        { label: 'Deferred Tax Asset', value: 'deferred_tax_asset' },
    ],
    LIABILITY: [
        { label: 'Current Liability', value: 'current_liability' },
        { label: 'Credit Card', value: 'credit_card' },
        { label: 'Long Term Liability', value: 'long_term_liability' },
        { label: 'Other Liability', value: 'other_liability' },
        { label: 'Accounts Payable', value: 'accounts_payable' },
        { label: 'Overseas Tax Payable', value: 'overseas_tax_payable' },
        { label: 'Deferred Tax Liability', value: 'deferred_tax_liability' },
    ],
    EQUITY: [
        { label: 'Equity', value: 'equity' },
    ],
    INCOME: [
        { label: 'Income', value: 'income' },
        { label: 'Other Income', value: 'other_income' },
        { label: 'Contra Revenue', value: 'contra_revenue' },
    ],
    EXPENSE: [
        { label: 'Expense', value: 'expense' },
        { label: 'Cost Of Goods Sold', value: 'cogs' },
        { label: 'Contra COGS', value: 'contra_cogs' },
        { label: 'Other Expense', value: 'other_expense' },
    ],
};

const OPENING_BALANCE_TYPES: { label: string; value: CreateAccountPayload['openingBalanceType'] }[] = [
    { label: 'Debit (DR)', value: 'DEBIT' },
    { label: 'Credit (CR)', value: 'CREDIT' },
];

const initialForm = {
    code: '',
    name: '',
    type: '' as CreateAccountPayload['type'] | '',
    subType: '',
    openingBalance: '',
    openingBalanceType: 'DEBIT' as CreateAccountPayload['openingBalanceType'],
    isActive: true,
    parentId: '',
    description: '',
};

export const AccountModal: React.FC<AccountModalProps> = ({
    isOpen,
    onClose,
    editAccountId,
    defaultParentId,
    accounts = [],
    onCreated,
    onUpdated,
}) => {
    const isEditMode = Boolean(editAccountId);

    const [formData, setFormData] = useState(initialForm);
    const [isLoadingAccount, setIsLoadingAccount] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Available parent accounts (cannot choose itself or its children)
    const availableParents = accounts.filter(
        (a) => a.id !== editAccountId && (!editAccountId || a.parentId !== editAccountId)
    );

    // When opening in edit mode, fetch the existing account and populate the form
    useEffect(() => {
        if (!isOpen) return;

        if (editAccountId) {
            setIsLoadingAccount(true);
            setError(null);
            getLedgerAccountById(editAccountId)
                .then((account) => {
                    setFormData({
                        code: account.code ?? '',
                        name: account.name,
                        type: account.type,
                        subType: account.subType ?? '',
                        openingBalance: String(account.openingBalance ?? ''),
                        openingBalanceType: account.openingBalanceType || (account.type === 'ASSET' || account.type === 'EXPENSE' ? 'DEBIT' : 'CREDIT'),
                        isActive: account.isActive,
                        parentId: account.parentId ?? '',
                        description: account.description ?? '',
                    });
                })
                .catch((err) => {
                    setError(err instanceof Error ? err.message : 'Failed to load account details.');
                })
                .finally(() => setIsLoadingAccount(false));
        } else {
            // Reset for create mode
            const parent = defaultParentId ? accounts.find(a => a.id === defaultParentId) : undefined;
            setFormData({
                ...initialForm,
                parentId: defaultParentId || '',
                type: (parent?.type as CreateAccountPayload['type']) || '',
                subType: parent?.subType || '',
            });
            setError(null);
        }
    }, [isOpen, editAccountId, defaultParentId, accounts]);

    if (!isOpen) return null;

    const handleClose = () => {
        setFormData(initialForm);
        setError(null);
        onClose();
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.type) return;

        setIsSubmitting(true);
        setError(null);

        try {
            if (isEditMode && editAccountId) {
                // Edit — send updatable fields
                const updated = await updateLedgerAccount(editAccountId, {
                    name: formData.name,
                    subType: formData.subType,
                    isActive: formData.isActive,
                    openingBalance: parseFloat(formData.openingBalance) || 0,
                    openingBalanceType: formData.openingBalanceType,
                    parentId: formData.parentId ? formData.parentId : null,
                    ...(formData.description.trim() && { description: formData.description.trim() }),
                });
                onUpdated(updated);
            } else {
                // Create — send all fields
                const payload: CreateAccountPayload = {
                    code: formData.code,
                    name: formData.name,
                    type: formData.type,
                    subType: formData.subType,
                    openingBalance: parseFloat(formData.openingBalance) || 0,
                    openingBalanceType: formData.openingBalanceType,
                    ...(formData.parentId.trim() && { parentId: formData.parentId.trim() }),
                    ...(formData.description.trim() && { description: formData.description.trim() }),
                };
                const created = await createLedgerAccount(payload);
                onCreated(created);
            }
            handleClose();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const field = (label: string, required = false) => (
        <label className="text-sm font-semibold text-[#64748B] font-['DM_Sans'] ml-1">
            {label}{required && <span className="text-[#4F46E5] ml-0.5">*</span>}
        </label>
    );

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            {/* Overlay */}
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity" onClick={handleClose} />

            {/* Modal Content */}
            <div className="relative w-full max-w-[520px] bg-white rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
                <div className="flex items-center justify-between p-6 border-b border-gray-100">
                    <h2 className="text-xl font-bold text-[#1E293B] font-['DM_Sans'] tracking-[-0.02em]">
                        {isEditMode ? 'Edit Account' : 'Create New Account'}
                    </h2>
                    <button
                        type="button"
                        onClick={handleClose}
                        className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-400 hover:text-gray-600"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Loading skeleton while fetching account for edit */}
                {isLoadingAccount ? (
                    <div className="p-6 flex items-center justify-center py-16 gap-3 text-[#94A3B8] text-sm">
                        <Loader2 size={18} className="animate-spin text-[#4F46E5]" />
                        Loading account details…
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">

                        {/* Error Banner */}
                        {error && (
                            <div className="px-4 py-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600 font-['Inter']">
                                {error}
                            </div>
                        )}

                        {/* Account Name */}
                        <div className="space-y-2">
                            {field('Account Name', true)}
                            <input
                                type="text"
                                required
                                placeholder="e.g. Telephone Expense"
                                className="w-full px-4 py-3 rounded-xl border border-gray-100 focus:outline-none focus:border-[#4F46E5] focus:ring-1 focus:ring-[#4F46E5] transition-all font-['Inter'] text-[15px] placeholder:text-gray-300 shadow-sm"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            {/* Account Code — read-only in edit mode */}
                            <div className="space-y-2">
                                {field('Account Code', !isEditMode)}
                                <input
                                    type="text"
                                    required={!isEditMode}
                                    readOnly={isEditMode}
                                    placeholder="e.g. 6001"
                                    className={`w-full px-4 py-3 rounded-xl border border-gray-100 font-['Inter'] text-[15px] shadow-sm transition-all ${isEditMode
                                            ? 'bg-gray-50 text-[#94A3B8] cursor-not-allowed'
                                            : 'focus:outline-none focus:border-[#4F46E5] focus:ring-1 focus:ring-[#4F46E5] placeholder:text-gray-300'
                                        }`}
                                    value={formData.code}
                                    onChange={(e) => !isEditMode && setFormData({ ...formData, code: e.target.value })}
                                />
                            </div>

                            {/* Account Type — read-only in edit mode */}
                            <div className="space-y-2">
                                {field('Account Type', !isEditMode)}
                                <div className="relative">
                                    <select
                                        required={!isEditMode}
                                        disabled={isEditMode}
                                        className={`w-full appearance-none px-4 py-3 rounded-xl border border-gray-100 bg-white font-['Inter'] text-[15px] shadow-sm transition-all ${isEditMode
                                                ? 'bg-gray-50 text-[#94A3B8] cursor-not-allowed opacity-70'
                                                : 'focus:outline-none focus:border-[#4F46E5] focus:ring-1 focus:ring-[#4F46E5] cursor-pointer'
                                            }`}
                                        value={formData.type}
                                        onChange={(e) =>
                                            setFormData({ ...formData, type: e.target.value as CreateAccountPayload['type'], subType: '' })
                                        }
                                    >
                                        <option value="" disabled>Select Type</option>
                                        {ACCOUNT_TYPES.map(({ label, value }) => (
                                            <option key={value} value={value}>{label}</option>
                                        ))}
                                    </select>
                                    <ChevronDown size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            {/* Sub Type */}
                            <div className="space-y-2">
                                {field('Sub Type', true)}
                                <div className="relative">
                                    <select
                                        required
                                        disabled={!formData.type}
                                        className="w-full appearance-none px-4 py-3 rounded-xl border border-gray-100 focus:outline-none focus:border-[#4F46E5] focus:ring-1 focus:ring-[#4F46E5] bg-white transition-all font-['Inter'] text-[15px] shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                        value={formData.subType}
                                        onChange={(e) => setFormData({ ...formData, subType: e.target.value })}
                                    >
                                        <option value="" disabled>
                                            {formData.type ? 'Select Sub Type' : 'Select Type first'}
                                        </option>
                                        {formData.type && SUB_TYPES[formData.type].map(({ label, value }) => (
                                            <option key={value} value={value}>{label}</option>
                                        ))}
                                    </select>
                                    <ChevronDown size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                                </div>
                            </div>

                            {/* Opening Balance */}
                            <div className="space-y-2">
                                {field('Opening Balance')}
                                <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    placeholder="0.00"
                                    className="w-full px-4 py-3 rounded-xl border border-gray-100 focus:outline-none focus:border-[#4F46E5] focus:ring-1 focus:ring-[#4F46E5] transition-all font-['Inter'] text-[15px] placeholder:text-gray-300 shadow-sm"
                                    value={formData.openingBalance}
                                    onChange={(e) => setFormData({ ...formData, openingBalance: e.target.value })}
                                />
                            </div>
                        </div>

                        {/* Parent Account / Main Ledger (Optional) */}
                        <div className="space-y-2">
                            {field('Parent Account / Main Ledger (Optional)')}
                            <div className="relative">
                                <select
                                    className="w-full appearance-none px-4 py-3 rounded-xl border border-gray-100 focus:outline-none focus:border-[#4F46E5] focus:ring-1 focus:ring-[#4F46E5] bg-white transition-all font-['Inter'] text-[15px] shadow-sm cursor-pointer"
                                    value={formData.parentId}
                                    onChange={(e) => {
                                        const selectedParentId = e.target.value;
                                        const parent = accounts.find((a) => a.id === selectedParentId);
                                        setFormData((prev) => ({
                                            ...prev,
                                            parentId: selectedParentId,
                                            ...(parent && !isEditMode
                                                ? {
                                                      type: parent.type as CreateAccountPayload['type'],
                                                      subType: parent.subType || prev.subType,
                                                  }
                                                : {}),
                                        }));
                                    }}
                                >
                                    <option value="">None (Top-Level Main Ledger)</option>
                                    {availableParents.map((p) => (
                                        <option key={p.id} value={p.id}>
                                            {p.code ? `${p.code} - ${p.name}` : p.name} ({p.type})
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                            </div>
                            <p className="text-[12px] text-gray-400 ml-1">
                                Select a main ledger to make this a subledger, or leave as &ldquo;None&rdquo; for a top-level main ledger.
                            </p>
                        </div>

                        {/* Opening Balance Type */}
                        <div className="space-y-2">
                            {field('Opening Balance Type', true)}
                            <div className="flex gap-3">
                                {OPENING_BALANCE_TYPES.map(({ label, value }) => (
                                    <button
                                        key={value}
                                        type="button"
                                        onClick={() => setFormData({ ...formData, openingBalanceType: value })}
                                        className={`flex-1 py-3 rounded-xl border text-sm font-semibold font-['DM_Sans'] transition-all ${formData.openingBalanceType === value
                                                ? 'border-[#4F46E5] bg-[rgba(79,70,229,0.05)] text-[#4F46E5]'
                                                : 'border-gray-100 text-[#64748B] hover:bg-gray-50'
                                            }`}
                                    >
                                        {label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Active toggle — only in edit mode */}
                        {isEditMode && (
                            <div className="flex items-center justify-between px-4 py-3 rounded-xl border border-gray-100 bg-gray-50/50">
                                <span className="text-sm font-semibold text-[#64748B] font-['DM_Sans']">Active</span>
                                <button
                                    type="button"
                                    onClick={() => setFormData({ ...formData, isActive: !formData.isActive })}
                                    className={`relative w-11 h-6 rounded-full transition-colors ${formData.isActive ? 'bg-[#4F46E5]' : 'bg-gray-200'
                                        }`}
                                >
                                    <span
                                        className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${formData.isActive ? 'translate-x-5' : 'translate-x-0'
                                            }`}
                                    />
                                </button>
                            </div>
                        )}

                        {/* Description */}
                        <div className="space-y-2">
                            {field('Description')}
                            <textarea
                                rows={2}
                                placeholder="Optional description"
                                className="w-full px-4 py-3 rounded-xl border border-gray-100 focus:outline-none focus:border-[#4F46E5] focus:ring-1 focus:ring-[#4F46E5] transition-all font-['Inter'] text-[15px] placeholder:text-gray-300 shadow-sm resize-none"
                                value={formData.description}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            />
                        </div>

                        {/* Actions */}
                        <div className="flex gap-4 pt-2">
                            <button
                                type="button"
                                onClick={handleClose}
                                disabled={isSubmitting}
                                className="flex-1 py-3 px-6 rounded-xl border border-gray-100 font-bold text-[#64748B] hover:bg-gray-50 transition-all font-['DM_Sans'] disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="flex-1 py-3 px-6 rounded-xl bg-[#4F46E5] text-white font-bold hover:bg-[#4338CA] transition-all shadow-lg shadow-pink-100 hover:shadow-pink-200 hover:scale-[1.02] active:scale-[0.98] font-['DM_Sans'] disabled:opacity-70 disabled:cursor-not-allowed disabled:scale-100 flex items-center justify-center gap-2"
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader2 size={16} className="animate-spin" />
                                        {isEditMode ? 'Saving…' : 'Creating…'}
                                    </>
                                ) : (
                                    isEditMode ? 'Save Changes' : 'Create Account'
                                )}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
};
