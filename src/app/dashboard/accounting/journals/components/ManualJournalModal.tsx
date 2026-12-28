'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { X, Plus, Trash2, ChevronDown, AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';
import { createJournalEntry, updateJournalEntry, JournalEntry } from '../services/journalEntriesApi';
import { getLedgerAccounts, LedgerAccount } from '../../chart-of-accounts/services/chartOfAccountsApi';

// ─── Types ────────────────────────────────────────────────────────────────────

interface JournalLine {
    id: string;
    accountId: string;
    lineNarration: string;
    debit: string;
    credit: string;
}

interface ManualJournalModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSaved: (entryId: string) => void;
    initialEntry?: JournalEntry | null;
}

// kept for backward compat if page still imports it
export interface JournalFormData {
    date: string;
    narration: string;
    lines: { accountId: string; accountName: string; debit: number; credit: number }[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const TYPE_LABEL: Record<string, string> = {
    ASSET: 'Asset',
    LIABILITY: 'Liability',
    EQUITY: 'Equity',
    INCOME: 'Income',
    EXPENSE: 'Expense',
};

const GROUP_ORDER = ['ASSET', 'LIABILITY', 'EQUITY', 'INCOME', 'EXPENSE'];

const newLine = (): JournalLine => ({
    id: Math.random().toString(36).slice(2),
    accountId: '',
    lineNarration: '',
    debit: '',
    credit: '',
});

const parseAmt = (v: string): number => {
    const n = parseFloat(v);
    return isNaN(n) || n < 0 ? 0 : n;
};

const fmt = (n: number) =>
    n === 0 ? '0.00' : n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// ─── Sub-components ───────────────────────────────────────────────────────────

const FieldLabel = ({ children, required }: { children: React.ReactNode; required?: boolean }) => (
    <label className="text-sm font-semibold text-[#64748B] font-['DM_Sans'] ml-1">
        {children}
        {required && <span className="text-[#4F46E5] ml-0.5">*</span>}
    </label>
);

const inputBase =
    "w-full px-4 py-3 rounded-xl border border-gray-100 focus:outline-none focus:border-[#4F46E5] focus:ring-1 focus:ring-[#4F46E5] transition-all font-['Inter'] text-[14px] placeholder:text-gray-300 shadow-sm bg-white";

// ─── Main Component ───────────────────────────────────────────────────────────

export const ManualJournalModal: React.FC<ManualJournalModalProps> = ({
    isOpen,
    onClose,
    onSaved,
    initialEntry,
}) => {
    const today = new Date().toISOString().split('T')[0];

    const [date, setDate] = useState(today);
    const [narration, setNarration] = useState('');
    const [lines, setLines] = useState<JournalLine[]>([newLine(), newLine()]);

    // Accounts from API
    const [accounts, setAccounts] = useState<LedgerAccount[]>([]);
    const [accountsLoading, setAccountsLoading] = useState(false);
    const [accountsError, setAccountsError] = useState<string | null>(null);

    // Submit state
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);

    // ── Populate state when initialEntry changes ───────────────────────────────
    useEffect(() => {
        if (!isOpen) return;

        if (initialEntry) {
            setDate(initialEntry.entryDate.split('T')[0]);
            setNarration(initialEntry.narration);
            setLines(initialEntry.lines.map(l => ({
                id: l.id,
                accountId: l.accountId,
                lineNarration: l.narration || '',
                debit: parseFloat(l.debitAmount) > 0 ? l.debitAmount : '',
                credit: parseFloat(l.creditAmount) > 0 ? l.creditAmount : '',
            })));
        } else {
            setDate(today);
            setNarration('');
            setLines([newLine(), newLine()]);
        }
        
        setAccountsLoading(true);
        setAccountsError(null);
        getLedgerAccounts()
            .then(setAccounts)
            .catch((err) => {
                setAccountsError(err instanceof Error ? err.message : 'Failed to load accounts.');
            })
            .finally(() => setAccountsLoading(false));
    }, [isOpen, initialEntry, today]);

    // ── Derived totals ──────────────────────────────────────────────────────────
    const totalDebit = lines.reduce((s, l) => s + parseAmt(l.debit), 0);
    const totalCredit = lines.reduce((s, l) => s + parseAmt(l.credit), 0);
    const isBalanced = totalDebit > 0 && totalCredit > 0 && Math.abs(totalDebit - totalCredit) < 0.001;
    const hasEntries = totalDebit > 0 || totalCredit > 0;

    // ── Line handlers ───────────────────────────────────────────────────────────
    const updateLine = useCallback(
        (id: string, field: keyof JournalLine, value: string) => {
            setLines(prev => prev.map(l => (l.id === id ? { ...l, [field]: value } : l)));
        },
        []
    );

    const addLine = () => setLines(prev => [...prev, newLine()]);

    const removeLine = (id: string) => {
        if (lines.length <= 2) return;
        setLines(prev => prev.filter(l => l.id !== id));
    };

    const handleDebitChange = (id: string, value: string) => {
        updateLine(id, 'debit', value);
        if (value) updateLine(id, 'credit', '');
    };

    const handleCreditChange = (id: string, value: string) => {
        updateLine(id, 'credit', value);
        if (value) updateLine(id, 'debit', '');
    };

    // ── Submit ──────────────────────────────────────────────────────────────────
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!isBalanced) return;

