'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
    ChevronLeft,
    BookOpen,
    Loader2,
    AlertCircle,
    Layers,
    Search,
    User,
    Truck,
    ArrowRight,
    FolderTree,
    FileDown,
} from 'lucide-react';
import DashboardLayout, { CardGrid } from '../../../components/DashboardLayout';
import DashboardHeader from '../../../components/DashboardHeader';
import { DashboardProvider } from '../../../context/DashboardContext';
import { useAuthContext } from '@/context/AuthContext';
import {
    getGeneralLedger,
    type GeneralLedgerReport,
} from '../services/generalLedgerApi';
import {
    getLedgerAccounts,
    type LedgerAccount,
} from '../../chart-of-accounts/services/chartOfAccountsApi';
import {
    getTrialBalanceReport,
    type TrialBalanceRow,
} from '../../reports/services/accountingReportsApi';
import { resolveLedgerName } from '../partyLedgers';
import { downloadLedgerPdf } from './ledgerPdf';

// ─── Helpers ───────────────────────────────────────────────────────────────────

const fmtAmt = (n: number | undefined | null) => {
    if (n === undefined || n === null || isNaN(Number(n))) return '₹ 0.00';
    return '₹ ' + Math.abs(Number(n)).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const formatDate = (iso: string) => {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const TYPE_COLORS: Record<string, { colorClass: string; textColorClass: string; badgeClass: string }> = {
    ASSET:     { colorClass: 'bg-blue-50',   textColorClass: 'text-blue-500',   badgeClass: 'bg-blue-50 text-blue-600'   },
    LIABILITY: { colorClass: 'bg-orange-50', textColorClass: 'text-orange-500', badgeClass: 'bg-orange-50 text-orange-600' },
    EQUITY:    { colorClass: 'bg-purple-50', textColorClass: 'text-purple-500', badgeClass: 'bg-purple-50 text-purple-600' },
    INCOME:    { colorClass: 'bg-green-50',  textColorClass: 'text-green-500',  badgeClass: 'bg-green-50 text-green-600'  },
    EXPENSE:   { colorClass: 'bg-rose-50',   textColorClass: 'text-rose-500',   badgeClass: 'bg-rose-50 text-rose-600'   },
};

function TypeBadge({ type }: { type: string }) {
    const cfg = TYPE_COLORS[type?.toUpperCase()] ?? { badgeClass: 'bg-gray-50 text-gray-500' };
    return (
        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${cfg.badgeClass}`}>
            {type}
        </span>
    );
}

export interface SubledgerItem {
    id: string;
    code: string;
    name: string;
    type: string;
    subType?: string | null;
    partyType?: 'customer' | 'vendor' | null;
    partyId?: string | null;
    openingBalance: number;
    openingBalanceType: string;
    periodDebit: number;
    periodCredit: number;
    closingBalance: number;
    closingBalanceType: 'DEBIT' | 'CREDIT';
    isActive: boolean;
    description?: string | null;
}

// ─── Page ──────────────────────────────────────────────────────────────────────
const LedgerDetailPage = () => {
    const params = useParams();
    const id = typeof params.id === 'string' ? params.id : '';

    const localISO = (d: Date) =>
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const now       = new Date();
    const today     = localISO(now);
    const yesterday = localISO(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
    const fyStart   = `${now.getMonth() < 3 ? now.getFullYear() - 1 : now.getFullYear()}-04-01`;

    const [startDate, setStartDate]           = useState(fyStart);
    const [endDate, setEndDate]               = useState(today);
    const [report, setReport]                 = useState<GeneralLedgerReport | null>(null);
    const [loading, setLoading]               = useState(true);
    const [error, setError]                   = useState<string | null>(null);
    const { isInitialized }                   = useAuthContext();

    // Tab state: 'statement' is default
    const [displayName, setDisplayName]       = useState<string | null>(null);
    // Vendor sub-ledgers are often auto-named "Vendor 2001-0001" — show the vendor's real name.
    const reportName = report?.accountName;
    useEffect(() => {
        let alive = true;
        setDisplayName(null);
        if (id && reportName && /^(vendor|customer)\s+\d/i.test(reportName)) {
            resolveLedgerName(id).then((n) => alive && setDisplayName(n));
        }
        return () => { alive = false; };
    }, [id, reportName]);

    const [activeTab, setActiveTab]                     = useState<'statement' | 'subledgers'>('statement');
    const [subledgers, setSubledgers]                   = useState<SubledgerItem[]>([]);
    const [subledgersLoading, setSubledgersLoading]     = useState(false);
    const [parentAccount, setParentAccount]             = useState<LedgerAccount | null>(null);
    const [subledgerSearch, setSubledgerSearch]         = useState('');
    const [subledgerCategory, setSubledgerCategory]     = useState<'ALL' | 'CUSTOMER' | 'VENDOR' | 'ACCOUNT'>('ALL');

    // ── Fetch General Ledger Report ──
    const fetchReport = useCallback(async () => {
        if (!id) return;
        setLoading(true);
        setError(null);
        try {
            const data = await getGeneralLedger({ accountId: id, startDate, endDate });
            setReport(data);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to load ledger');
        } finally {
            setLoading(false);
        }
    }, [id, startDate, endDate]);

    // ── Fetch Subledgers & Trial Balance details ──
    const fetchSubledgers = useCallback(async () => {
        if (!id) return;
        setSubledgersLoading(true);
        try {
            const [accRes, tbRes] = await Promise.allSettled([
                getLedgerAccounts({ includeParties: true, includeInactive: true }),
                getTrialBalanceReport({ startDate, endDate, detailed: true }),
            ]);

            const allAccounts: LedgerAccount[] = accRes.status === 'fulfilled'
                ? (Array.isArray(accRes.value) ? accRes.value : ((accRes.value as { data?: LedgerAccount[] })?.data || []))
                : [];

            const currentAccount = allAccounts.find((a) => a.id === id);

            // If current account has a parent, detect it
            if (currentAccount?.parentId) {
                const parent = allAccounts.find((a) => a.id === currentAccount.parentId);
                setParentAccount(parent || null);
            } else {
                setParentAccount(null);
            }

            // Find child sub-ledgers:
            // 1) parentId === current account id
            // 2) Or code prefixed with current account code (e.g. 1010-0001 under 1010)
            const currentCode = currentAccount?.code || '';
            const directChildren = allAccounts.filter((a) => {
                if (a.id === id) return false;
                if (a.parentId === id) return true;
                if (currentCode && a.code && a.code.startsWith(`${currentCode}-`)) return true;
                return false;
            });

            // Index trial balance movements
            const tbMap = new Map<string, TrialBalanceRow>();
            if (tbRes.status === 'fulfilled' && Array.isArray(tbRes.value)) {
                tbRes.value.forEach((row) => {
                    if (row.accountId) tbMap.set(row.accountId, row);
                    if (row.accountCode) tbMap.set(row.accountCode, row);
                });
            }

            const items: SubledgerItem[] = directChildren.map((child) => {
                const tb = tbMap.get(child.id) || (child.code ? tbMap.get(child.code) : undefined);
                const periodDebit  = tb ? Number(tb.periodDebit) || 0 : 0;
                const periodCredit = tb ? Number(tb.periodCredit) || 0 : 0;
                const opening = Number(child.openingBalance) || (tb ? (Number(tb.openingDebit) || Number(tb.openingCredit) || 0) : 0);
                const opType = (child.openingBalanceType || (tb && tb.openingDebit > 0 ? 'DEBIT' : 'CREDIT') || (child.type === 'ASSET' || child.type === 'EXPENSE' ? 'DEBIT' : 'CREDIT')).toUpperCase();

                let closingBalance = 0;
                let closingBalanceType: 'DEBIT' | 'CREDIT' = 'DEBIT';

                if (tb && (tb.closingDebit !== undefined || tb.closingCredit !== undefined)) {
                    if (Number(tb.closingDebit) > 0) {
                        closingBalance = Number(tb.closingDebit);
                        closingBalanceType = 'DEBIT';
                    } else if (Number(tb.closingCredit) > 0) {
                        closingBalance = Number(tb.closingCredit);
                        closingBalanceType = 'CREDIT';
                    } else {
                        closingBalance = 0;
                        closingBalanceType = opType === 'CREDIT' ? 'CREDIT' : 'DEBIT';
                    }
                } else {
                    const signedOpening = opType === 'CREDIT' ? -opening : opening;
                    const net = signedOpening + periodDebit - periodCredit;
                    closingBalance = Math.abs(net);
                    closingBalanceType = net >= 0 ? 'DEBIT' : 'CREDIT';
                }

                return {
                    id: child.id,
                    code: child.code,
                    name: child.name,
                    type: child.type,
                    subType: child.subType,
                    partyType: child.partyType,
                    partyId: child.partyId,
                    openingBalance: opening,
                    openingBalanceType: opType,
                    periodDebit,
                    periodCredit,
                    closingBalance,
                    closingBalanceType,
                    isActive: child.isActive,
                    description: child.description,
                };
            });

            // Sort by code numerically/alphabetically
            items.sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }));
            setSubledgers(items);
        } catch (err) {
            console.error('[LedgerDetail] Failed to load subledgers:', err);
        } finally {
            setSubledgersLoading(false);
        }
    }, [id, startDate, endDate]);

    useEffect(() => {
        if (!isInitialized) return;
        fetchReport();
        fetchSubledgers();
    }, [fetchReport, fetchSubledgers, isInitialized]);

    const todayLabel = new Date().toLocaleDateString('en-IN', {
        day: '2-digit', month: 'short', year: 'numeric',
    });

    // Sub-ledger filtering and counts
    const categoryCounts = useMemo(() => {
        let customer = 0;
        let vendor = 0;
        let account = 0;
        subledgers.forEach((item) => {
            if (item.partyType === 'customer') customer++;
            else if (item.partyType === 'vendor') vendor++;
            else account++;
        });
        const categoriesFound = (customer > 0 ? 1 : 0) + (vendor > 0 ? 1 : 0) + (account > 0 ? 1 : 0);
        return { customer, vendor, account, hasMultiple: categoriesFound > 1 };
    }, [subledgers]);

    const filteredSubledgers = useMemo(() => {
        const q = subledgerSearch.toLowerCase().trim();
        return subledgers.filter((item) => {
            if (subledgerCategory === 'CUSTOMER' && item.partyType !== 'customer') return false;
            if (subledgerCategory === 'VENDOR' && item.partyType !== 'vendor') return false;
            if (subledgerCategory === 'ACCOUNT' && (item.partyType === 'customer' || item.partyType === 'vendor')) return false;

            if (!q) return true;
            return (
                item.name.toLowerCase().includes(q) ||
                item.code.toLowerCase().includes(q) ||
                (item.subType && item.subType.toLowerCase().includes(q))
            );
        });
    }, [subledgers, subledgerSearch, subledgerCategory]);

    // Subledger totals
    const subTotals = useMemo(() => {
        return filteredSubledgers.reduce(
            (acc, item) => ({
                opening: acc.opening + item.openingBalance,
                debit: acc.debit + item.periodDebit,
                credit: acc.credit + item.periodCredit,
                closing: acc.closing + item.closingBalance,
            }),
            { opening: 0, debit: 0, credit: 0, closing: 0 }
        );
    }, [filteredSubledgers]);

    // ── Loading ──
    if (loading) {
        return (
            <DashboardProvider>
                <DashboardLayout>
                    <DashboardHeader />
                    <div className="flex items-center justify-center py-32">
                        <Loader2 size={32} className="animate-spin text-[#4F46E5]" />
                    </div>
                </DashboardLayout>
            </DashboardProvider>
        );
    }

    // ── Error / not found ──
    if (error || !report) {
        return (
            <DashboardProvider>
                <DashboardLayout>
                    <DashboardHeader />
                    <div className="flex flex-col items-center justify-center py-32 gap-4">
                        {error
                            ? <AlertCircle size={48} className="text-red-300" />
                            : <BookOpen size={48} className="text-gray-200" />}
                        <p className="text-[#64748B] font-['DM_Sans']">
                            {error ?? 'Ledger account not found.'}
                        </p>
                        <Link href="/dashboard/accounting/ledger"
                            className="text-sm text-[#4F46E5] font-semibold font-['DM_Sans'] hover:underline">
                            ← Back to Ledger
                        </Link>
                    </div>
                </DashboardLayout>
            </DashboardProvider>
        );
    }

    const cfg = TYPE_COLORS[report.accountType?.toUpperCase()] ?? TYPE_COLORS.ASSET;
    const accountName = displayName || report.accountName;
    const initials = (accountName || '').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('') || 'GL';

    // Support both entries and lines array from API response
    const rawLines = ((report.entries || report.lines || []) as unknown) as Array<Record<string, unknown>>;
    
    const lines = rawLines.map((entry) => ({
        journalEntryId: String(entry.journalEntryId || entry.id || ''),
        entryNumber: String(entry.entryNumber || ''),
        entryDate: String(entry.entryDate || entry.date || ''),
        narration: String(entry.narration || ''),
        lineNarration: entry.lineNarration ? String(entry.lineNarration) : null,
        sourceType: entry.sourceType ? String(entry.sourceType) : null,
        sourceNumber: entry.sourceNumber ? String(entry.sourceNumber) : null,
        contactName: entry.contactName ? String(entry.contactName) : (entry.contact ? String(entry.contact) : null),
        debitAmount: Number(entry.debitAmount ?? entry.debit) || 0,
        creditAmount: Number(entry.creditAmount ?? entry.credit) || 0,
        runningBalance: Number(entry.runningBalance ?? entry.balance) || 0,
        runningBalanceType: (entry.runningBalanceType || (Number(entry.runningBalance ?? entry.balance) >= 0 ? 'DEBIT' : 'CREDIT')) as 'DEBIT' | 'CREDIT',
    }));

    // Calculate total debits and credits dynamically if not provided by backend API
    const totalDebit = typeof report.totalDebit === 'number' && !isNaN(report.totalDebit)
        ? report.totalDebit
        : lines.reduce((sum, line) => sum + line.debitAmount, 0);

    const totalCredit = typeof report.totalCredit === 'number' && !isNaN(report.totalCredit)
        ? report.totalCredit
        : lines.reduce((sum, line) => sum + line.creditAmount, 0);

    // API sends 'Dr' / 'Cr' (sometimes 'DEBIT' / 'CREDIT'); fall back to the sign when absent.
    const isDebitType = (t: unknown, amount: number) => (t ? /^d/i.test(String(t)) : amount >= 0);
    const openType = isDebitType(report.openingBalanceType, report.openingBalance) ? 'DEBIT' : 'CREDIT';
    const closeType = isDebitType(report.closingBalanceType, report.closingBalance) ? 'DEBIT' : 'CREDIT';

    const handleDownloadPdf = () => {
        downloadLedgerPdf({
            storeName: 'Koduvali Furniture',
            accountName,
            accountCode: report.accountCode,
            accountType: report.accountType,
            parentName: parentAccount?.name ?? null,
            startDate,
            endDate,
            opening: { amount: report.openingBalance, isDebit: openType === 'DEBIT' },
            closing: { amount: report.closingBalance, isDebit: closeType === 'DEBIT' },
            totalDebit,
            totalCredit,
            lines: lines.map((l) => ({
                entryDate: l.entryDate,
                entryNumber: l.entryNumber,
                narration: [...new Set([l.narration, l.lineNarration].filter(Boolean))].join(' - '),
                contactName: l.contactName,
                sourceNumber: l.sourceNumber,
                debitAmount: l.debitAmount,
                creditAmount: l.creditAmount,
                runningBalance: l.runningBalance,
                isDebit: l.runningBalanceType === 'DEBIT',
            })),
        });
    };

    const openingLabel  = `${fmtAmt(report.openingBalance)} ${openType === 'DEBIT' ? 'Dr' : 'Cr'}`;
    const closingLabel  = `${fmtAmt(report.closingBalance)} ${closeType === 'DEBIT' ? 'Dr' : 'Cr'}`;
    const formattedSubType = report.accountSubType
        ? report.accountSubType.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
        : '';

    return (
        <DashboardProvider>
            <DashboardLayout>
                <DashboardHeader />

                {/* ── Breadcrumb ── */}
                <div className="flex items-center gap-2 mb-5 text-sm font-['DM_Sans'] flex-wrap">
                    <Link href="/dashboard/accounting/ledger"
                        className="flex items-center gap-1 text-[#64748B] hover:text-[#4F46E5] transition-colors">
                        <ChevronLeft size={14} />
                        <span>Ledger</span>
                    </Link>
                    {parentAccount && (
                        <>
                            <span className="text-[#94A3B8]">/</span>
                            <Link
                                href={`/dashboard/accounting/ledger/${parentAccount.id}`}
                                className="flex items-center gap-1 text-[#64748B] hover:text-[#4F46E5] transition-colors"
                                title="Parent Control Account"
                            >
                                <FolderTree size={13} className="text-[#94A3B8]" />
                                <span>{parentAccount.name}</span>
                            </Link>
                        </>
                    )}
                    <span className="text-[#94A3B8]">/</span>
                    <span className="text-[#1E293B] font-semibold">{accountName}</span>
                </div>

                {/* ── Page Header ── */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4 w-full">
                    <div className="flex items-center gap-4">
                        <div className={`w-14 h-14 rounded-2xl flex-shrink-0 flex items-center justify-center ${cfg.colorClass}`}>
                            <span className={`text-lg font-bold ${cfg.textColorClass}`}>{initials}</span>
                        </div>
                        <div>
                            <div className="flex items-center gap-2 flex-wrap">
                                <h2 className="text-xl lg:text-2xl font-bold text-[#1E293B] font-['DM_Sans'] tracking-[-0.02em]">
                                    {accountName}
                                </h2>
                                <TypeBadge type={report.accountType} />
                                {parentAccount && (
                                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-gray-100 text-[#64748B]">
                                        Sub-account of {parentAccount.name}
                                    </span>
                                )}
                            </div>
                            <p className="text-sm text-[#94A3B8] mt-0.5 font-['DM_Sans']">
                                {report.accountCode}{formattedSubType ? ` · ${formattedSubType}` : ''}
                            </p>
                        </div>
                    </div>

                    {/* Date filters */}
                    <div className="flex items-center gap-3 flex-wrap flex-shrink-0">
                        <div className="flex items-center gap-1 bg-white border border-[#EEF0F4] rounded-full p-1 h-[36px] shadow-sm">
                            {([
                                { label: 'Today', from: today, to: today },
                                { label: 'Yesterday', from: yesterday, to: yesterday },
                                { label: 'This FY', from: fyStart, to: today },
                            ]).map((r) => {
                                const active = startDate === r.from && endDate === r.to;
                                return (
                                    <button
                                        key={r.label}
                                        type="button"
                                        onClick={() => { setStartDate(r.from); setEndDate(r.to); }}
                                        className={`h-full px-3 rounded-full text-xs font-semibold font-['DM_Sans'] transition-colors ${active ? 'bg-[#4F46E5] text-white' : 'text-[#64748B] hover:bg-[#EEF2FF] hover:text-[#4F46E5]'}`}
                                    >
                                        {r.label}
                                    </button>
                                );
                            })}
                        </div>
                        <div className="flex items-center gap-2 bg-white border border-gray-100 rounded-full px-4 h-[36px] shadow-sm">
                            <span className="text-xs font-semibold text-[#64748B] font-['DM_Sans'] whitespace-nowrap">From</span>
                            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)}
                                className="text-xs font-semibold text-[#1E293B] font-['DM_Sans'] bg-transparent focus:outline-none cursor-pointer" />
                        </div>
                        <div className="flex items-center gap-2 bg-white border border-gray-100 rounded-full px-4 h-[36px] shadow-sm">
                            <span className="text-xs font-semibold text-[#64748B] font-['DM_Sans'] whitespace-nowrap">To</span>
                            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)}
                                className="text-xs font-semibold text-[#1E293B] font-['DM_Sans'] bg-transparent focus:outline-none cursor-pointer" />
                        </div>
                        <button
                            type="button"
                            onClick={handleDownloadPdf}
                            disabled={loading}
                            className="inline-flex items-center gap-1.5 h-[36px] px-4 rounded-full bg-[#4F46E5] text-white text-xs font-semibold hover:bg-[#4338CA] disabled:opacity-50 shadow-sm"
                            title="Download this statement as PDF"
                        >
                            <FileDown size={14} />
                            PDF
                        </button>
                    </div>
                </div>

                <CardGrid>
                    {/* ── Summary Cards ── */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 w-full">
                        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-50 flex flex-col gap-1">
                            <span className="text-xs font-medium text-[#94A3B8] font-['DM_Sans']">Opening Balance</span>
                            <span className="text-lg font-bold text-[#1E293B] font-['DM_Sans'] tracking-tight">{openingLabel}</span>
                        </div>
                        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-50 flex flex-col gap-1">
                            <span className="text-xs font-medium text-[#94A3B8] font-['DM_Sans']">Total Debits</span>
                            <span className="text-lg font-bold text-blue-600 font-['DM_Sans'] tracking-tight">{fmtAmt(totalDebit)}</span>
                        </div>
                        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-50 flex flex-col gap-1">
                            <span className="text-xs font-medium text-[#94A3B8] font-['DM_Sans']">Total Credits</span>
                            <span className="text-lg font-bold text-rose-500 font-['DM_Sans'] tracking-tight">{fmtAmt(totalCredit)}</span>
                        </div>
                        <div className="bg-white rounded-2xl p-5 shadow-sm border border-[#4F46E5]/20 flex flex-col gap-1">
                            <span className="text-xs font-medium text-[#94A3B8] font-['DM_Sans']">Closing Balance</span>
                            <span className="text-lg font-bold text-[#4F46E5] font-['DM_Sans'] tracking-tight">{closingLabel}</span>
                        </div>
                    </div>

                    {/* ── Folder-style Tab Switcher and Main Table Card ── */}
                    <div className="w-full mt-2">
                        {/* Folder Tabs attached to the top of the card */}
                        <div className="flex items-end gap-1 px-2 relative z-10 -mb-[1px]">
                            <button
                                type="button"
                                onClick={() => setActiveTab('statement')}
                                className={`flex items-center gap-2 px-6 py-3 rounded-t-2xl font-bold font-['DM_Sans'] text-xs sm:text-sm tracking-wider uppercase transition-all border-t border-x ${
                                    activeTab === 'statement'
                                        ? 'bg-white text-[#1E293B] border-gray-200/90 border-b-white pb-3.5 shadow-[-2px_-2px_8px_rgba(0,0,0,0.02)] relative z-20'
                                        : 'bg-gray-100/90 text-[#8E8E93] hover:text-[#1E293B] hover:bg-gray-200/70 border-transparent border-b-gray-200/90 relative z-0'
                                }`}
                            >
                                <BookOpen size={14} className={activeTab === 'statement' ? 'text-[#4F46E5]' : 'text-gray-400'} />
                                <span>Statement</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => setActiveTab('subledgers')}
                                className={`flex items-center gap-2 px-6 py-3 rounded-t-2xl font-bold font-['DM_Sans'] text-xs sm:text-sm tracking-wider uppercase transition-all border-t border-x ${
                                    activeTab === 'subledgers'
                                        ? 'bg-white text-[#1E293B] border-gray-200/90 border-b-white pb-3.5 shadow-[-2px_-2px_8px_rgba(0,0,0,0.02)] relative z-20'
                                        : 'bg-gray-100/90 text-[#8E8E93] hover:text-[#1E293B] hover:bg-gray-200/70 border-transparent border-b-gray-200/90 relative z-0'
                                }`}
                            >
                                <Layers size={14} className={activeTab === 'subledgers' ? 'text-[#4F46E5]' : 'text-gray-400'} />
                                <span>Sub-ledgers</span>
                                <span
                                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold transition-colors ${
                                        activeTab === 'subledgers'
                                            ? 'bg-rose-50 text-[#4F46E5]'
                                            : 'bg-white text-gray-500'
                                    }`}
                                >
                                    {subledgersLoading ? '…' : subledgers.length}
                                </span>
                            </button>
                        </div>

                        {/* Connected Card Body */}
                        <div className={`bg-white rounded-[24px] ${activeTab === 'statement' ? 'rounded-tl-none' : ''} p-6 shadow-sm border border-gray-200/90 w-full relative z-0`}>
                            {/* Inner Header Row */}
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-4 mb-4 border-b border-gray-100 gap-4">
                                <div>
                                    <h3 className="text-base font-bold text-[#1E293B] font-['DM_Sans'] tracking-[-0.02em]">
                                        {activeTab === 'statement' ? 'Ledger Statement' : 'Sub-ledgers & Subsidiary Accounts'}
                                    </h3>
                                    <p className="text-xs text-[#94A3B8] mt-0.5 font-['DM_Sans']">
                                        {activeTab === 'statement'
                                            ? `Transaction-by-transaction voucher history for ${accountName}`
                                            : `Subsidiary ledgers nested under ${accountName} (${subledgers.length} total)`}
                                    </p>
                                </div>

                                {/* Right Side Controls */}
                                <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                                    {activeTab === 'statement' ? (
                                        <span className="text-xs font-medium text-[#94A3B8] font-['DM_Sans']">
                                            {lines.length} {lines.length === 1 ? 'transaction' : 'transactions'}
                                        </span>
                                    ) : (
                                        <div className="flex items-center gap-2 w-full sm:w-auto">
                                            <div className="flex items-center gap-2 bg-gray-50/80 border border-gray-100 rounded-xl px-3 h-[36px] w-full sm:w-[260px]">
                                                <Search size={14} className="text-[#94A3B8] flex-shrink-0" />
                                                <input
                                                    type="text"
                                                    value={subledgerSearch}
                                                    onChange={(e) => setSubledgerSearch(e.target.value)}
                                                    placeholder="Search sub-ledgers..."
                                                    className="text-xs font-semibold text-[#1E293B] placeholder:text-gray-300 font-['DM_Sans'] bg-transparent focus:outline-none w-full"
                                                />
                                                {subledgerSearch && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setSubledgerSearch('')}
                                                        className="text-xs text-gray-400 hover:text-gray-600 font-medium"
                                                    >
                                                        ×
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {subledgersLoading && (
                                        <div className="flex items-center gap-1.5 text-xs text-[#94A3B8] font-['DM_Sans']">
                                            <Loader2 size={13} className="animate-spin text-[#4F46E5]" />
                                        </div>
                                    )}
                                </div>
                            </div>

                        {/* ── Statement View ── */}
                        {activeTab === 'statement' && (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="border-b border-gray-100">
                                            <th className="pb-4 pt-0 font-medium text-[13px] text-[#94A3B8] font-['DM_Sans'] pr-4 whitespace-nowrap w-[110px]">Date</th>
                                            <th className="pb-4 pt-0 font-medium text-[13px] text-[#94A3B8] font-['DM_Sans'] px-4 whitespace-nowrap w-[110px]">Entry #</th>
                                            <th className="pb-4 pt-0 font-medium text-[13px] text-[#94A3B8] font-['DM_Sans'] px-4">Narration</th>
                                            <th className="pb-4 pt-0 font-medium text-[13px] text-[#94A3B8] font-['DM_Sans'] px-4 whitespace-nowrap w-[110px]">Source</th>
                                            <th className="pb-4 pt-0 font-medium text-[13px] text-[#94A3B8] font-['DM_Sans'] px-4 text-right whitespace-nowrap w-[130px]">Debit (₹)</th>
                                            <th className="pb-4 pt-0 font-medium text-[13px] text-[#94A3B8] font-['DM_Sans'] px-4 text-right whitespace-nowrap w-[130px]">Credit (₹)</th>
                                            <th className="pb-4 pt-0 font-medium text-[13px] text-[#94A3B8] font-['DM_Sans'] pl-4 text-right whitespace-nowrap w-[140px]">Balance</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-50">
                                        {/* Opening balance row */}
                                        <tr className="bg-gray-50/60">
                                            <td className="py-3 pr-4 text-[13px] font-semibold text-[#64748B] font-['DM_Sans'] whitespace-nowrap">
                                                —
                                            </td>
                                            <td className="py-3 px-4 text-[12px] text-[#94A3B8] font-mono">—</td>
                                            <td className="py-3 px-4 text-[13px] font-semibold text-[#64748B] font-['DM_Sans']">
                                                Opening Balance b/f
                                            </td>
                                            <td className="py-3 px-4" />
                                            <td className="py-3 px-4" />
                                            <td className="py-3 px-4" />
                                            <td className="py-3 pl-4 text-[13px] font-bold text-[#1E293B] font-['DM_Sans'] text-right whitespace-nowrap">
                                                {openingLabel}
                                            </td>
                                        </tr>

                                        {/* Transaction rows */}
                                        {lines.length === 0 ? (
                                            <tr>
                                                <td colSpan={7} className="py-12 text-center text-[#94A3B8] text-sm italic font-['DM_Sans']">
                                                    No transactions in the selected period.
                                                </td>
                                            </tr>
                                        ) : (
                                            lines.map((line, idx) => (
                                                <tr key={`${line.journalEntryId}-${idx}`} className="hover:bg-gray-50/50 transition-colors">
                                                    <td className="py-3.5 pr-4 text-[13px] font-semibold text-[#64748B] font-['DM_Sans'] whitespace-nowrap">
                                                        {formatDate(line.entryDate)}
                                                    </td>
                                                    <td className="py-3.5 px-4">
                                                        <span className="text-[12px] font-mono font-medium text-[#64748B] bg-gray-50 px-2 py-0.5 rounded">
                                                            {line.entryNumber}
                                                        </span>
                                                    </td>
                                                    <td className="py-3.5 px-4 text-[13px] text-[#1E293B] font-['Inter']">
                                                        <div>{line.narration}</div>
                                                        {line.contactName && (
                                                            <div className="text-[11px] font-semibold text-indigo-600 mt-0.5 inline-flex items-center gap-1">
                                                                <User size={10} />
                                                                <span>{line.contactName}</span>
                                                            </div>
                                                        )}
                                                        {line.lineNarration && line.lineNarration !== line.narration && (
                                                            <div className="text-[11px] text-[#94A3B8] mt-0.5">{line.lineNarration}</div>
                                                        )}
                                                    </td>
                                                    <td className="py-3.5 px-4 text-[12px] text-[#64748B] font-['Inter'] whitespace-nowrap">
                                                        {line.sourceNumber
                                                            ? <span className="font-medium text-[#1E293B]">{line.sourceNumber}</span>
                                                            : line.sourceType && line.sourceType !== 'manual'
                                                                ? <span className="text-[#94A3B8]">{line.sourceType.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</span>
                                                                : <span className="text-[#D1D5DB]">—</span>}
                                                    </td>
                                                    <td className="py-3.5 px-4 text-[14px] text-right font-['Inter'] font-semibold">
                                                        {line.debitAmount > 0
                                                            ? <span className="text-blue-600">{fmtAmt(line.debitAmount)}</span>
                                                            : <span className="text-[#D1D5DB]">—</span>}
                                                    </td>
                                                    <td className="py-3.5 px-4 text-[14px] text-right font-['Inter'] font-semibold">
                                                        {line.creditAmount > 0
                                                            ? <span className="text-rose-500">{fmtAmt(line.creditAmount)}</span>
                                                            : <span className="text-[#D1D5DB]">—</span>}
                                                    </td>
                                                    <td className="py-3.5 pl-4 text-[13px] text-right font-['DM_Sans'] font-semibold whitespace-nowrap">
                                                        <span className={line.runningBalanceType === 'DEBIT' ? 'text-blue-600' : 'text-rose-500'}>
                                                            {fmtAmt(line.runningBalance)} {line.runningBalanceType === 'DEBIT' ? 'Dr' : 'Cr'}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>

                                    {/* ── Footer ── */}
                                    <tfoot>
                                        {/* Totals row */}
                                        <tr className="border-t-2 border-gray-100 bg-gray-50/60">
                                            <td colSpan={4} className="py-4 pr-4 text-[13px] font-bold text-[#1E293B] font-['DM_Sans'] tracking-wide uppercase">
                                                Total
                                            </td>
                                            <td className="py-4 px-4 text-[14px] font-bold text-blue-600 font-['DM_Sans'] text-right">
                                                {fmtAmt(totalDebit)}
                                            </td>
                                            <td className="py-4 px-4 text-[14px] font-bold text-rose-500 font-['DM_Sans'] text-right">
                                                {fmtAmt(totalCredit)}
                                            </td>
                                            <td className="py-4 pl-4" />
                                        </tr>

                                        {/* Closing balance row */}
                                        <tr className="border-t border-dashed border-gray-200 bg-[#4F46E5]/5">
                                            <td colSpan={4} className="py-4 pr-4 font-['DM_Sans']">
                                                <div className="flex flex-col gap-0.5">
                                                    <span className="text-[12px] font-medium text-[#94A3B8]">As on {todayLabel}</span>
                                                    <span className="text-[13px] font-bold text-[#4F46E5]">Closing Balance</span>
                                                </div>
                                            </td>
                                            <td colSpan={3} className="py-4 pl-4 text-right">
                                                <span className="text-lg font-bold text-[#4F46E5] font-['DM_Sans'] tracking-tight">
                                                    {closingLabel}
                                                </span>
                                            </td>
                                        </tr>
                                    </tfoot>
                                </table>
                            </div>
                        )}

                        {/* ── Sub-ledgers View ── */}
                        {activeTab === 'subledgers' && (
                            <div className="space-y-5">
                                {/* Category Filter Pills (if multiple categories exist) */}
                                {categoryCounts.hasMultiple && (
                                    <div className="flex items-center gap-2 flex-wrap pb-1">
                                        <button
                                            type="button"
                                            onClick={() => setSubledgerCategory('ALL')}
                                            className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${
                                                subledgerCategory === 'ALL'
                                                    ? 'bg-[#1E293B] text-white shadow-sm'
                                                    : 'bg-gray-100 text-[#64748B] hover:bg-gray-200'
                                            }`}
                                        >
                                            All ({subledgers.length})
                                        </button>
                                        {categoryCounts.customer > 0 && (
                                            <button
                                                type="button"
                                                onClick={() => setSubledgerCategory('CUSTOMER')}
                                                className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-all ${
                                                    subledgerCategory === 'CUSTOMER'
                                                        ? 'bg-indigo-600 text-white shadow-sm'
                                                        : 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100'
                                                }`}
                                            >
                                                <User size={12} />
                                                <span>Customers ({categoryCounts.customer})</span>
                                            </button>
                                        )}
                                        {categoryCounts.vendor > 0 && (
                                            <button
                                                type="button"
                                                onClick={() => setSubledgerCategory('VENDOR')}
                                                className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-all ${
                                                    subledgerCategory === 'VENDOR'
                                                        ? 'bg-orange-600 text-white shadow-sm'
                                                        : 'bg-orange-50 text-orange-600 hover:bg-orange-100'
                                                }`}
                                            >
                                                <Truck size={12} />
                                                <span>Vendors ({categoryCounts.vendor})</span>
                                            </button>
                                        )}
                                        {categoryCounts.account > 0 && (
                                            <button
                                                type="button"
                                                onClick={() => setSubledgerCategory('ACCOUNT')}
                                                className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-all ${
                                                    subledgerCategory === 'ACCOUNT'
                                                        ? 'bg-blue-600 text-white shadow-sm'
                                                        : 'bg-blue-50 text-blue-600 hover:bg-blue-100'
                                                }`}
                                            >
                                                <BookOpen size={12} />
                                                <span>Sub-accounts ({categoryCounts.account})</span>
                                            </button>
                                        )}
                                    </div>
                                )}

                                {/* Subledger Table or Empty State */}
                                {subledgersLoading ? (
                                    <div className="py-20 flex flex-col items-center justify-center gap-3">
                                        <Loader2 size={28} className="animate-spin text-[#4F46E5]" />
                                        <span className="text-xs text-[#94A3B8] font-['DM_Sans']">Loading sub-ledgers…</span>
                                    </div>
                                ) : filteredSubledgers.length === 0 ? (
                                    <div className="py-16 flex flex-col items-center justify-center text-center px-4 rounded-2xl bg-gray-50/50 border border-dashed border-gray-200">
                                        <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mb-3">
                                            <Layers size={22} className="text-gray-400" />
                                        </div>
                                        <h4 className="text-sm font-bold text-[#1E293B] font-['DM_Sans']">
                                            {subledgerSearch ? 'No matching sub-ledgers' : 'No Sub-ledgers Found'}
                                        </h4>
                                        <p className="text-xs text-[#94A3B8] mt-1 max-w-sm font-['DM_Sans']">
                                            {subledgerSearch
                                                ? `No sub-ledgers match "${subledgerSearch}". Try a different search term.`
                                                : `This account does not have any subsidiary ledgers (customer, vendor, or child accounts) attached to it.`}
                                        </p>
                                        {subledgerSearch && (
                                            <button
                                                type="button"
                                                onClick={() => setSubledgerSearch('')}
                                                className="mt-3 text-xs font-bold text-[#4F46E5] hover:underline"
                                            >
                                                Clear Search
                                            </button>
                                        )}
                                    </div>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left border-collapse">
                                            <thead>
                                                <tr className="border-b border-gray-100">
                                                    <th className="pb-3.5 pt-0 font-medium text-[13px] text-[#94A3B8] font-['DM_Sans'] pr-4 whitespace-nowrap w-[130px]">Code</th>
                                                    <th className="pb-3.5 pt-0 font-medium text-[13px] text-[#94A3B8] font-['DM_Sans'] px-4">Sub-ledger Name</th>
                                                    <th className="pb-3.5 pt-0 font-medium text-[13px] text-[#94A3B8] font-['DM_Sans'] px-4 whitespace-nowrap w-[130px]">Category</th>
                                                    <th className="pb-3.5 pt-0 font-medium text-[13px] text-[#94A3B8] font-['DM_Sans'] px-4 text-right whitespace-nowrap w-[130px]">Opening (₹)</th>
                                                    <th className="pb-3.5 pt-0 font-medium text-[13px] text-[#94A3B8] font-['DM_Sans'] px-4 text-right whitespace-nowrap w-[130px]">Period Dr (₹)</th>
                                                    <th className="pb-3.5 pt-0 font-medium text-[13px] text-[#94A3B8] font-['DM_Sans'] px-4 text-right whitespace-nowrap w-[130px]">Period Cr (₹)</th>
                                                    <th className="pb-3.5 pt-0 font-medium text-[13px] text-[#94A3B8] font-['DM_Sans'] px-4 text-right whitespace-nowrap w-[140px]">Closing Balance</th>
                                                    <th className="pb-3.5 pt-0 font-medium text-[13px] text-[#94A3B8] font-['DM_Sans'] pl-4 text-right whitespace-nowrap w-[120px]">Action</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-50">
                                                {filteredSubledgers.map((sub) => {
                                                    const isCustomer = sub.partyType === 'customer';
                                                    const isVendor = sub.partyType === 'vendor';
                                                    const openTypeLabel = sub.openingBalanceType === 'CREDIT' ? 'Cr' : 'Dr';
                                                    const closeTypeLabel = sub.closingBalanceType === 'CREDIT' ? 'Cr' : 'Dr';

                                                    return (
                                                        <tr key={sub.id} className="hover:bg-gray-50/50 transition-colors group">
                                                            <td className="py-3.5 pr-4">
                                                                <span className="text-[12px] font-mono font-medium text-[#64748B] bg-gray-50 px-2.5 py-1 rounded border border-gray-100">
                                                                    {sub.code || '—'}
                                                                </span>
                                                            </td>
                                                            <td className="py-3.5 px-4">
                                                                <Link
                                                                    href={`/dashboard/accounting/ledger/${sub.id}`}
                                                                    className="font-bold text-[14px] text-[#1E293B] hover:text-[#4F46E5] transition-colors font-['DM_Sans'] inline-flex items-center gap-1.5"
                                                                >
                                                                    <span>{sub.name}</span>
                                                                </Link>
                                                                {sub.description && (
                                                                    <div className="text-[11px] text-[#94A3B8] mt-0.5 line-clamp-1">{sub.description}</div>
                                                                )}
                                                            </td>
                                                            <td className="py-3.5 px-4 whitespace-nowrap">
                                                                {isCustomer ? (
                                                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-600">
                                                                        <User size={10} />
                                                                        Customer
                                                                    </span>
                                                                ) : isVendor ? (
                                                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-orange-50 text-orange-600">
                                                                        <Truck size={10} />
                                                                        Vendor
                                                                    </span>
                                                                ) : (
                                                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-600">
                                                                        <BookOpen size={10} />
                                                                        {sub.subType ? sub.subType.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) : 'Sub-account'}
                                                                    </span>
                                                                )}
                                                            </td>
                                                            <td className="py-3.5 px-4 text-[13px] text-right font-['Inter'] text-[#64748B]">
                                                                {sub.openingBalance !== 0
                                                                    ? `${fmtAmt(sub.openingBalance)} ${openTypeLabel}`
                                                                    : <span className="text-[#D1D5DB]">—</span>}
                                                            </td>
                                                            <td className="py-3.5 px-4 text-[13px] text-right font-['Inter'] font-semibold">
                                                                {sub.periodDebit > 0
                                                                    ? <span className="text-blue-600">{fmtAmt(sub.periodDebit)}</span>
                                                                    : <span className="text-[#D1D5DB]">—</span>}
                                                            </td>
                                                            <td className="py-3.5 px-4 text-[13px] text-right font-['Inter'] font-semibold">
                                                                {sub.periodCredit > 0
                                                                    ? <span className="text-rose-500">{fmtAmt(sub.periodCredit)}</span>
                                                                    : <span className="text-[#D1D5DB]">—</span>}
                                                            </td>
                                                            <td className="py-3.5 px-4 text-[13px] text-right font-['DM_Sans'] font-bold whitespace-nowrap">
                                                                <span className={closeTypeLabel === 'Dr' ? 'text-blue-600' : 'text-rose-500'}>
                                                                    {fmtAmt(sub.closingBalance)} {closeTypeLabel}
                                                                </span>
                                                            </td>
                                                            <td className="py-3.5 pl-4 text-right whitespace-nowrap">
                                                                <Link
                                                                    href={`/dashboard/accounting/ledger/${sub.id}`}
                                                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold text-[#4F46E5] hover:bg-rose-50 transition-colors"
                                                                >
                                                                    <span>View</span>
                                                                    <ArrowRight size={12} />
                                                                </Link>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                            <tfoot>
                                                <tr className="border-t-2 border-gray-100 bg-gray-50/60 font-['DM_Sans']">
                                                    <td colSpan={3} className="py-3.5 pr-4 text-[13px] font-bold text-[#1E293B] uppercase tracking-wide">
                                                        Total ({filteredSubledgers.length} Sub-ledgers)
                                                    </td>
                                                    <td className="py-3.5 px-4 text-[13px] font-bold text-[#1E293B] text-right">
                                                        {fmtAmt(subTotals.opening)}
                                                    </td>
                                                    <td className="py-3.5 px-4 text-[13px] font-bold text-blue-600 text-right">
                                                        {fmtAmt(subTotals.debit)}
                                                    </td>
                                                    <td className="py-3.5 px-4 text-[13px] font-bold text-rose-500 text-right">
                                                        {fmtAmt(subTotals.credit)}
                                                    </td>
                                                    <td className="py-3.5 px-4 text-[13px] font-bold text-[#4F46E5] text-right whitespace-nowrap">
                                                        {fmtAmt(subTotals.closing)}
                                                    </td>
                                                    <td className="py-3.5 pl-4" />
                                                </tr>
                                            </tfoot>
                                        </table>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
                </CardGrid>
            </DashboardLayout>
        </DashboardProvider>
    );
};

export default LedgerDetailPage;