        const filledLines = lines.filter(
            l => l.accountId && (parseAmt(l.debit) > 0 || parseAmt(l.credit) > 0)
        );

        if (filledLines.length < 2) {
            setSubmitError('A journal entry must have at least 2 lines.');
            return;
        }

        setIsSubmitting(true);
        setSubmitError(null);

        try {
            const payload = {
                entryDate: date,
                narration: narration.trim(),
                lines: filledLines.map(l => {
                    // Only include ID if it's an existing line from the initial set
                    const isExisting = initialEntry?.lines.some(il => il.id === l.id);
                    return {
                        ...(isExisting && { id: l.id }),
                        accountId: l.accountId,
                        debitAmount: parseAmt(l.debit),
                        creditAmount: parseAmt(l.credit),
                        ...(l.lineNarration.trim() && { narration: l.lineNarration.trim() }),
                    };
                }),
            };

            const savedEntry = initialEntry?.id
                ? await updateJournalEntry(initialEntry.id, payload)
                : await createJournalEntry(payload);

            onSaved(savedEntry.id);
            handleClose();
        } catch (err) {
            setSubmitError(err instanceof Error ? err.message : 'Failed to save journal entry. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleClose = () => {
        setDate(today);
        setNarration('');
        setLines([newLine(), newLine()]);
        setSubmitError(null);
        onClose();
    };

    if (!isOpen) return null;

    // Group accounts for <optgroup>
    const groupedAccounts = GROUP_ORDER.reduce<Record<string, LedgerAccount[]>>((acc, type) => {
        acc[type] = accounts.filter(a => a.type === type && a.isActive);
        return acc;
    }, {});

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            {/* Backdrop */}
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity" onClick={handleClose} />

            {/* Modal */}
            <div className="relative w-full max-w-[800px] bg-white rounded-2xl shadow-2xl flex flex-col max-h-[90vh] animate-in fade-in zoom-in duration-300">

                {/* Header */}
                <div className="flex items-center justify-between px-7 py-5 border-b border-gray-100 flex-shrink-0">
                    <div>
                        <h2 className="text-xl font-bold text-[#1E293B] font-['DM_Sans'] tracking-[-0.02em]">
                            {initialEntry ? 'Edit Manual Journal' : 'New Manual Journal'}
                        </h2>
                        <p className="text-sm text-[#94A3B8] font-['DM_Sans'] mt-0.5">
                            Entry will be saved as <span className="font-semibold text-[#B7791F]">DRAFT</span> — post it to lock.
                        </p>
                    </div>
                    <button
                        aria-label="Close modal"
                        onClick={handleClose}
                        className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-400 hover:text-gray-600"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Scrollable Body */}
                <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
                    <div className="flex-1 overflow-y-auto px-7 py-6 space-y-6">

                        {/* Submit error */}
                        {submitError && (
                            <div className="px-4 py-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600 font-['Inter']">
                                {submitError}
                            </div>
                        )}

                        {/* Date + Narration */}
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <FieldLabel required>Entry Date</FieldLabel>
                                <input
                                    type="date"
                                    required
                                    value={date}
                                    onChange={e => setDate(e.target.value)}
                                    className={inputBase}
                                />
                            </div>
                            <div className="space-y-2">
                                <FieldLabel required>Narration</FieldLabel>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g. Rent payment for March 2026"
                                    value={narration}
                                    onChange={e => setNarration(e.target.value)}
                                    className={inputBase}
                                />
                            </div>
                        </div>

                        {/* Account Lines */}
                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-bold text-[#1E293B] font-['DM_Sans']">
                                    Account Lines
                                </span>
                                <span className="text-xs text-[#94A3B8] font-['DM_Sans']">
                                    Enter debit OR credit per row
                                </span>
                            </div>

                            {/* Accounts loading / error */}
                            {accountsLoading && (
                                <div className="flex items-center gap-2 py-3 text-[#94A3B8] text-sm font-['Inter']">
                                    <Loader2 size={15} className="animate-spin text-[#4F46E5]" />
                                    Loading accounts…
                                </div>
                            )}
                            {accountsError && (
                                <div className="px-4 py-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600 font-['Inter']">
                                    {accountsError}
                                </div>
                            )}

                            {/* Table */}
                            <div className="rounded-[16px] border border-gray-100 overflow-hidden">
                                {/* Table Header */}
                                <div className="grid grid-cols-[1fr_160px_110px_110px_36px] gap-3 bg-gray-50 px-4 py-3">
                                    <span className="text-[12px] font-semibold text-[#94A3B8] font-['DM_Sans'] uppercase tracking-wide">Account</span>
                                    <span className="text-[12px] font-semibold text-[#94A3B8] font-['DM_Sans'] uppercase tracking-wide">Line Narration</span>
                                    <span className="text-[12px] font-semibold text-[#94A3B8] font-['DM_Sans'] uppercase tracking-wide text-right">Debit (₹)</span>
                                    <span className="text-[12px] font-semibold text-[#94A3B8] font-['DM_Sans'] uppercase tracking-wide text-right">Credit (₹)</span>
                                    <span />
                                </div>

                                {/* Rows */}
                                <div className="divide-y divide-gray-50">
                                    {lines.map((line) => (
                                        <div
                                            key={line.id}
                                            className="grid grid-cols-[1fr_160px_110px_110px_36px] gap-3 items-center px-4 py-3"
                                        >
                                            {/* Account Dropdown */}
                                            <div className="relative">
                                                <select
                                                    value={line.accountId}
                                                    onChange={e => updateLine(line.id, 'accountId', e.target.value)}
                                                    disabled={accountsLoading}
                                                    className="w-full appearance-none px-3 py-2.5 rounded-xl border border-gray-100 focus:outline-none focus:border-[#4F46E5] focus:ring-1 focus:ring-[#4F46E5] bg-white text-[13px] font-['Inter'] text-[#1E293B] shadow-sm cursor-pointer pr-8 disabled:opacity-50 disabled:cursor-not-allowed"
                                                >
                                                    <option value="">Select account…</option>
                                                    {GROUP_ORDER.map(type => {
                                                        const groupAccounts = groupedAccounts[type] ?? [];
                                                        if (groupAccounts.length === 0) return null;
                                                        return (
                                                            <optgroup key={type} label={TYPE_LABEL[type] ?? type}>
                                                                {groupAccounts.map(acc => (
                                                                    <option key={acc.id} value={acc.id}>
                                                                        {acc.code ? `${acc.code} – ` : ''}{acc.name}
                                                                    </option>
                                                                ))}
                                                            </optgroup>
                                                        );
                                                    })}
                                                </select>
                                                <ChevronDown
                                                    size={14}
                                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                                                />
                                            </div>

                                            {/* Line Narration */}
                                            <input
                                                type="text"
                                                placeholder="Optional…"
                                                value={line.lineNarration}
                                                onChange={e => updateLine(line.id, 'lineNarration', e.target.value)}
                                                className="w-full px-3 py-2.5 rounded-xl border border-gray-100 focus:outline-none focus:border-[#4F46E5] focus:ring-1 focus:ring-[#4F46E5] bg-white text-[13px] font-['Inter'] text-[#1E293B] shadow-sm placeholder:text-gray-300"
                                            />

                                            {/* Debit */}
                                            <input
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                placeholder="0.00"
                                                value={line.debit}
                                                disabled={!!line.credit}
                                                onChange={e => handleDebitChange(line.id, e.target.value)}
                                                className="w-full px-3 py-2.5 rounded-xl border text-[13px] font-['Inter'] text-right shadow-sm transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none focus:outline-none focus:border-[#4F46E5] focus:ring-1 focus:ring-[#4F46E5] disabled:bg-gray-50 disabled:border-gray-100 disabled:text-gray-300 disabled:cursor-not-allowed disabled:shadow-none bg-white border-gray-100 text-[#1E293B]"
                                            />

                                            {/* Credit */}
                                            <input
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                placeholder="0.00"
                                                value={line.credit}
                                                disabled={!!line.debit}
                                                onChange={e => handleCreditChange(line.id, e.target.value)}
                                                className="w-full px-3 py-2.5 rounded-xl border text-[13px] font-['Inter'] text-right shadow-sm transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none focus:outline-none focus:border-[#4F46E5] focus:ring-1 focus:ring-[#4F46E5] disabled:bg-gray-50 disabled:border-gray-100 disabled:text-gray-300 disabled:cursor-not-allowed disabled:shadow-none bg-white border-gray-100 text-[#1E293B]"
                                            />

                                            {/* Delete */}
                                            <button
                                                type="button"
                                                onClick={() => removeLine(line.id)}
                                                disabled={lines.length <= 2}
                                                className="flex items-center justify-center w-8 h-8 rounded-lg text-gray-300 hover:text-[#4F46E5] hover:bg-pink-50 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                                            >
                                                <Trash2 size={15} />
                                            </button>
                                        </div>
                                    ))}
                                </div>

                                {/* Totals Row */}
                                <div className="grid grid-cols-[1fr_160px_110px_110px_36px] gap-3 items-center px-4 py-3 bg-gray-50 border-t border-gray-100">
                                    <span className="text-[13px] font-bold text-[#1E293B] font-['DM_Sans'] col-span-2">Total</span>
                                    <span className={`text-[13px] font-bold text-right font-['Inter'] ${hasEntries && !isBalanced ? 'text-[#4F46E5]' : 'text-[#1E293B]'}`}>
                                        ₹ {fmt(totalDebit)}
                                    </span>
                                    <span className={`text-[13px] font-bold text-right font-['Inter'] ${hasEntries && !isBalanced ? 'text-[#4F46E5]' : 'text-[#1E293B]'}`}>
                                        ₹ {fmt(totalCredit)}
                                    </span>
                                    <span />
                                </div>
                            </div>

                            {/* Add Row */}
                            <button
                                type="button"
                                onClick={addLine}
                                className="flex items-center gap-2 px-4 py-2 text-[13px] font-semibold text-[#4F46E5] font-['DM_Sans'] hover:bg-pink-50 rounded-xl transition-colors"
                            >
                                <Plus size={15} />
                                Add Row
                            </button>

                            {/* Balance Status */}
                            {hasEntries && (
                                <div
                                    className={`flex items-center gap-3 px-4 py-3 rounded-xl ${isBalanced
                                        ? 'bg-[rgba(16,185,129,0.08)] border border-[#10B981]/30'
                                        : 'bg-[rgba(79,70,229,0.05)] border border-[#4F46E5]/30'
                                        }`}
                                >
                                    {isBalanced ? (
                                        <CheckCircle2 size={16} className="text-[#10B981] flex-shrink-0" />
                                    ) : (
                                        <AlertTriangle size={16} className="text-[#4F46E5] flex-shrink-0" />
                                    )}
                                    <div className="flex-1">
                                        {isBalanced ? (
                                            <span className="text-[13px] font-semibold text-[#10B981] font-['DM_Sans']">
                                                Journal is balanced — Debit and Credit totals match.
                                            </span>
                                        ) : (
                                            <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5">
                                                <span className="text-[13px] font-bold text-[#4F46E5] font-['DM_Sans']">
                                                    Unbalanced
                                                </span>
                                                <span className="text-[12px] text-[#4F46E5]/80 font-['Inter']">
                                                    Difference: ₹ {fmt(Math.abs(totalDebit - totalCredit))}
                                                    {' '}
                                                    {totalDebit > totalCredit ? '(excess Debit)' : '(excess Credit)'}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex gap-4 text-[12px] font-['Inter'] flex-shrink-0">
                                        <span className="text-[#64748B]">Dr: <strong className="text-[#1E293B]">₹ {fmt(totalDebit)}</strong></span>
                                        <span className="text-[#64748B]">Cr: <strong className="text-[#1E293B]">₹ {fmt(totalCredit)}</strong></span>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="flex gap-3 px-7 py-5 border-t border-gray-100 flex-shrink-0">
                        <button
                            type="button"
                            onClick={handleClose}
                            disabled={isSubmitting}
                            className="flex-1 py-3 px-6 rounded-xl border border-gray-100 font-bold text-[#64748B] hover:bg-gray-50 transition-all font-['DM_Sans'] text-sm disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={!isBalanced || !date || !narration.trim() || isSubmitting}
                            className="flex-1 py-3 px-6 rounded-xl bg-[#4F46E5] text-white font-bold hover:bg-[#4338CA] transition-all shadow-lg shadow-pink-100 hover:shadow-pink-200 hover:scale-[1.02] active:scale-[0.98] font-['DM_Sans'] text-sm disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:shadow-none flex items-center justify-center gap-2"
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 size={15} className="animate-spin" />
                                    Saving…
                                </>
                            ) : (
                                initialEntry ? 'Update Journal' : 'Save as Draft'
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
